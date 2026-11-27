/* 数据层：所有读写都走这里，数据落地在 wx.setStorageSync（本地缓存） */

const seed = require('./mock.js')
const util = require('./util.js')

const KEY = 'clubhub_db_v1'
const ADMIN_PASSWORD = 'admin123'

const ADMIN_USER = {
  id: 'admin',
  name: '社团管理员',
  studentId: 'ADMIN',
  role: 'admin',
  avatarColor: '#3D6DFF',
  createdAt: ''
}

let _db = null
let _pusher = null
const _syncListeners = []

function clone(obj) {
  // 注意：JSON.stringify(undefined) 返回 undefined，再 JSON.parse 会抛
  // "Unexpected end of JSON input"，这里先挡掉空值
  if (obj === undefined || obj === null) return obj
  return JSON.parse(JSON.stringify(obj))
}

function init() {
  if (_db) return _db
  let raw = null
  try {
    raw = wx.getStorageSync(KEY)
  } catch (e) {
    raw = null
  }
  if (raw && raw.clubs && raw.clubs.length) {
    _db = raw
    // 兼容旧数据：补齐缺失字段
    if (!_db.users) _db.users = []
    if (!_db.applications) _db.applications = []
    if (!_db.signups) _db.signups = []
    if (!_db.notices) _db.notices = []
  } else {
    _db = seed.createDb()
    persist()
  }
  return _db
}

function persistLocal() {
  try {
    wx.setStorageSync(KEY, _db)
  } catch (e) {
    console.error('[store] 保存失败', e)
  }
}

function persist() {
  persistLocal()
  // 有云端同步时，顺手把这次修改推到服务器（由 utils/cloud.js 注册）
  if (_pusher) {
    try {
      _pusher()
    } catch (e) {
      console.error('[store] 推送失败', e)
    }
  }
}

/* ================= 云端同步（utils/cloud.js 使用） =================
 * 只有这 7 份业务数据会上云；currentUser（当前登录身份）永远留在本机，
 * 否则你用管理员登录会把全班都变成管理员。
 */
const SYNC_KEYS = ['clubs', 'members', 'activities', 'signups', 'applications', 'notices', 'users']

function snapshot() {
  const db = data()
  const out = {}
  SYNC_KEYS.forEach(k => {
    out[k] = clone(db[k] || [])
  })
  return out
}

/** 用云端数据覆盖本地；返回是否有变化 */
function applyRemote(lists) {
  if (!lists) return false
  const db = data()
  let changed = false
  SYNC_KEYS.forEach(k => {
    if (!Array.isArray(lists[k])) return
    if (JSON.stringify(db[k] || []) === JSON.stringify(lists[k])) return
    db[k] = lists[k]
    changed = true
  })
  if (changed) {
    persistLocal()
    _syncListeners.slice().forEach(fn => {
      try {
        fn()
      } catch (e) {
        console.error('[store] 同步回调出错', e)
      }
    })
  }
  return changed
}

function setPusher(fn) {
  _pusher = typeof fn === 'function' ? fn : null
}

function onSync(fn) {
  if (typeof fn === 'function' && _syncListeners.indexOf(fn) < 0) {
    _syncListeners.push(fn)
  }
}

function data() {
  return _db || init()
}

function now() {
  return util.nowStr()
}

function findById(list, id) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i]
  }
  return null
}

/* ================= 用户 ================= */

function getUser() {
  const db = data()
  return db.currentUser ? clone(db.currentUser) : null
}

function isAdmin() {
  const u = getUser()
  return !!u && u.role === 'admin'
}

function isLoggedIn() {
  return !!getUser()
}

function loginStudent(name, studentId) {
  name = (name || '').trim()
  studentId = (studentId || '').trim()
  if (name.length < 2) return { ok: false, msg: '请输入真实姓名（至少 2 个字）' }
  if (!/^\d{6,12}$/.test(studentId)) return { ok: false, msg: '学号应为 6-12 位数字' }

  const db = data()
  let user = null
  for (let i = 0; i < db.users.length; i++) {
    if (db.users[i].studentId === studentId) {
      user = db.users[i]
      break
    }
  }
  if (!user) {
    user = {
      id: util.uid('u'),
      name: name,
      studentId: studentId,
      role: 'student',
      avatarColor: util.pickColor(),
      createdAt: now()
    }
    db.users.push(user)
  } else {
    user.name = name
    user.role = 'student'
  }
  db.currentUser = clone(user)
  persist()
  return { ok: true, user: clone(user) }
}

