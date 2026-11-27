/* 通用工具函数 */

const COLORS = ['#3D6DFF', '#FF7A9A', '#FF9F45', '#2FC08A', '#8B6BFF', '#18B4C4', '#FF6B6B', '#FFB020']

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

/** Date -> 'YYYY-MM-DD HH:mm' */
function formatDateTime(d) {
  if (typeof d === 'string') return d
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

/** 'YYYY-MM-DD HH:mm' -> Date（兼容 iOS） */
function parse(str) {
  if (!str) return new Date()
  return new Date(String(str).replace(/-/g, '/'))
}

function nowStr() {
  return formatDateTime(new Date())
}

/** '2026-11-25 19:00' -> '11月25日' */
function monthDay(str) {
  const d = parse(str)
  return (d.getMonth() + 1) + '月' + d.getDate() + '日'
}

function dayNum(str) {
  return pad(parse(str).getDate())
}

function weekday(str) {
  return '周' + '日一二三四五六'[parse(str).getDay()]
}

function clock(str) {
  const d = parse(str)
  return pad(d.getHours()) + ':' + pad(d.getMinutes())
}

/** '11-25 19:00' 这类紧凑格式 */
function shortTime(str) {
  const d = parse(str)
  return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

/** 相对时间：刚刚 / 3小时前 / 2天前 / 10-01 */
function relative(str) {
  const d = parse(str)
  const diff = (Date.now() - d.getTime()) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return Math.floor(diff / 60) + '分钟前'
  if (diff < 86400) return Math.floor(diff / 3600) + '小时前'
  if (diff < 86400 * 7) return Math.floor(diff / 86400) + '天前'
  return formatDateTime(d).slice(0, 10)
}

/** 距离开始还有多久 */
function daysLeft(str) {
  const d = parse(str)
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const target = new Date(d)
  target.setHours(0, 0, 0, 0)
  const diff = Math.round((target - startOfToday) / 86400000)
  if (diff < 0) return '已开始'
  if (diff === 0) return '今天'
  return diff + '天后'
}

let counter = 0
function uid(prefix) {
  counter += 1
  return (prefix || 'id') + Date.now().toString(36) + counter.toString(36) + Math.floor(Math.random() * 1296).toString(36)
}

function pickColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)]
}

function colorAt(index) {
  return COLORS[index % COLORS.length]
}

/** 取名字最后一个字做头像 */
function avatarText(name) {
  if (!name) return '?'
  return name.length > 2 ? name.slice(-2) : name
}

/** '#3D6DFF' -> 'rgba(61,109,255,0.12)' */
function hexToRgba(hex, alpha) {
  let h = String(hex || '#3D6DFF').replace('#', '')
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  }
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')'
}

/** 月份文字：'11月' */
function monthText(str) {
  return (parse(str).getMonth() + 1) + '月'
}

/** 加深 / 变浅：#3D6DFF, -0.2 -> 更暗 */
function shade(hex, ratio) {
  let h = String(hex || '#3D6DFF').replace('#', '')
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  }
  const nums = [0, 2, 4].map((i, idx) => {
    let v = parseInt(h.slice(i, i + 2), 16)
    v = ratio < 0 ? Math.round(v * (1 + ratio)) : Math.round(v + (255 - v) * ratio)
    v = Math.max(0, Math.min(255, v))
    return util_pad(v)
  })
  return '#' + nums.join('')
}

function util_pad(n) {
  const s = n.toString(16)
  return s.length === 1 ? '0' + s : s
}

module.exports = {
  COLORS,
  pad,
  formatDateTime,
  parse,
  nowStr,
  monthDay,
  dayNum,
  weekday,
  clock,
  shortTime,
  relative,
  daysLeft,
  uid,
  pickColor,
  colorAt,
  avatarText,
  hexToRgba,
  monthText,
  shade
}
