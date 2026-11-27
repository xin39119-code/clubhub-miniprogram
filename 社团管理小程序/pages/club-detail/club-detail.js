const store = require('../../utils/store.js')
const util = require('../../utils/util.js')
const nav = require('../../utils/nav.js')

Page({
  data: {
    id: '',
    club: null,
    isAdmin: false,
    clubs: [],
    activities: [],
    members: [],
    notices: [],
    heroBg: '',
    footerText: '申请加入',
    footerClass: 'btn-primary',
    footerDisabled: false
  },

  onLoad(options) {
    this.setData({ id: (options && options.id) || '' })
  },

  onShow() {
    this.load()
  },

  load() {
    const club = store.getClub(this.data.id)
    if (!club) {
      wx.showToast({ title: '社团不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 600)
      return
    }

    const dark = util.shade(club.color, -0.24)
    const heroBg = 'linear-gradient(140deg, ' + club.color + ' 0%, ' + dark + ' 100%)'

    let footerText = '申请加入'
    let footerClass = 'btn-primary'
    let footerDisabled = false
    if (club.joined) {
      footerText = '已加入该社团'
      footerClass = 'btn-plain'
      footerDisabled = true
    } else if (club.pending) {
      footerText = '申请审核中'
      footerClass = 'btn-plain'
      footerDisabled = true
    } else if (club.isFull) {
      footerText = '社团人数已满'
      footerClass = 'btn-plain'
      footerDisabled = true
    }

    this.setData({
      club: club,
      isAdmin: store.isAdmin(),
      heroBg: heroBg,
      activities: club.activities.slice(0, 4),
      members: club.membersPreview,
      notices: club.notices,
      footerText: footerText,
      footerClass: footerClass,
      footerDisabled: footerDisabled
    })
    wx.setNavigationBarTitle({ title: club.name })
  },

  apply() {
    if (this.data.footerDisabled) return
    if (!store.isLoggedIn()) {
      nav.toLogin()
      return
    }
    const club = this.data.club
    wx.showModal({
      title: '申请加入 ' + club.name,
      editable: true,
      placeholderText: '一句话说明你想加入的理由',
      confirmText: '提交申请',
      confirmColor: '#3D6DFF',
      success: res => {
        if (!res.confirm) return
        const r = store.applyClub(club.id, res.content)
        wx.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
        this.load()
      }
    })
  },

  goActivity(e) {
    wx.navigateTo({
      url: '/pages/activity-detail/activity-detail?id=' + e.currentTarget.dataset.id
    })
  },

  goNotice(e) {
    wx.navigateTo({
      url: '/pages/notice-detail/notice-detail?id=' + e.currentTarget.dataset.id
    })
  },

  goAllActivities() {
    wx.switchTab({ url: '/pages/activities/activities' })
  },

  editClub() {
    wx.navigateTo({
      url: '/pages/admin/club-edit/club-edit?id=' + this.data.club.id
    })
  }
})
