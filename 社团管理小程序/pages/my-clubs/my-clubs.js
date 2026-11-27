const store = require('../../utils/store.js')

Page({
  data: {
    clubs: []
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    this.setData({ clubs: store.myClubs() })
  },

  goDetail(e) {
    wx.navigateTo({
      url: '/pages/club-detail/club-detail?id=' + e.currentTarget.dataset.id
    })
  },

  goSquare() {
    wx.switchTab({ url: '/pages/clubs/clubs' })
  }
})
