/* 跳转助手：失败时把原因弹出来，避免"点了没反应"无从排查 */

/**
 * 去登录：不再跳 pages/login，而是切到「我的」页并自动弹出登录浮层。
 * switchTab 是原生能力，不依赖页面路由，最稳。
 */
function toLogin() {
  const app = getApp()
  if (app && app.globalData) {
    app.globalData.openLogin = true
  }
  wx.switchTab({
    url: '/pages/mine/mine',
    fail: function (err) {
      console.error('[nav] 切到我的页失败', err)
      wx.showModal({
        title: '打不开登录',
        content: (err && err.errMsg) || '未知原因',
        showCancel: false,
        confirmText: '知道了'
      })
    }
  })
}

function to(url, title) {
  wx.navigateTo({
    url: url,
    fail: function (err) {
      const msg = (err && err.errMsg) || '未知原因'
      console.error('[nav] 跳转失败', url, err)
      wx.showModal({
        title: title || '页面打不开',
        content: msg,
        showCancel: false,
        confirmText: '知道了'
      })
    }
  })
}

module.exports = {
  toLogin: toLogin,
  to: to
}