function loginAdmin(password) {
  if ((password || '').trim() !== ADMIN_PASSWORD) {
    return { ok: false, msg: '管理密码错误' }
  }

  // 云端模式下再校验一次：这个微信是否在管理员白名单里。
  // 拿不到身份信息（纯本地模式 / 云函数没部署 / 断网）时放行，保证本地演示不受影响。
  const id = adminIdentity()
  if (id && id.checked && !id.isAdmin) {
    return {
      ok: false,
      msg: (id.adminsReady ? '' : '管理员白名单还没有配置。\n') +
        '当前微信（openid）：\n' + (id.openid || '未获取到') +
        '\n\n把它加进 云开发控制台 → 数据库 → admins 集合：' +
        '\n_id 填 main，字段 list 写成包含这串 openid 的数组，保存后重启小程序即可。'
    }
  }

  const db = data()
  db.currentUser = Object.assign({}, ADMIN_USER, { createdAt: now() })
  persist()
  return { ok: true, user: clone(db.currentUser) }
}

/* ================= 管理端微信白名单 =================
 * 由 utils/cloud.js 调云函数 whoami 后写入。只影响"能不能进管理端"，
 * currentUser 仍只存在本机，不上云。
 */

const IDENTITY_KEY = 'clubhub_admin_identity'
let _identity = null

function adminIdentity() {
  if (_identity) return _identity
  try {
    const cached = wx.getStorageSync(IDENTITY_KEY)
    if (cached && cached.checked) _identity = cached
  } catch (e) {
    _identity = null
  }
  return _identity
}

function setAdminIdentity(info) {
  if (!info) {
    _identity = null
    try {
      wx.removeStorageSync(IDENTITY_KEY)
    } catch (e) {
      console.error('[store] 清理身份缓存失败', e)
    }
    return
  }
  _identity = {
    openid: info.openid || '',
    isAdmin: !!info.isAdmin,
    adminsReady: !!info.adminsReady,
    checked: true,
    at: Date.now()
  }
  try {
    wx.setStorageSync(IDENTITY_KEY, _identity)
  } catch (e) {
    console.error('[store] 保存身份失败', e)
  }
}

function logout() {
  const db = data()
  db.currentUser = null
  persist()
}

/* ================= 社团 ================= */

function clubMembers(clubId) {
  return data().members.filter(m => m.clubId === clubId)
}

function decorateClub(c) {
  const db = data()
  const user = db.currentUser
  const members = db.members.filter(m => m.clubId === c.id)
  let joined = false
  let pending = false
  if (user) {
    joined = members.some(m => m.userId === user.id)
    pending = db.applications.some(a => a.clubId === c.id && a.userId === user.id && a.status === 'pending')
  }
  const upcoming = db.activities.filter(a => a.clubId === c.id && !a.draft && activityStatus(a) !== 'ended')
  const percent = c.maxMembers ? Math.min(100, Math.round(members.length / c.maxMembers * 100)) : 0
  return Object.assign({}, c, {
    memberCount: members.length,
    joined: joined,
    pending: pending,
    percent: percent,
    // 进度条样式在 JS 里拼好，避免 WXML 里 {{}}% 触发编译器的 CSS 语法误报
    barStyle: 'width:' + percent + '%;background:' + c.color,
    activityCount: upcoming.length,
    isFull: c.maxMembers > 0 && members.length >= c.maxMembers,
    softBg: util.hexToRgba(c.color, 0.12),
    foundedText: (c.createdAt || '').slice(0, 10)
  })
}

function listClubs(opt) {
  opt = opt || {}
  let list = data().clubs.slice()
  const category = opt.category || '全部'
  if (category !== '全部') {
    list = list.filter(c => c.category === category)
  }
  const kw = (opt.keyword || '').trim().toLowerCase()
  if (kw) {
    list = list.filter(c => {
      const text = (c.name + c.intro + c.slogan + (c.tags || []).join('')).toLowerCase()
      return text.indexOf(kw) >= 0
    })
  }
  const result = list.map(decorateClub)
  if (opt.sortBy === 'new') {
    result.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  } else {
    result.sort((a, b) => b.memberCount - a.memberCount)
  }
  return result
}

