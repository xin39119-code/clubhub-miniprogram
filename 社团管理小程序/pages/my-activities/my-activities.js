const store = require('../../utils/store.js')

Page({
  data: {
    filter: 'all',
    list: []
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const all = store.mySignups()
    let list = all
    if (this.data.filter === 'upcoming') {
      list = all.filter(a => a.status === 'signup' || a.status === 'ongoing')
    } else if (this.data.filter === 'ended') {
      list = all.filter(a => a.status === 'ended')
    }
    this.setData({ list: list })
  },

  onFilter(e) {
    this.setData({ filter: e.currentTarget.dataset.key })
    this.refresh()
  },

  goDetail(e) {
    wx.navigateTo({
      url: '/pages/activity-detail/activity-detail?id=' + e.currentTarget.dataset.id
    })
  },

  cancel(e) {
    const id = e.currentTarget.dataset.id
    const title = e.currentTarget.dataset.title
    wx.showModal({
      title: '取消报名',
      content: '确定取消「' + title + '」的报名吗？',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        const r = store.cancelSignup(id)
        wx.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
        this.refresh()
      }
    })
  },

  goSquare() {
    wx.switchTab({ url: '/pages/activities/activities' })
  }
})
