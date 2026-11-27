const store = require('../../../utils/store.js')

Page({
  data: {
    clubs: [],
    clubIndex: 0,
    clubId: '',
    club: null,
    list: [],
    keyword: ''
  },

  onLoad(options) {
    if (!store.isAdmin()) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    const clubs = store.listClubs({ sortBy: 'new' })
    let clubId = (options && options.clubId) || ''
    let clubIndex = 0
    if (!clubId && clubs.length > 0) clubId = clubs[0].id
    for (let i = 0; i < clubs.length; i++) {
      if (clubs[i].id === clubId) clubIndex = i
    }
    this.setData({ clubs: clubs, clubId: clubId, clubIndex: clubIndex })
    this.refresh()
  },

  onShow() {
    if (this.data.clubId) this.refresh()
  },

  refresh() {
    const club = store.getClub(this.data.clubId)
    let list = store.listMembers(this.data.clubId)
    if (this.data.keyword) {
      const kw = this.data.keyword.trim()
      list = list.filter(m => (m.name + m.studentId).indexOf(kw) >= 0)
    }
    this.setData({ club: club, list: list })
  },

  onClub(e) {
    const i = Number(e.detail.value)
    const club = this.data.clubs[i]
    if (!club) return
    this.setData({ clubIndex: i, clubId: club.id, keyword: '' })
    this.refresh()
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value })
    this.refresh()
  },

  setOfficer(e) {
    const id = e.currentTarget.dataset.id
    const role = e.currentTarget.dataset.role
    const r = store.setMemberRole(id, role)
    wx.showToast({ title: r.ok ? (role === 'officer' ? '已设为干事' : '已取消干事') : r.msg, icon: 'none' })
    this.refresh()
  },

  remove(e) {
    const id = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name
    wx.showModal({
      title: '移除成员',
      content: '确定将 ' + name + ' 移出该社团吗？',
      confirmColor: '#F4523E',
      success: res => {
        if (!res.confirm) return
        const r = store.removeMember(id)
        wx.showToast({ title: r.ok ? '已移除' : r.msg, icon: 'none' })
        this.refresh()
      }
    })
  }
})
