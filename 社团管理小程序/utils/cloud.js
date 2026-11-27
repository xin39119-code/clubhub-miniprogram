/*
 * 云开发同步层
 *
 * 设计原则：页面完全不用改。
 *   - 读：仍然由 store.js 从内存/本地缓存同步返回，页面代码一行不动
 *   - 写：store 的写操作先落本地（立刻生效），再由这里合并后异步推到云端
 *   - 刷新：每个页面 onShow 时拉一次云端最新数据，有变化就自动重刷当前页面
 *   - 兜底：云开发没开通 / 云函数没部署 / 没网，全部静默降级为原来的纯本地模式
 *
 * 开启方式见项目根目录 README 的「八、开启云开发（多人共用一份数据）」。
 */

const store = require('./store.js')

// 环境 ID：留空表示用「默认环境」（小程序第一个云开发环境）。
// 想指定环境就填成 '云开发控制台 → 设置 → 环境ID' 里那串，如 'clubhub-3gab12cd34ef56'。
const ENV_ID = 'cloud1-d5g1kdhq03ccdaa4c'

const FN_NAME = 'clubhub'
const PULL_INTERVAL = 1500 // 页面 onShow 触发拉取的最小间隔（毫秒）
const PUSH_DELAY = 500 // 连续多次写操作合并成一次上传的延迟（毫秒）
const MAX_FAIL = 10 // 连续失败多少次后自动停用云端同步

let inited = false
let disabled = false
let pulling = false
let pushing = false
let pendingPush = false
let lastPullAt = 0
let failCount = 0
let pushTimer = null

function log() {
  const args = Array.prototype.slice.call(arguments)
  console.log.apply(console, ['[cloud]'].concat(args))
}

function init() {
  if (inited) return true
  if (disabled) return false
  if (typeof wx === 'undefined' || !wx.cloud) {
    disabled = true
    log('当前基础库不支持 wx.cloud，使用本地模式')
    return false
  }
  try {
    const opt = { traceUser: true }
    if (ENV_ID) opt.env = ENV_ID
    wx.cloud.init(opt)
    inited = true
    store.setPusher(schedulePush)
    store.onSync(handleRemoteApplied)
  } catch (e) {
    disabled = true
    log('wx.cloud.init 失败，使用本地模式', e)
  }
  return inited
}

/* ---------------- 拉取 ---------------- */

function pull(force) {
  if (!init() || pulling) return Promise.resolve(false)
  const t = Date.now()
  if (!force && t - lastPullAt < PULL_INTERVAL) return Promise.resolve(false)
  lastPullAt = t
  pulling = true

  return wx.cloud
    .callFunction({ name: FN_NAME, data: { action: 'get' } })
    .then((res) => {
      const r = res && res.result
      if (!r || !r.ok) throw new Error((r && r.msg) || '云端返回异常')
      failCount = 0

      // 云端还没有任何数据：把当前这套（本地演示）数据推上去，作为全班共用的初始数据
      if (!r.initialized) {
        log('云端为空，上传本地初始数据')
        push(true)
        return false
      }

      // 本地还有没推上去的修改：先推再拉，避免把别人的数据覆盖掉
      if (pendingPush || pushing) {
        log('本地有待推送修改，跳过本次拉取')
        return false
      }

      return store.applyRemote(r.lists)
    })
    .catch((err) => {
      failCount += 1
      log('拉取失败', err)
      if (failCount === 3) {
        log('连续失败 3 次：请确认云函数 clubhub 已「上传并部署」、云开发环境已开通')
      }
      if (failCount >= MAX_FAIL) {
        disabled = true
        log('连续失败 ' + MAX_FAIL + ' 次，已停用云端同步，退回本地模式')
      }
      return false
    })
    .then(
      (v) => {
        pulling = false
        return v
      },
      () => {
        pulling = false
        return false
      }
    )
}

/* ---------------- 推送 ---------------- */

function schedulePush() {
  if (!inited || disabled) return
  pendingPush = true
  clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    push()
  }, PUSH_DELAY)
}

function push() {
  if (!inited || disabled) return Promise.resolve(false)
  clearTimeout(pushTimer)
  if (pushing) {
    pendingPush = true
    return Promise.resolve(false)
  }
  pushing = true
  pendingPush = false

  const lists = store.snapshot()
  return wx.cloud
    .callFunction({ name: FN_NAME, data: { action: 'put', lists: lists } })
    .then((res) => {
      const r = res && res.result
      if (!r || !r.ok) throw new Error((r && r.msg) || '云端写入失败')
      failCount = 0
      return true
    })
    .catch((err) => {
      failCount += 1
      pendingPush = true
      log('推送失败', err)
      if (failCount >= MAX_FAIL) {
        disabled = true
        log('连续失败 ' + MAX_FAIL + ' 次，已停用云端同步，退回本地模式')
      }
      return false
    })
    .then((v) => {
      pushing = false
      // 推送过程中又有新的修改：补推一次（推送失败时不补推，等下一次用户操作）
      if (v === true && pendingPush) schedulePush()
      return v
    })
}

/* ---------------- 云端数据落地后刷新页面 ---------------- */

function handleRemoteApplied() {
  if (typeof getCurrentPages !== 'function') return
  const pages = getCurrentPages() || []
  const page = pages.length ? pages[pages.length - 1] : null
  if (!page) return
  if (typeof page.refresh === 'function') {
    page.refresh()
  } else if (typeof page.load === 'function') {
    page.load()
  }
}

/* ---------------- 微信身份（管理端白名单） ---------------- */

function fetchIdentity() {
  if (!init() || disabled) return Promise.resolve(null)
  return wx.cloud
    .callFunction({ name: FN_NAME, data: { action: 'whoami' } })
    .then((res) => {
      const r = res && res.result
      if (!r || !r.ok) throw new Error((r && r.msg) || 'whoami 返回异常')
      // 云端还是旧版云函数（没有 isAdmin 字段）时不当成"非管理员"，避免把人锁在外面
      if (typeof r.isAdmin === 'undefined') {
        log('云函数还是旧版本（没有 isAdmin 字段），请右键 clubhub 重新「上传并部署」')
        store.setAdminIdentity(null)
        return r
      }
      store.setAdminIdentity(r)
      log(
        '我的 openid：' + r.openid +
        (r.isAdmin ? '（管理员）' : r.adminsReady ? '（非管理员，不能进管理端）' : '（白名单还没配置）')
      )
      return r
    })
    .catch((err) => {
      log('身份校验失败（不影响学生端）', err)
      return null
    })
}

/* ---------------- 对外入口 ---------------- */

function start() {
  if (!init()) return false
  // 冷启动先拉一次（首次进来时云端还是空的，会自动把本地数据推上去）
  pull(true)
  // 拿一次当前微信的 openid / 管理员身份
  fetchIdentity()
  return true
}

module.exports = {
  start: start,
  pull: pull,
  push: push,
  fetchIdentity: fetchIdentity,
  isEnabled: function () {
    return inited && !disabled
  }
}
