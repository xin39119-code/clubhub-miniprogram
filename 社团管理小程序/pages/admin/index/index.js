const store = require('../../../utils/store.js')

Page({
  data: {
    admin: null,
    stats: {},
    pendingList: [],
    entries: [
      { key: 'clubs', label: '社团管理', ico: '🏫', bg: '#EAF1FF' },
      { key: 'activities', label: '活动管理', ico: '📅', bg: '#FFF1E8' },
      { key: 'applications', label: '入社审批', ico: '📝', bg: '#E9F9F1' },
      { key: 'members', label: '成员管理', ico: '👥', bg: '#F1EDFF' },
      { key: 'signups', label: '报名名单', ico: '🎟️', bg: '#E8F7FC' },
      { key: 'notices', label: '公告管理', ico: '📢', bg: '#FFF0F1' }
    ]
  },

  onShow() {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    this.refresh()
  },

  refresh() {
    this.setData({
      admin: store.getUser(),
      stats: store.stats(),
      pendingList: store.listApplications('pending').slice(0, 3)
    })
  },

  go(e) {
    const key = e.currentTarget.dataset.key
    wx.navigateTo({ url: '/pages/admin/' + key + '/' + key })
  },

  goApplications() {
    wx.navigateTo({ url: '/pages/admin/applications/applications' })
  },

  newActivity() {
    wx.navigateTo({ url: '/pages/admin/activity-edit/activity-edit' })
  },

  newClub() {
    wx.navigateTo({ url: '/pages/admin/club-edit/club-edit' })
  },

  logout() {
    wx.showModal({
      title: '退出管理后台',
      content: '将退出当前管理员账号',
      confirmColor: '#3D6DFF',
      success: res => {
        if (!res.confirm) return
        store.logout()
        wx.switchTab({ url: '/pages/index/index' })
      }
    })
  }
})
