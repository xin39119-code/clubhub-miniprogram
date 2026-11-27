const store = require('../../../utils/store.js')

Page({
  data: {
    list: []
  },

  onShow() {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    this.refresh()
  },

  refresh() {
    this.setData({ list: store.listActivities({ withDraft: true }) })
  },

  add() {
    wx.navigateTo({ url: '/pages/admin/activity-edit/activity-edit' })
  },

  edit(e) {
    wx.navigateTo({
      url: '/pages/admin/activity-edit/activity-edit?id=' + e.currentTarget.dataset.id
    })
  },

  signups(e) {
    wx.navigateTo({
      url: '/pages/admin/signups/signups?id=' + e.currentTarget.dataset.id
    })
  },

  toggleDraft(e) {
    const id = e.currentTarget.dataset.id
    const r = store.toggleActivityDraft(id)
    if (r.ok) {
      wx.showToast({ title: r.draft ? '已转为草稿' : '已发布', icon: 'none' })
      this.refresh()
    }
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    const title = e.currentTarget.dataset.title
    wx.showModal({
      title: '删除活动',
      content: '删除「' + title + '」会同时清除全部报名记录。',
      confirmText: '确认删除',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        store.removeActivity(id)
        wx.showToast({ title: '已删除', icon: 'none' })
        this.refresh()
      }
    })
  }
})
