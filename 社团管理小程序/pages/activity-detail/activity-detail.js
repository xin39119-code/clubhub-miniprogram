const store = require('../../utils/store.js')
const util = require('../../utils/util.js')
const nav = require('../../utils/nav.js')

Page({
  data: {
    id: '',
    activity: null,
    club: null,
    heroBg: '',
    isAdmin: false,
    avatars: [],
    footerText: '立即报名',
    footerClass: 'btn-primary',
    footerDisabled: false,
    canCancel: false
  },

  onLoad(options) {
    this.setData({ id: (options && options.id) || '' })
  },

  onShow() {
    this.load()
  },

  load() {
    const activity = store.getActivity(this.data.id)
    if (!activity) {
      wx.showToast({ title: '活动不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 600)
      return
    }

    const color = activity.clubColor || '#3D6DFF'
    const heroBg = 'linear-gradient(140deg, ' + color + ' 0%, ' + util.shade(color, -0.26) + ' 100%)'

    let footerText = '立即报名'
    let footerClass = 'btn-primary'
    let footerDisabled = false
    let canCancel = false

    if (activity.signed) {
      footerText = '已报名 · 取消报名'
      footerClass = 'btn-ghost'
      canCancel = activity.status === 'signup'
      footerDisabled = !canCancel
      if (!canCancel) footerText = '已报名'
    } else if (activity.status === 'ended') {
      footerText = '活动已结束'
      footerClass = 'btn-plain'
      footerDisabled = true
    } else if (activity.status === 'ongoing') {
      footerText = '活动进行中'
      footerClass = 'btn-plain'
      footerDisabled = true
    } else if (activity.isFull) {
      footerText = '名额已满'
      footerClass = 'btn-plain'
      footerDisabled = true
    }

    const avatars = activity.signupList.slice(0, 8)

    this.setData({
      activity: activity,
      club: activity.club,
      heroBg: heroBg,
      isAdmin: store.isAdmin(),
      avatars: avatars,
      footerText: footerText,
      footerClass: footerClass,
      footerDisabled: footerDisabled,
      canCancel: canCancel
    })
    wx.setNavigationBarTitle({ title: '活动详情' })
  },

  primary() {
    const act = this.data.activity
    if (act.signed) {
      this.cancel()
      return
    }
    if (this.data.footerDisabled) return
    if (!store.isLoggedIn()) {
      nav.toLogin()
      return
    }

    wx.showModal({
      title: '报名 ' + act.title,
      editable: true,
      placeholderText: '请填写手机号，方便社团联系你',
      confirmText: '确认报名',
      confirmColor: '#3D6DFF',
      success: res => {
        if (!res.confirm) return
        const r = store.signupActivity(act.id, { phone: res.content })
        if (r.needLogin) {
          nav.toLogin()
          return
        }
        wx.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
        this.load()
      }
    })
  },

  cancel() {
    if (!this.data.canCancel) {
      wx.showToast({ title: '报名已锁定，无法取消', icon: 'none' })
      return
    }
    wx.showModal({
      title: '取消报名',
      content: '确定要取消「' + this.data.activity.title + '」的报名吗？',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        const r = store.cancelSignup(this.data.activity.id)
        wx.showToast({ title: r.msg, icon: r.ok ? 'success' : 'none' })
        this.load()
      }
    })
  },

  goClub() {
    if (!this.data.club) return
    wx.navigateTo({
      url: '/pages/club-detail/club-detail?id=' + this.data.club.id
    })
  },

  manageSignups() {
    wx.navigateTo({
      url: '/pages/admin/signups/signups?id=' + this.data.activity.id
    })
  }
})
