const store = require('../../../utils/store.js')
const util = require('../../../utils/util.js')

Page({
  data: {
    id: '',
    isEdit: false,
    clubs: [],
    clubIndex: 0,
    today: '',
    form: {
      title: '',
      date: '',
      startClock: '19:00',
      endClock: '21:00',
      location: '',
      quota: '',
      description: ''
    }
  },

  onLoad(options) {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }

    const clubs = store.listClubs({})
    const today = util.formatDateTime(new Date()).slice(0, 10)
    const id = (options && options.id) || ''

    if (!id) {
      this.setData({
        clubs: clubs,
        today: today,
        clubIndex: 0,
        'form.date': today
      })
      wx.setNavigationBarTitle({ title: '发布活动' })
      return
    }

    const act = store.getActivity(id)
    if (!act) {
      wx.showToast({ title: '活动不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 600)
      return
    }

    let clubIndex = 0
    for (let i = 0; i < clubs.length; i++) {
      if (clubs[i].id === act.clubId) clubIndex = i
    }

    this.setData({
      id: id,
      isEdit: true,
      clubs: clubs,
      today: today,
      clubIndex: clubIndex,
      form: {
        title: act.title,
        date: act.startTime.slice(0, 10),
        startClock: act.startTime.slice(11, 16),
        endClock: act.endTime.slice(11, 16),
        location: act.location,
        quota: String(act.quota),
        description: act.description || ''
      }
    })
    wx.setNavigationBarTitle({ title: '编辑活动' })
  },

  onField(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['form.' + field]: e.detail.value })
  },

  onClub(e) {
    this.setData({ clubIndex: Number(e.detail.value) })
  },

  onDate(e) {
    this.setData({ 'form.date': e.detail.value })
  },

  onStart(e) {
    this.setData({ 'form.startClock': e.detail.value })
  },

  onEnd(e) {
    this.setData({ 'form.endClock': e.detail.value })
  },

  buildPayload(draft) {
    const form = this.data.form
    const club = this.data.clubs[this.data.clubIndex]
    return {
      id: this.data.id || undefined,
      clubId: club ? club.id : '',
      title: form.title,
      startTime: form.date + ' ' + form.startClock,
      endTime: form.date + ' ' + form.endClock,
      location: form.location,
      quota: form.quota,
      description: form.description,
      draft: draft
    }
  },

  save() {
    const r = store.saveActivity(this.buildPayload(false))
    if (!r.ok) {
      wx.showToast({ title: r.msg, icon: 'none' })
      return
    }
    wx.showToast({ title: r.msg, icon: 'success' })
    setTimeout(() => wx.navigateBack(), 500)
  },

  saveDraft() {
    const r = store.saveActivity(this.buildPayload(true))
    if (!r.ok) {
      wx.showToast({ title: r.msg, icon: 'none' })
      return
    }
    wx.showToast({ title: r.msg, icon: 'success' })
    setTimeout(() => wx.navigateBack(), 500)
  },

  remove() {
    wx.showModal({
      title: '删除活动',
      content: '删除后该活动的报名记录会一并清除。',
      confirmText: '确认删除',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        store.removeActivity(this.data.id)
        wx.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 500)
      }
    })
  }
})