function getClub(id) {
  const c = findById(data().clubs, id)
  if (!c) return null
  const club = decorateClub(c)
  club.activities = listActivities({ clubId: id })
  club.notices = listNotices({ clubId: id }).slice(0, 3)
  club.membersPreview = listMembers(id).slice(0, 8)
  return club
}

function saveClub(payload) {
  const db = data()
  const name = (payload.name || '').trim()
  if (name.length < 2) return { ok: false, msg: '社团名称至少 2 个字' }
  const maxMembers = parseInt(payload.maxMembers, 10)
  if (!maxMembers || maxMembers <= 0) return { ok: false, msg: '请填写有效的社团人数上限' }

  const fields = {
    name: name,
    category: payload.category || '其他',
    emoji: payload.emoji || '🏫',
    color: payload.color || '#3D6DFF',
    slogan: (payload.slogan || '').trim(),
    intro: (payload.intro || '').trim(),
    description: (payload.description || '').trim(),
    location: (payload.location || '').trim(),
    contact: (payload.contact || '').trim(),
    maxMembers: maxMembers,
    president: (payload.president || '').trim(),
    tags: payload.tags || []
  }

  if (payload.id) {
    const club = findById(db.clubs, payload.id)
    if (!club) return { ok: false, msg: '社团不存在' }
    Object.assign(club, fields)
    persist()
    return { ok: true, id: club.id, msg: '已保存' }
  }

  const club = Object.assign({
    id: util.uid('c'),
    createdAt: now()
  }, fields)
  db.clubs.unshift(club)
  persist()
  return { ok: true, id: club.id, msg: '社团已创建' }
}

function removeClub(id) {
  const db = data()
  const idx = db.clubs.findIndex(c => c.id === id)
  if (idx < 0) return { ok: false, msg: '社团不存在' }
  const activityIds = db.activities.filter(a => a.clubId === id).map(a => a.id)
  db.clubs.splice(idx, 1)
  db.members = db.members.filter(m => m.clubId !== id)
  db.applications = db.applications.filter(a => a.clubId !== id)
  db.activities = db.activities.filter(a => a.clubId !== id)
  db.signups = db.signups.filter(s => activityIds.indexOf(s.activityId) < 0)
  persist()
  return { ok: true }
}

/* ================= 入社申请 ================= */

function applyClub(clubId, reason) {
  const db = data()
  const user = db.currentUser
  if (!user) return { ok: false, needLogin: true, msg: '请先登录' }
  if (user.role === 'admin') return { ok: false, msg: '管理员账号无需申请加入社团' }

  const club = findById(db.clubs, clubId)
  if (!club) return { ok: false, msg: '社团不存在' }
  if (db.members.some(m => m.clubId === clubId && m.userId === user.id)) {
    return { ok: false, msg: '你已经是这个社团的成员了' }
  }
  const pending = db.applications.some(a => a.clubId === clubId && a.userId === user.id && a.status === 'pending')
  if (pending) return { ok: false, msg: '申请已提交，请耐心等待审核' }

  db.applications.unshift({
    id: util.uid('ap'),
    clubId: clubId,
    clubName: club.name,
    clubEmoji: club.emoji,
    userId: user.id,
    name: user.name,
    studentId: user.studentId,
    reason: (reason || '').trim() || '希望加入社团，和大家一起玩！',
    status: 'pending',
    createdAt: now()
  })
  persist()
  return { ok: true, msg: '申请已提交' }
}

function listApplications(status) {
  let list = data().applications.slice()
  if (status && status !== 'all') {
    list = list.filter(a => a.status === status)
  }
  list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  return list.map(a => Object.assign({}, a, {
    timeText: util.relative(a.createdAt),
    statusText: { pending: '待审核', approved: '已通过', rejected: '已拒绝' }[a.status] || ''
  }))
}

