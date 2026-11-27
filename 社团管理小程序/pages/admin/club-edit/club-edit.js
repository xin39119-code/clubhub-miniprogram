const store = require('../../../utils/store.js')
const util = require('../../../utils/util.js')

Page({
  data: {
    id: '',
    isEdit: false,
    categories: ['学术科技', '文艺体育', '志愿公益', '实践创业', '其他'],
    categoryIndex: 1,
    emojis: ['🏫', '🕺', '🤖', '🏀', '🤝', '📷', '🎤', '🎨', '🚀', '🎸', '📚', '⚽', '🎬', '🧩', '🌱', '🎮'],
    colors: util.COLORS,
    form: {
      name: '',
      emoji: '🏫',
      color: '#3D6DFF',
      slogan: '',
      intro: '',
      description: '',
      location: '',
      contact: '',
      maxMembers: '',
      president: '',
      tags: ''
    }
  },

  onLoad(options) {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    const id = (options && options.id) || ''
    if (!id) {
      wx.setNavigationBarTitle({ title: '新建社团' })
      return
    }

    const club = store.getClub(id)
    if (!club) {
      wx.showToast({ title: '社团不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 600)
      return
    }

    const idx = this.data.categories.indexOf(club.category)
    this.setData({
      id: id,
      isEdit: true,
      categoryIndex: idx >= 0 ? idx : 4,
      form: {
        name: club.name,
        emoji: club.emoji,
        color: club.color,
        slogan: club.slogan || '',
        intro: club.intro || '',
        description: club.description || '',
        location: club.location || '',
        contact: club.contact || '',
        maxMembers: String(club.maxMembers),
        president: club.president || '',
        tags: (club.tags || []).join('，')
      }
    })
    wx.setNavigationBarTitle({ title: '编辑社团' })
  },

  onField(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['form.' + field]: e.detail.value })
  },

  onCategory(e) {
    this.setData({ categoryIndex: Number(e.detail.value) })
  },

  pickEmoji(e) {
    this.setData({ 'form.emoji': e.currentTarget.dataset.emoji })
  },

  pickColor(e) {
    this.setData({ 'form.color': e.currentTarget.dataset.color })
  },

  save() {
    const form = this.data.form
    const tags = form.tags
      .split(/[,，、\s]+/)
      .map(t => t.trim())
      .filter(t => !!t)
      .slice(0, 4)

    const payload = {
      id: this.data.id || undefined,
      name: form.name,
      category: this.data.categories[this.data.categoryIndex],
      emoji: form.emoji,
      color: form.color,
      slogan: form.slogan,
      intro: form.intro,
      description: form.description,
      location: form.location,
      contact: form.contact,
      maxMembers: form.maxMembers,
      president: form.president,
      tags: tags
    }

    const r = store.saveClub(payload)
    if (!r.ok) {
      wx.showToast({ title: r.msg, icon: 'none' })
      return
    }
    wx.showToast({ title: r.msg, icon: 'success' })
    setTimeout(() => wx.navigateBack(), 500)
  },

  remove() {
    wx.showModal({
      title: '删除社团',
      content: '删除后该社团的成员、活动与报名记录都会一并清除。',
      confirmText: '确认删除',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        store.removeClub(this.data.id)
        wx.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 500)
      }
    })
  }
})
