const store = require('../../utils/store.js')
const util = require('../../utils/util.js')
const nav = require('../../utils/nav.js')

Page({
  data: {
    user: null,
    isAdmin: false,
    avatarText: '',
    myClubCount: 0,
    mySignupCount: 0,
    pendingCount: 0,
    myClubs: [],
    myApplications: [],
    version: '1.0.1',
    build: '1130a',

    // 登录浮层
    showLogin: false,
    loginRole: 'student',
    lname: '',
    lsid: '',
    lpwd: ''
  },

  onShow() {
    this.refresh()

    // 从其它页面点"去登录"跳到这里时，自动弹出登录浮层
    const app = getApp()
    if (app && app.globalData && app.globalData.openLogin) {
      app.globalData.openLogin = false
      this.openLogin()
    }
  },

  refresh() {
    const user = store.getUser()
    const myClubs = store.myClubs()
    this.setData({
      user: user,
      isAdmin: !!user && user.role === 'admin',
      avatarText: user ? util.avatarText(user.name) : '',
      myClubs: myClubs.slice(0, 4),
      myApplications: store.myPendingApplications(),
      myClubCount: myClubs.length,
      mySignupCount: store.mySignups().length,
      pendingCount: store.countPendingApplications()
    })
  },

  /* ---------- 登录浮层 ---------- */

  openLogin() {
    this.setData({
      showLogin: true,
      loginRole: 'student',
      lname: '',
      lsid: '',
      lpwd: ''
    })
  },

  openAdminLogin() {
    this.setData({
      showLogin: true,
      loginRole: 'admin',
      lname: '',
      lsid: '',
      lpwd: ''
    })
  },

  closeLogin() {
    this.setData({ showLogin: false })
  },

  switchLoginRole(e) {
    this.setData({ loginRole: e.currentTarget.dataset.role })
  },

  onLoginInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [field]: e.detail.value })
  },

  submitLogin() {
    let result = null
    if (this.data.loginRole === 'student') {
      result = store.loginStudent(this.data.lname, this.data.lsid)
    } else {
      result = store.loginAdmin(this.data.lpwd)
    }

    if (!result || !result.ok) {
      wx.showToast({ title: (result && result.msg) || '登录失败', icon: 'none' })
      return
    }

    this.setData({ showLogin: false })
    wx.showToast({ title: '登录成功', icon: 'success' })
    this.refresh()
  },

  /* ---------- 跳转 ---------- */

  goLogin() {
    nav.toLogin()
  },

  goMyClubs() {
    wx.navigateTo({ url: '/pages/my-clubs/my-clubs' })
  },

  goMySignups() {
    wx.navigateTo({ url: '/pages/my-activities/my-activities' })
  },

  goNotices() {
    wx.navigateTo({ url: '/pages/notices/notices' })
  },

  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/index/index' })
  },

  goClub(e) {
    wx.navigateTo({ url: '/pages/club-detail/club-detail?id=' + e.currentTarget.dataset.id })
  },

  logout() {
    wx.showModal({
      title: '退出登录',
      content: '退出后需要重新登录才能报名活动',
      confirmColor: '#3D6DFF',
      success: res => {
        if (!res.confirm) return
        store.logout()
        this.refresh()
        wx.showToast({ title: '已退出登录', icon: 'none' })
      }
    })
  },

  resetData() {
    wx.showModal({
      title: '重置演示数据',
      content: '将清空所有加入、报名和管理操作，恢复到初始演示状态。',
      confirmText: '确认重置',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        store.resetAll()
        this.refresh()
        wx.showToast({ title: '已重置', icon: 'success' })
      }
    })
  },

  about() {
    wx.showModal({
      title: '关于社团汇',
      content: '社团汇 v1.0.0\n高校社团管理小程序演示版\n学生端 + 管理员端，数据保存在本地缓存。',
      showCancel: false,
      confirmColor: '#3D6DFF'
    })
  }
})