function reviewApplication(id, action) {
  const db = data()
  const ap = findById(db.applications, id)
  if (!ap) return { ok: false, msg: '申请不存在' }
  if (ap.status !== 'pending') return { ok: false, msg: '该申请已处理过了' }

  if (action === 'approve') {
    const club = findById(db.clubs, ap.clubId)
    if (club && club.maxMembers) {
      const count = db.members.filter(m => m.clubId === ap.clubId).length
      if (count >= club.maxMembers) return { ok: false, msg: '社团人数已满，无法通过' }
    }
    const exists = db.members.some(m => m.clubId === ap.clubId && m.userId === ap.userId)
    if (!exists) {
      db.members.push({
        id: util.uid('m'),
        clubId: ap.clubId,
        userId: ap.userId,
        name: ap.name,
        studentId: ap.studentId,
        role: 'member',
        joinedAt: now(),
        status: 'active'
      })
    }
    ap.status = 'approved'
    ap.reviewedAt = now()
    persist()
    return { ok: true, msg: '已通过申请' }
  }

  ap.status = 'rejected'
  ap.reviewedAt = now()
  persist()
  return { ok: true, msg: '已拒绝申请' }
}

function countPendingApplications() {
  return data().applications.filter(a => a.status === 'pending').length
}

/* ================= 成员 ================= */

function listMembers(clubId) {
  let list = data().members.filter(m => !clubId || m.clubId === clubId)
  const rank = { president: 0, officer: 1, member: 2 }
  list.sort((a, b) => {
    const ra = rank[a.role] === undefined ? 9 : rank[a.role]
    const rb = rank[b.role] === undefined ? 9 : rank[b.role]
    return ra - rb
  })
  return list.map(m => Object.assign({}, m, {
    roleText: { president: '社长', officer: '干事', member: '成员' }[m.role] || '成员',
    initial: m.name ? m.name[0] : '?',
    joinedText: (m.joinedAt || '').slice(0, 10),
    avatarColor: util.colorAt((m.name ? m.name.charCodeAt(0) : 0) + (m.name ? m.name.length : 0))
  }))
}

function removeMember(id) {
  const db = data()
  const idx = db.members.findIndex(m => m.id === id)
  if (idx < 0) return { ok: false, msg: '成员不存在' }
  if (db.members[idx].role === 'president') return { ok: false, msg: '社长不能被直接移除' }
  db.members.splice(idx, 1)
  persist()
  return { ok: true }
}

function setMemberRole(id, role) {
  const db = data()
  const m = findById(db.members, id)
  if (!m) return { ok: false, msg: '成员不存在' }
  if (m.role === 'president') return { ok: false, msg: '社长身份不可修改' }
  m.role = role
  persist()
  return { ok: true }
}

/* ================= 活动 ================= */

function activityStatus(a) {
  if (a.draft) return 'draft'
  const t = now()
  if (t >= a.endTime) return 'ended'
  if (t >= a.startTime) return 'ongoing'
  return 'signup'
}

const STATUS_TEXT = {
  draft: '草稿',
  ended: '已结束',
  ongoing: '进行中',
  signup: '报名中'
}

function decorateActivity(a) {
  const db = data()
  const club = findById(db.clubs, a.clubId) || {}
  const signups = db.signups.filter(s => s.activityId === a.id)
  const user = db.currentUser
  const status = activityStatus(a)
  const clubColor = club.color || '#3D6DFF'
  const percent = a.quota ? Math.min(100, Math.round(signups.length / a.quota * 100)) : 0
  return Object.assign({}, a, {
    status: status,
    statusText: STATUS_TEXT[status],
    clubName: club.name || '未知社团',
    clubEmoji: club.emoji || '📅',
    clubColor: clubColor,
    dateText: util.monthDay(a.startTime),
    monthText: util.monthText(a.startTime),
    dayText: util.dayNum(a.startTime),
    weekdayText: util.weekday(a.startTime),
    softBg: util.hexToRgba(clubColor, 0.12),
    timeText: util.clock(a.startTime) + '-' + util.clock(a.endTime),
    rangeText: util.monthDay(a.startTime) + ' ' + util.weekday(a.startTime) + ' ' +
      util.clock(a.startTime) + '-' + util.clock(a.endTime),
    countdown: util.daysLeft(a.startTime),
    signupCount: signups.length,
    left: Math.max(0, (a.quota || 0) - signups.length),
    isFull: (a.quota || 0) > 0 && signups.length >= a.quota,
    signed: !!(user && signups.some(s => s.userId === user.id)),
    percent: percent,
    // 进度条样式在 JS 里拼好，避免 WXML 里 {{}}% 触发编译器的 CSS 语法误报
    barStyle: 'width:' + percent + '%;background:' + clubColor
  })
}

