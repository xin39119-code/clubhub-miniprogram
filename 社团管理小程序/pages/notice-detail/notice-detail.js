const store = require('../../utils/store.js')

Page({
  data: {
    notice: null
  },

  onLoad(options) {
    const notice = store.getNotice((options && options.id) || '')
    if (!notice) {
      wx.showToast({ title: '公告不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 600)
      return
    }
    this.setData({ notice: notice })
  },

  copy() {
    wx.setClipboardData({ data: this.data.notice.title + '\n\n' + this.data.notice.content })
  }
})
