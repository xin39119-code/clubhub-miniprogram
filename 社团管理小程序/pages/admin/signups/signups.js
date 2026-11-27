const store = require('../../../utils/store.js')

Page({
  data: {
    activityId: '',
    activity: null,
    activities: [],
    actIndex: 0,
    list: [],
    checkedCount: 0,
    keyword: ''
  },

  onLoad(options) {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    const activities = store.listActivities({ withDraft: true })
    let activityId = (options && options.id) || ''
    let actIndex = 0
    if (!activityId && activities.length > 0) {
      activityId = activities[0].id
    }
    for (let i = 0; i < activities.length; i++) {
      if (activities[i].id === activityId) actIndex = i
    }
    this.setData({
      activities: activities,
      activityId: activityId,
      actIndex: actIndex
    })
    this.refresh()
  },

  onShow() {
    if (this.data.activityId) this.refresh()
  },

  refresh() {
    const activity = store.getActivity(this.data.activityId)
    if (!activity) {
      this.setData({ activity: null, list: [], checkedCount: 0 })
      return
    }
    let list = activity.signupList
    if (this.data.keyword) {
      const kw = this.data.keyword.trim()
      list = list.filter(s => (s.name + s.studentId + s.phone).indexOf(kw) >= 0)
    }
    const checkedCount = activity.signupList.filter(s => s.checkedIn).length
    this.setData({
      activity: activity,
      list: list,
      checkedCount: checkedCount
    })
    wx.setNavigationBarTitle({ title: '报名名单' })
  },

  onAct(e) {
    const i = Number(e.detail.value)
    const act = this.data.activities[i]
    if (!act) return
    this.setData({ actIndex: i, activityId: act.id, keyword: '' })
    this.refresh()
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
    this.refresh()
  },

  toggle(e) {
    const r = store.toggleCheckIn(e.currentTarget.dataset.id)
    if (r.ok) this.refresh()
  },

  allIn() {
    wx.showModal({
      title: '全部签到',
      content: '将该活动所有报名同学标记为已签到？',
      confirmColor: '#2FC08A',
      success: res => {
        if (!res.confirm) return
        const r = store.checkInAll(this.data.activityId)
        wx.showToast({ title: '已签到 ' + r.count + ' 人', icon: 'none' })
        this.refresh()
      }
    })
  },

  exportList() {
    const act = this.data.activity
    if (!act) return
    const lines = []
    lines.push('活动：' + act.title)
    lines.push('时间：' + act.startTime + ' 至 ' + act.endTime)
    lines.push('地点：' + act.location)
    lines.push('报名人数：' + act.signupCount + ' / ' + act.quota)
    lines.push('————————————')
    act.signupList.forEach((s, i) => {
      lines.push((i + 1) + '. ' + s.name + '  ' + s.studentId + '  ' + s.phone + '  ' + (s.checkedIn ? '已签到' : '未签到'))
    })
    wx.setClipboardData({
      data: lines.join('\n'),
      success: () => wx.showToast({ title: '名单已复制', icon: 'success' })
    })
  }
})
