const store = require('../../utils/store.js')

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'signup', label: '可报名' },
  { key: 'ended', label: '已结束' }
]

Page({
  data: {
    filters: FILTERS,
    filter: 'all',
    activities: []
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const filter = this.data.filter
    let list = []
    if (filter === 'all') {
      list = store.listActivities({})
    } else if (filter === 'signup') {
      list = store.listActivities({}).filter(a => a.status === 'signup')
    } else {
      list = store.listActivities({}).filter(a => a.status === 'ended')
    }
    this.setData({ activities: list })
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

  goSignup(e) {
    wx.navigateTo({
      url: '/pages/activity-detail/activity-detail?id=' + e.currentTarget.dataset.id
    })
  }
})
