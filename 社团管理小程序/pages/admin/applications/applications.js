const store = require('../../../utils/store.js')

Page({
  data: {
    filters: [
      { key: 'pending', label: '待审批' },
      { key: 'approved', label: '已通过' },
      { key: 'rejected', label: '已拒绝' },
      { key: 'all', label: '全部' }
    ],
    status: 'pending',
    list: [],
    counts: { pending: 0, approved: 0, rejected: 0, all: 0 }
  },

  onShow() {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    this.refresh()
  },

  refresh() {
    const all = store.listApplications('all')
    const counts = { pending: 0, approved: 0, rejected: 0, all: all.length }
    all.forEach(a => {
      if (counts[a.status] === undefined) counts[a.status] = 0
      counts[a.status] += 1
    })
    this.setData({
      counts: counts,
      list: store.listApplications(this.data.status)
    })
  },

  onFilter(e) {
    this.setData({ status: e.currentTarget.dataset.key })
    this.refresh()
  },

  approve(e) {
    const id = e.currentTarget.dataset.id
    const r = store.reviewApplication(id, 'approve')
    wx.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
    this.refresh()
  },

  reject(e) {
    const id = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name
    wx.showModal({
      title: '拒绝申请',
      content: '确定拒绝 ' + name + ' 的入社申请吗？',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        const r = store.reviewApplication(id, 'reject')
        wx.showToast({ title: r.msg, icon: 'none' })
        this.refresh()
      }
    })
  }
})
