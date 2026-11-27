const store = require('../../../utils/store.js')

Page({
  data: {
    clubs: []
  },

  onShow() {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    this.refresh()
  },

  refresh() {
    this.setData({ clubs: store.listClubs({ sortBy: 'new' }) })
  },

  add() {
    wx.navigateTo({ url: '/pages/admin/club-edit/club-edit' })
  },

  edit(e) {
    wx.navigateTo({ url: '/pages/admin/club-edit/club-edit?id=' + e.currentTarget.dataset.id })
  },

  view(e) {
    wx.navigateTo({ url: '/pages/club-detail/club-detail?id=' + e.currentTarget.dataset.id })
  },

  members(e) {
    wx.navigateTo({ url: '/pages/admin/members/members?clubId=' + e.currentTarget.dataset.id })
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name
    wx.showModal({
      title: '删除社团',
      content: '删除「' + name + '」会同时清除它的成员、活动和报名记录，且无法恢复。',
      confirmText: '确认删除',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        const r = store.removeClub(id)
        wx.showToast({ title: r.ok ? '已删除' : r.msg, icon: 'none' })
        this.refresh()
      }
    })
  }
})