function sortActivities(list) {
  const t = now()
  const open = list.filter(a => !a.draft && a.endTime >= t)
  const draft = list.filter(a => a.draft)
  const past = list.filter(a => !a.draft && a.endTime < t)
  open.sort((a, b) => (a.startTime < b.startTime ? -1 : 1))
  past.sort((a, b) => (a.startTime < b.startTime ? 1 : -1))
  return open.concat(draft, past)
}

function listActivities(opt) {
  opt = opt || {}
  let list = data().activities.slice()
  if (opt.clubId) list = list.filter(a => a.clubId === opt.clubId)
  if (!opt.withDraft) list = list.filter(a => !a.draft)
  if (opt.status && opt.status !== 'all') {
    list = list.filter(a => activityStatus(a) === opt.status)
  }
  if (opt.keyword) {
    const kw = opt.keyword.trim().toLowerCase()
    list = list.filter(a => (a.title + a.location + a.description).toLowerCase().indexOf(kw) >= 0)
  }
  const decorated = sortActivities(list).map(decorateActivity)
  if (opt.limit) return decorated.slice(0, opt.limit)
  return decorated
}

function getActivity(id) {
  const a = findById(data().activities, id)
  if (!a) return null
  const activity = decorateActivity(a)
  activity.signupList = listSignups(id)
  const rawClub = findById(data().clubs, a.clubId)
  activity.club = rawClub ? decorateClub(rawClub) : null
  return activity
}

function saveActivity(payload) {
  const db = data()
  const title = (payload.title || '').trim()
  if (title.length < 2) return { ok: false, msg: '请填写活动名称' }
  if (!payload.clubId) return { ok: false, msg: '请选择主办社团' }
  if (!payload.startTime || !payload.endTime) return { ok: false, msg: '请选择活动时间' }
  if (payload.startTime >= payload.endTime) return { ok: false, msg: '结束时间要晚于开始时间' }
  const quota = parseInt(payload.quota, 10)
  if (!quota || quota <= 0) return { ok: false, msg: '请填写有效的活动名额' }
  if (!(payload.location || '').trim()) return { ok: false, msg: '请填写活动地点' }

  const fields = {
    clubId: payload.clubId,
    title: title,
    startTime: payload.startTime,
    endTime: payload.endTime,
    location: payload.location.trim(),
    quota: quota,
    description: (payload.description || '').trim(),
    draft: !!payload.draft
  }

  if (payload.id) {
    const act = findById(db.activities, payload.id)
    if (!act) return { ok: false, msg: '活动不存在' }
    Object.assign(act, fields)
    persist()
    return { ok: true, id: act.id, msg: '已保存' }
  }

  const act = Object.assign({ id: util.uid('a'), createdAt: now() }, fields)
  db.activities.unshift(act)
  persist()
  return { ok: true, id: act.id, msg: payload.draft ? '已存为草稿' : '活动已发布' }
}

function removeActivity(id) {
  const db = data()
  const idx = db.activities.findIndex(a => a.id === id)
  if (idx < 0) return { ok: false, msg: '活动不存在' }
  db.activities.splice(idx, 1)
  db.signups = db.signups.filter(s => s.activityId !== id)
  persist()
  return { ok: true }
}

function toggleActivityDraft(id) {
  const db = data()
  const act = findById(db.activities, id)
  if (!act) return { ok: false, msg: '活动不存在' }
  act.draft = !act.draft
  persist()
  return { ok: true, draft: act.draft }
}

/* ================= 报名 ================= */

