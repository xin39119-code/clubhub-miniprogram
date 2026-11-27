const store = require('../../utils/store.js')

Page({
  data: {
    role: 'student',
    name: '',
    studentId: '',
    password: '',
    demoPwd: 'admin123',
    ready: false
  },

  onLoad() {
    // 这个标记用于确认页面脚本确实执行了（排错用，正常也留着无妨）
    this.setData({ ready: true })
  },

  switchRole(e) {
    this.setData({ role: e.currentTarget.dataset.role })
  },

  onName(e) {
    this.setData({ name: e.detail.value })
  },

  onStudentId(e) {
    this.setData({ studentId: e.detail.value })
  },

  onPassword(e) {
    this.setData({ password: e.detail.value })
  },

  fillDemo() {
    this.setData({ password: this.data.demoPwd })
  },

  // 原方法名 submit，避开任何可能与框架内置属性重名的风险
  doLogin() {
    try {
      let result = null
      if (this.data.role === 'student') {
        result = store.loginStudent(this.data.name, this.data.studentId)
      } else {
        result = store.loginAdmin(this.data.password)
      }

      if (!result || !result.ok) {
        wx.showModal({
          title: '登录失败',
          content: (result && result.msg) || '未知错误',
          showCancel: false,
          confirmText: '知道了'
        })
        return
      }

      wx.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        this.back()
      }, 500)
    } catch (err) {
      console.error('[login] 登录异常', err)
      wx.showModal({
        title: '登录出错',
        content: String((err && err.message) || err).slice(0, 300),
        showCancel: false,
        confirmText: '知道了'
      })
    }
  },

  back() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({ url: '/pages/index/index' })
    }
  },

  skip() {
    this.back()
  }
})
