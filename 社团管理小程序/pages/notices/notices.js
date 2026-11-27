const store = require('../../utils/store.js')

Page({
  data: {
    keyword: '',
    notices: []
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    this.setData({
      notices: store.listNotices({ keyword: this.data.keyword })
    })
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
    this.refresh()
  },

  clearKeyword() {
    this.setData({ keyword: '' })
    this.refresh()
  },

  goDetail(e) {
    wx.navigateTo({
      url: '/pages/notice-detail/notice-detail?id=' + e.currentTarget.dataset.id
    })
  }
})
