/*
 * 社团汇 · 云开发数据同步函数
 *
 * 只做两件事：
 *   action: 'get'  → 把 7 张"表"（集合里的 main 文档）整份返回给小程序
 *   action: 'put'  → 把小程序传上来的整份数据写回云端
 *
 * 为什么用云函数而不是小程序端直接读写数据库？
 *   1. 云函数以管理员身份访问数据库，不受集合权限限制，管理员改别人的申请不会被拦
 *   2. 学生端不需要任何数据库权限配置，减少出错点
 *
 * 数据结构：每个集合（clubs / members / activities / signups / applications / notices / users）
 * 只放一条 _id 为 main 的文档，文档里是 { list: [...] }，list 就是原来本地缓存里的那个数组。
 */

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const DOC_ID = 'main'
const LISTS = ['clubs', 'members', 'activities', 'signups', 'applications', 'notices', 'users']

/* ================= 管理端白名单 =================
 * 管理员由"微信号 openid"决定，光知道密码进不去。
 *
 * 两种配置方式（任选，也可以都用）：
 *   1) 直接写在下面数组里：ADMIN_OPENIDS = ['oXXXXXXXXXXXXXXXXXXXXXXX']
 *   2) 云开发控制台 → 数据库 → 新建集合 admins → 添加记录：
 *        _id: main
 *        list: ["oXXXXXXXXXXXXXXXXXXXXXXX", "..."]   ← 数组
 *      改数据库不用重新部署云函数。
 *
 * 你的 openid 在小程序启动后，从开发者工具 Console 的 [cloud] 日志里能看到。
 */
const ADMIN_OPENIDS = ['oxiR8xus10FPklHG7Q4KDsyNxWPw']
const ADMIN_COLLECTION = 'admins'

/** 合并"代码里写死的"和"数据库里配置的"两份白名单 */
async function readAdmins() {
  const set = {}
  let ready = false
  ADMIN_OPENIDS.forEach((id) => {
    if (id) {
      set[id] = true
      ready = true
    }
  })
  try {
    const res = await db.collection(ADMIN_COLLECTION).doc(DOC_ID).get()
    const list = res && res.data && res.data.list
    if (Array.isArray(list)) {
      ready = true
      list.forEach((id) => {
        if (id) set[id] = true
      })
    }
  } catch (e) {
    // 集合不存在 = 只用代码里那份，不算错误
  }
  return { set: set, ready: ready }
}

/** 读一张表；集合或文档不存在时返回 exists: false */
async function readList(name) {
  try {
    const res = await db.collection(name).doc(DOC_ID).get()
    const list = res && res.data && res.data.list
    return { exists: true, list: Array.isArray(list) ? list : [] }
  } catch (e) {
    return { exists: false, list: [] }
  }
}

/** 写一张表；集合不存在时先建集合再重试一次 */
async function writeList(name, list) {
  const doc = { list: list, updatedAt: Date.now() }
  try {
    await db.collection(name).doc(DOC_ID).set({ data: doc })
  } catch (e) {
    await db.createCollection(name).catch(() => {})
    await db.collection(name).doc(DOC_ID).set({ data: doc })
  }
}

exports.main = async (event) => {
  const action = event && event.action

  try {
    if (action === 'get') {
      const lists = {}
      let initialized = false
      const results = await Promise.all(LISTS.map((name) => readList(name)))
      LISTS.forEach((name, i) => {
        lists[name] = results[i].list
        if (results[i].exists) initialized = true
      })
      return { ok: true, initialized: initialized, lists: lists }
    }

    if (action === 'put') {
      const lists = (event && event.lists) || {}
      const targets = LISTS.filter((name) => Array.isArray(lists[name]))
      await Promise.all(targets.map((name) => writeList(name, lists[name])))
      return { ok: true, written: targets.length }
    }

    if (action === 'whoami') {
      const openid = cloud.getWXContext().OPENID || ''
      const admins = await readAdmins()
      return {
        ok: true,
        openid: openid,
        isAdmin: !!admins.set[openid],
        adminsReady: admins.ready,
        adminCount: Object.keys(admins.set).length
      }
    }

    return { ok: false, msg: '未知的 action：' + action }
  } catch (e) {
    console.error('[clubhub] 执行失败', action, e)
    return { ok: false, msg: String((e && e.message) || e) }
  }
}
