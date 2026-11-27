const store = require('../../utils/store.js')
const nav = require('../../utils/nav.js')

Page({
  data: {
    keyword: '',
    category: '全部',
    categories: ['全部', '学术科技', '文艺体育', '志愿公益', '实践创业', '其他'],
    clubs: []
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    const clubs = store.listClubs({
      keyword: this.data.keyword,
      category: this.data.category
    })
    this.setData({ clubs: clubs })
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
    this.refresh()
  },

  clearKeyword() {
    this.setData({ keyword: '' })
    this.refresh()
  },

  onCategory(e) {
    this.setData({ category: e.currentTarget.dataset.cat })
    this.refresh()
  },

  goDetail(e) {
    wx.navigateTo({
      url: '/pages/club-detail/club-detail?id=' + e.currentTarget.dataset.id
    })
  },

  apply(e) {
    const id = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name
    if (!store.isLoggedIn()) {
      nav.toLogin()
      return
    }
    wx.showModal({
      title: '申请加入 ' + name,
      editable: true,
      placeholderText: '一句话说明你想加入的理由',
      confirmText: '提交申请',
      confirmColor: '#3D6DFF',
      success: res => {
        if (!res.confirm) return
        const r = store.applyClub(id, res.content)
        wx.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
        this.refresh()
      }
    })
  }
})
