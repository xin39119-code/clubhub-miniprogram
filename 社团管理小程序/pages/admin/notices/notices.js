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
    this.setData({ list: store.listNotices() })
  },

  add() {
    wx.navigateTo({ url: '/pages/admin/notice-edit/notice-edit' })
  },

  edit(e) {
    wx.navigateTo({
      url: '/pages/admin/notice-edit/notice-edit?id=' + e.currentTarget.dataset.id
    })
  },

  view(e) {
    wx.navigateTo({
      url: '/pages/notice-detail/notice-detail?id=' + e.currentTarget.dataset.id
    })
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    const title = e.currentTarget.dataset.title
    wx.showModal({
      title: '删除公告',
      content: '确定删除「' + title + '」吗？',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        store.removeNotice(id)
        wx.showToast({ title: '已删除', icon: 'none' })
        this.refresh()
      }
    })
  }
})
