const store = require('../../utils/store.js')
const util = require('../../utils/util.js')
const nav = require('../../utils/nav.js')

Page({
  data: {
    user: null,
    greeting: '你好',
    roleText: '',
    avatarText: '👋',
    isAdmin: false,
    stats: { clubs: 0, activities: 0 },
    myClubCount: 0,
    mySignupCount: 0,
    hotClubs: [],
    activities: [],
    notices: []
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const user = store.getUser()
    const stats = store.stats()
    const hour = new Date().getHours()
    let greeting = '早上好'
    if (hour >= 11 && hour < 14) {
      greeting = '中午好'
    } else if (hour >= 14 && hour < 18) {
      greeting = '下午好'
    } else if (hour >= 18 || hour < 5) {
      greeting = '晚上好'
    }

    let roleText = '登录后即可加入社团、报名活动'
    if (user) {
      roleText = user.role === 'admin' ? '管理员 · 拥有社团管理权限' : '学号 ' + user.studentId
    }

    const hotClubs = store.listClubs({}).slice(0, 6)

    this.setData({
      user: user,
      greeting: greeting,
      roleText: roleText,
      avatarText: user ? util.avatarText(user.name) : '👋',
      isAdmin: !!user && user.role === 'admin',
      stats: {
        clubs: stats.clubs,
        activities: stats.openActivities
      },
      myClubCount: store.myClubs().length,
      mySignupCount: store.mySignups().length,
      hotClubs: hotClubs,
      activities: store.listActivities({ limit: 4 }),
      notices: store.listNotices().slice(0, 2)
    })
  },

  goLogin() {
    nav.toLogin()
  },

  goClubs() {
    wx.switchTab({ url: '/pages/clubs/clubs' })
  },

  goActivities() {
    wx.switchTab({ url: '/pages/activities/activities' })
  },

  goMine() {
    wx.switchTab({ url: '/pages/mine/mine' })
  },

  goMyClubs() {
    wx.navigateTo({ url: '/pages/my-clubs/my-clubs' })
  },

  goMySignups() {
    wx.navigateTo({ url: '/pages/my-activities/my-activities' })
  },

  goNotices() {
    wx.navigateTo({ url: '/pages/notices/notices' })
  },

  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/index/index' })
  },

  goClub(e) {
    wx.navigateTo({ url: '/pages/club-detail/club-detail?id=' + e.currentTarget.dataset.id })
  },

  goActivity(e) {
    wx.navigateTo({ url: '/pages/activity-detail/activity-detail?id=' + e.currentTarget.dataset.id })
  },

  goNotice(e) {
    wx.navigateTo({ url: '/pages/notice-detail/notice-detail?id=' + e.currentTarget.dataset.id })
  }
})