function signupActivity(activityId, payload) {
  payload = payload || {}
  const db = data()
  const user = db.currentUser
  if (!user) return { ok: false, needLogin: true, msg: '请先登录' }

  const act = findById(db.activities, activityId)
  if (!act) return { ok: false, msg: '活动不存在' }
  const status = activityStatus(act)
  if (status === 'draft') return { ok: false, msg: '活动尚未发布' }
  if (status === 'ended') return { ok: false, msg: '活动已结束，无法报名' }
  if (status === 'ongoing') return { ok: false, msg: '活动已开始，报名通道已关闭' }
  if (db.signups.some(s => s.activityId === activityId && s.userId === user.id)) {
    return { ok: false, msg: '你已经报名这个活动了' }
  }
  const count = db.signups.filter(s => s.activityId === activityId).length
  if (act.quota > 0 && count >= act.quota) return { ok: false, msg: '名额已满' }

  const phone = (payload.phone || '').trim()
  if (!/^1\d{10}$/.test(phone)) return { ok: false, msg: '请填写正确的 11 位手机号' }

  db.signups.push({
    id: util.uid('s'),
    activityId: activityId,
    activityTitle: act.title,
    userId: user.id,
    name: user.name,
    studentId: user.studentId,
    phone: phone,
    remark: (payload.remark || '').trim(),
    checkedIn: false,
    createdAt: now()
  })
  persist()
  return { ok: true, msg: '报名成功' }
}

function cancelSignup(activityId) {
  const db = data()
  const user = db.currentUser
  if (!user) return { ok: false, msg: '请先登录' }
  const act = findById(db.activities, activityId)
  if (act && act.startTime <= now() && !act.draft) {
    return { ok: false, msg: '活动已开始，无法取消报名' }
  }
  const idx = db.signups.findIndex(s => s.activityId === activityId && s.userId === user.id)
  if (idx < 0) return { ok: false, msg: '你没有报名这个活动' }
  db.signups.splice(idx, 1)
  persist()
  return { ok: true, msg: '已取消报名' }
}

function listSignups(activityId) {
  const list = data().signups.filter(s => s.activityId === activityId)
  return list.map(s => Object.assign({}, s, {
    timeText: util.relative(s.createdAt),
    initial: s.name ? s.name[0] : '?',
    avatarColor: util.colorAt((s.name ? s.name.charCodeAt(0) : 0) + (s.name ? s.name.length : 0)),
    checkedInText: s.checkedIn ? '已签到' : '未签到'
  }))
}

function toggleCheckIn(signupId) {
  const db = data()
  const s = findById(db.signups, signupId)
  if (!s) return { ok: false, msg: '记录不存在' }
  s.checkedIn = !s.checkedIn
  persist()
  return { ok: true, checkedIn: s.checkedIn }
}

function checkInAll(activityId) {
  const db = data()
  let n = 0
  db.signups.forEach(s => {
    if (s.activityId === activityId && !s.checkedIn) {
      s.checkedIn = true
      n++
    }
  })
  persist()
  return { ok: true, count: n }
}

/* ================= 我的 ================= */

function myClubs() {
  const user = getUser()
  if (!user) return []
  const db = data()
  return db.members
    .filter(m => m.userId === user.id)
    .map(m => {
      const club = findById(db.clubs, m.clubId)
      if (!club) return null
      return Object.assign({}, club, {
        role: m.role,
        roleText: { president: '社长', officer: '干事', member: '成员' }[m.role] || '成员',
        joinedAt: m.joinedAt
      })
    })
    .filter(Boolean)
}

function mySignups() {
  const user = getUser()
  if (!user) return []
  const db = data()
  return db.signups
    .filter(s => s.userId === user.id)
    .map(s => {
      const act = findById(db.activities, s.activityId)
      if (!act) return null
      const d = decorateActivity(act)
      d.signupId = s.id
      d.phone = s.phone
      return d
    })
    .filter(Boolean)
    .sort((a, b) => (a.startTime < b.startTime ? 1 : -1))
}

function myPendingApplications() {
  const user = getUser()
  if (!user) return []
  return data().applications
    .filter(a => a.userId === user.id && a.status === 'pending')
    .map(a => Object.assign({}, a, { timeText: util.relative(a.createdAt) }))
}

/* ================= 公告 ================= */

