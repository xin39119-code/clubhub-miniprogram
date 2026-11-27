const store = require('../../../utils/store.js')

Page({
  data: {
    id: '',
    isEdit: false,
    scopes: [],
    scopeIndex: 0,
    form: {
      title: '',
      content: '',
      author: '学生社团联合会',
      pinned: false
    }
  },

  onLoad(options) {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }

    const clubs = store.listClubs({ sortBy: 'new' })
    const scopes = [{ id: '', name: '全校公告' }]
    clubs.forEach(c => scopes.push({ id: c.id, name: c.name }))

    const id = (options && options.id) || ''
    if (!id) {
      this.setData({ scopes: scopes })
      wx.setNavigationBarTitle({ title: '发布公告' })
      return
    }

    const notice = store.getNotice(id)
    if (!notice) {
      wx.showToast({ title: '公告不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 600)
      return
    }

    let scopeIndex = 0
    for (let i = 0; i < scopes.length; i++) {
      if (scopes[i].id === (notice.clubId || '')) scopeIndex = i
    }

    this.setData({
      id: id,
      isEdit: true,
      scopes: scopes,
      scopeIndex: scopeIndex,
      form: {
        title: notice.title,
        content: notice.content,
        author: notice.author,
        pinned: !!notice.pinned
      }
    })
    wx.setNavigationBarTitle({ title: '编辑公告' })
  },

  onField(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['form.' + field]: e.detail.value })
  },

  onScope(e) {
    this.setData({ scopeIndex: Number(e.detail.value) })
  },

  onPinned(e) {
    this.setData({ 'form.pinned': e.detail.value })
  },

  save() {
    const scope = this.data.scopes[this.data.scopeIndex] || { id: '' }
    const r = store.saveNotice({
      id: this.data.id || undefined,
      title: this.data.form.title,
      content: this.data.form.content,
      author: this.data.form.author,
      pinned: this.data.form.pinned,
      clubId: scope.id
    })
    if (!r.ok) {
      wx.showToast({ title: r.msg, icon: 'none' })
      return
    }
    wx.showToast({ title: r.msg, icon: 'success' })
    setTimeout(() => wx.navigateBack(), 500)
  },

  remove() {
    wx.showModal({
      title: '删除公告',
      content: '删除后无法恢复。',
      confirmText: '确认删除',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        store.removeNotice(this.data.id)
        wx.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 500)
      }
    })
  }
})