function listNotices(opt) {
  opt = opt || {}
  let list = data().notices.slice()
  if (opt.clubId) list = list.filter(n => n.clubId === opt.clubId)
  if (opt.keyword) {
    const kw = opt.keyword.trim().toLowerCase()
    list = list.filter(n => (n.title + n.content).toLowerCase().indexOf(kw) >= 0)
  }
  list.sort((a, b) => {
    if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1
    return a.createdAt < b.createdAt ? 1 : -1
  })
  return list.map(n => {
    const club = n.clubId ? findById(data().clubs, n.clubId) : null
    return Object.assign({}, n, {
      clubName: club ? club.name : '全校公告',
      clubEmoji: club ? club.emoji : '📢',
      timeText: util.relative(n.createdAt),
      dateText: util.shortTime(n.createdAt),
      summary: n.content.replace(/\n/g, ' ').slice(0, 60)
    })
  })
}

function getNotice(id) {
  const n = findById(data().notices, id)
  if (!n) return null
  const list = listNotices()
  let item = null
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) item = list[i]
  }
  return item
}

function saveNotice(payload) {
  const db = data()
  const title = (payload.title || '').trim()
  if (title.length < 2) return { ok: false, msg: '请填写公告标题' }
  if (!(payload.content || '').trim()) return { ok: false, msg: '请填写公告内容' }

  const fields = {
    title: title,
    content: payload.content.trim(),
    clubId: payload.clubId || '',
    author: (payload.author || '').trim() || '学生社团联合会',
    pinned: !!payload.pinned
  }

  if (payload.id) {
    const n = findById(db.notices, payload.id)
    if (!n) return { ok: false, msg: '公告不存在' }
    Object.assign(n, fields)
    persist()
    return { ok: true, id: n.id, msg: '已保存' }
  }

  const n = Object.assign({ id: util.uid('n'), createdAt: now() }, fields)
  db.notices.unshift(n)
  persist()
  return { ok: true, id: n.id, msg: '公告已发布' }
}

function removeNotice(id) {
  const db = data()
  const idx = db.notices.findIndex(n => n.id === id)
  if (idx < 0) return { ok: false, msg: '公告不存在' }
  db.notices.splice(idx, 1)
  persist()
  return { ok: true }
}

/* ================= 统计 ================= */

function stats() {
  const db = data()
  const t = now()
  const openActivities = db.activities.filter(a => !a.draft && a.endTime >= t)
  return {
    clubs: db.clubs.length,
    members: db.members.length,
    activities: db.activities.filter(a => !a.draft).length,
    openActivities: openActivities.length,
    signups: db.signups.length,
    notices: db.notices.length,
    pending: db.applications.filter(a => a.status === 'pending').length,
    checkedIn: db.signups.filter(s => s.checkedIn).length
  }
}

/* ================= 其它 ================= */

function resetAll() {
  _db = seed.createDb()
  persist()
}

function adminPassword() {
  return ADMIN_PASSWORD
}

module.exports = {
  init: init,
  getUser: getUser,
  isAdmin: isAdmin,
  isLoggedIn: isLoggedIn,
  loginStudent: loginStudent,
  loginAdmin: loginAdmin,
  logout: logout,
  adminPassword: adminPassword,
  listClubs: listClubs,
  getClub: getClub,
  saveClub: saveClub,
  removeClub: removeClub,
  applyClub: applyClub,
  listApplications: listApplications,
  reviewApplication: reviewApplication,
  countPendingApplications: countPendingApplications,
  listMembers: listMembers,
  removeMember: removeMember,
  setMemberRole: setMemberRole,
  listActivities: listActivities,
  getActivity: getActivity,
  saveActivity: saveActivity,
  removeActivity: removeActivity,
  toggleActivityDraft: toggleActivityDraft,
  signupActivity: signupActivity,
  cancelSignup: cancelSignup,
  listSignups: listSignups,
  toggleCheckIn: toggleCheckIn,
  checkInAll: checkInAll,
  myClubs: myClubs,
  mySignups: mySignups,
  myPendingApplications: myPendingApplications,
  listNotices: listNotices,
  getNotice: getNotice,
  saveNotice: saveNotice,
  removeNotice: removeNotice,
  stats: stats,
  resetAll: resetAll,
  // 云端同步接口（页面不要直接调用）
  snapshot: snapshot,
  applyRemote: applyRemote,
  setPusher: setPusher,
  onSync: onSync,
  // 管理端微信白名单
  adminIdentity: adminIdentity,
  setAdminIdentity: setAdminIdentity
}
