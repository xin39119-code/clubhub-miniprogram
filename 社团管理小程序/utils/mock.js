/* 演示数据：首次启动时写入本地缓存 */

const CATEGORIES = ['全部', '学术科技', '文艺体育', '志愿公益', '实践创业', '其他']

const SURNAMES = ['王', '李', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴', '徐', '孙', '马', '朱', '胡', '郭', '何', '高', '林', '罗']
const GIVEN = ['思远', '梦琪', '宇航', '一诺', '子涵', '俊杰', '佳怡', '浩然', '晨曦', '可欣', '锦程', '语桐', '子豪', '书瑶', '天佑', '艺涵', '嘉禾', '佳明', '清越', '雨桐']

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

function fmt(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

/** 相对今天偏移 days 天，hours 点开始 */
function offset(days, hours, minutes) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hours, minutes || 0, 0, 0)
  return fmt(d)
}

function nameOf(i, salt) {
  return SURNAMES[(i * 7 + salt * 3) % SURNAMES.length] + GIVEN[(i * 5 + salt * 7) % GIVEN.length]
}

function studentIdOf(i, salt) {
  return '202' + (1 + (i + salt) % 4) + String(1000 + ((i * 13 + salt * 7) % 9000))
}

const CLUBS = [
  {
    id: 'c1',
    name: '星野街舞社',
    category: '文艺体育',
    emoji: '🕺',
    color: '#FF7A9A',
    slogan: '用身体写诗，跳给世界看',
    intro: '零基础友好的街舞社团，每周两次团训，每学期一场专场演出。',
    description: '星野街舞社成立于 2015 年，是校内规模最大的街舞社团之一。\n\n我们开设 Hiphop、Popping、Breaking、Jazz 四个组别，无论有没有基础都可以加入，学长学姐手把手带。\n\n每周二、周四 19:00-21:00 在体育馆 B1 舞蹈房团训，每学期举办一次专场演出，也会组队参加市级高校街舞联赛。',
    location: '体育馆 B1 舞蹈房',
    contact: '138 0000 2210',
    maxMembers: 60,
    president: '王思远',
    tags: ['零基础友好', '每周团训', '校园演出']
  },
  {
    id: 'c2',
    name: '机器人协会',
    category: '学术科技',
    emoji: '🤖',
    color: '#3D6DFF',
    slogan: '把想法做成能动的东西',
    intro: '从 Arduino 到 ROS，一起做比赛机器人，实验室设备随便用。',
    description: '机器人协会依托自动化学院实验室，聚焦嵌入式开发、机械结构与算法控制。\n\n协会每年组织校内机器人大赛选拔，并代表学校参加 RoboMaster 校内赛、中国机器人大赛等赛事。\n\n零基础同学可以从前置课程「Arduino 入门工作坊」开始，通过考核后进入项目组。',
    location: '工程训练中心 3 楼 306',
    contact: '微信 robot_assoc',
    maxMembers: 50,
    president: '陈宇航',
    tags: ['竞赛保研', '实验室开放', '硬件开发']
  },
  {
    id: 'c3',
    name: '篮球社',
    category: '文艺体育',
    emoji: '🏀',
    color: '#FF9F45',
    slogan: '无兄弟，不篮球',
    intro: '每周三场对抗赛，新生杯与院系联赛的主力输出。',
    description: '篮球社是校内参与人数最多的体育社团，常年组织院系联赛、新生杯 3V3 与周末约球。\n\n固定活动场地为东区篮球场 1-4 号场，每周三、周五晚 18:30 开始常规对抗赛。\n\n欢迎所有水平的同学加入，我们会按水平分组，保证每个人都有上场时间。',
    location: '东区篮球场',
    contact: '137 0000 5566',
    maxMembers: 80,
    president: '赵一诺',
    tags: ['院系联赛', '每周约球', '新生杯']
  },
  {
    id: 'c4',
    name: '青年志愿者协会',
    category: '志愿公益',
    emoji: '🤝',
    color: '#2FC08A',
    slogan: '一起把善意做成日常',
    intro: '敬老院陪伴、支教、赛会服务，志愿时长可累计认证。',
    description: '青年志愿者协会下设敬老服务队、支教队、赛会服务队三支队伍。\n\n每学期固定开展 12 场以上志愿服务活动，累计志愿时长可开具官方证明，用于评奖评优与综测加分。\n\n我们相信志愿服务不是任务，而是一种生活方式。',
    location: '大学生活动中心 208',
    contact: '136 0000 3344',
    maxMembers: 200,
    president: '周子涵',
    tags: ['志愿时长', '综测加分', '长期项目']
  },
  {
    id: 'c5',
    name: '摄影协会',
    category: '文艺体育',
    emoji: '📷',
    color: '#8B6BFF',
    slogan: '记录光，也记录你',
    intro: '人像、风光、街拍、后期，器材可以借，技术一起练。',
    description: '摄影协会汇聚了校内最会拍照的一群人。\n\n协会每月组织一次外拍活动，每学期举办一次摄影展，并提供相机借用与后期修图教学。\n\n不管你是用单反还是手机，只要喜欢记录，这里都欢迎你。',
    location: '艺术楼 401 影棚',
    contact: '微信 photo_club',
    maxMembers: 60,
    president: '吴俊杰',
    tags: ['外拍活动', '器材借用', '摄影展']
  },
  {
    id: 'c6',
    name: '辩论队',
    category: '学术科技',
    emoji: '🎤',
    color: '#FFB020',
    slogan: '把话说清楚，是种能力',
    intro: '校队选拔制，每周模辩，打遍省内高校辩论联赛。',
    description: '校辩论队由各院系辩论骨干组成，代表学校参加省级与全国高校辩论赛事。\n\n日常训练包括每周一次模辩、一次专题研讨，内容覆盖逻辑、表达、资料检索与临场反应。\n\n每年秋季面向全体新生招新，通过两轮面试后进入预备队。',
    location: '教学楼 A305 研讨室',
    contact: '138 0000 9900',
    maxMembers: 40,
    president: '孙浩然',
    tags: ['省赛', '面试选拔', '表达训练']
  },
  {
    id: 'c7',
    name: '动漫社',
    category: '其他',
    emoji: '🎨',
    color: '#FF6B6B',
    slogan: '二次元的快乐老家',
    intro: 'cosplay、同人创作、漫展团建，一起玩得尽兴。',
    description: '动漫社是校内最活跃的兴趣社团之一，下设 cos 部、画手部、声优部与游戏部。\n\n每学期组织一次漫展团建、一次同人志征稿，并参与校庆游园会的舞台演出。\n\n不要求任何技能，只要你喜欢，就能找到同好。',
    location: '大学生活动中心 302',
    contact: '微信 anime_club',
    maxMembers: 150,
    president: '马晨曦',
    tags: ['漫展团建', 'cosplay', '同人创作']
  },
  {
    id: 'c8',
    name: '创业俱乐部',
    category: '实践创业',
    emoji: '🚀',
    color: '#18B4C4',
    slogan: '从一个点子，到一支团队',
    intro: '组队打比赛、对接导师与投资，把项目真正跑起来。',
    description: '创业俱乐部由校创新创业学院指导，面向有创业想法的同学提供组队、培训与资源对接。\n\n每年组织「互联网+」「挑战杯」等赛事的校内辅导，优秀项目可获得孵化场地与种子资金支持。\n\n我们更看重执行力，欢迎技术、设计、运营各类同学加入。',
    location: '创新创业园 B 座 105',
    contact: '微信 startup_club',
    maxMembers: 80,
    president: '朱可欣',
    tags: ['项目孵化', '赛事辅导', '资源对接']
  }
]

const ACTIVITIES = [
  {
    id: 'a1',
    clubId: 'c1',
    title: '星野街舞社秋季专场《Wild》',
    startTime: offset(5, 19, 0),
    endTime: offset(5, 21, 30),
    location: '大学生活动中心 报告厅',
    quota: 300,
    description: '一年一度的秋季专场演出，四个组别全员上阵，另有兄弟院校舞团助演。\n\n演出时长约 150 分钟，凭报名记录入场，座位先到先得。欢迎带着朋友一起来看！'
  },
  {
    id: 'a2',
    clubId: 'c1',
    title: 'Hiphop 基础班团训（第 8 周）',
    startTime: offset(1, 19, 0),
    endTime: offset(1, 21, 0),
    location: '体育馆 B1 舞蹈房',
    quota: 30,
    description: '本周基础班内容为 bounce 与 rock 的基本律动，零基础可参加。\n\n请穿运动鞋与宽松衣物，提前 10 分钟到场热身。'
  },
  {
    id: 'a3',
    clubId: 'c2',
    title: 'Arduino 入门工作坊（第 3 期）',
    startTime: offset(3, 14, 0),
    endTime: offset(3, 17, 0),
    location: '工程训练中心 306',
    quota: 30,
    description: '三小时带你点亮第一块开发板：认识引脚、写第一个程序、做一个小夜灯。\n\n协会提供全套器材，无需自备电脑，带上好奇心就行。'
  },
  {
    id: 'a4',
    clubId: 'c2',
    title: '校机器人大赛校内选拔赛',
    startTime: offset(12, 9, 0),
    endTime: offset(12, 17, 0),
    location: '工程训练中心 一层大厅',
    quota: 60,
    description: '选拔赛分为循迹赛与对抗赛两个赛道，优胜队伍将代表学校参加省赛。\n\n可个人报名，现场自由组队；也可组队报名，每队 3-5 人。'
  },
  {
    id: 'a5',
    clubId: 'c3',
    title: '新生杯 3V3 篮球赛',
    startTime: offset(6, 15, 0),
    endTime: offset(6, 18, 0),
    location: '东区篮球场',
    quota: 48,
    description: '面向全校新生的 3V3 篮球赛，自由组队，每队 3-4 人。\n\n前三名队伍有奖品与证书，现场还有三分球大赛。'
  },
  {
    id: 'a6',
    clubId: 'c3',
    title: '周三晚常规对抗赛',
    startTime: offset(-2, 18, 30),
    endTime: offset(-2, 21, 0),
    location: '东区篮球场',
    quota: 40,
    description: '常规对抗赛，按水平分 A/B 两组，现场记分。'
  },
  {
    id: 'a7',
    clubId: 'c4',
    title: '社区敬老院陪伴志愿活动',
    startTime: offset(2, 8, 30),
    endTime: offset(2, 12, 0),
    location: '校门口集合 · 幸福里社区',
    quota: 20,
    description: '陪老人聊天、表演小节目、协助整理房间。\n\n本次活动可认证志愿时长 3 小时，需自备水杯，统一乘车前往。'
  },
  {
    id: 'a8',
    clubId: 'c4',
    title: '校园垃圾分类宣传',
    startTime: offset(-5, 12, 0),
    endTime: offset(-5, 15, 0),
    location: '一食堂门口',
    quota: 25,
    description: '在食堂门口设置宣传点，通过小游戏向同学普及垃圾分类知识。'
  },
  {
    id: 'a9',
    clubId: 'c5',
    title: '秋日校园人像外拍',
    startTime: offset(4, 15, 0),
    endTime: offset(4, 18, 0),
    location: '图书馆前集合',
    quota: 16,
    description: '秋日银杏季人像外拍，协会提供 4 台相机与反光板，可现场借用。\n\n模特由协会成员担任，出片统一整理后分享。'
  },
  {
    id: 'a10',
    clubId: 'c7',
    title: '冬日漫展同好见面会',
    startTime: offset(9, 13, 0),
    endTime: offset(9, 17, 0),
    location: '大学生活动中心 多功能厅',
    quota: 80,
    description: '漫展同好见面会：自由 cos、周边交换、抽奖与舞台表演。\n\n报名后请加入活动群，coser 需提前报备角色。'
  },
  {
    id: 'a11',
    clubId: 'c6',
    title: '新生辩论赛决赛（表演赛）',
    startTime: offset(7, 19, 0),
    endTime: offset(7, 21, 0),
    location: '图书馆 学术报告厅',
    quota: 100,
    description: '校辩论队带来的表演赛，赛后设自由提问与招新答疑环节。'
  },
  {
    id: 'a12',
    clubId: 'c8',
    title: '创业计划书写作分享会',
    startTime: offset(10, 19, 0),
    endTime: offset(10, 21, 0),
    location: '创新创业园 B 座 105',
    quota: 40,
    description: '邀请往届「互联网+」国赛获奖团队分享商业计划书写作与路演技巧。',
    draft: true
  }
]

const NOTICES = [
  {
    id: 'n1',
    clubId: '',
    title: '2026 年秋季社团招新正式启动',
    content: '各位同学：\n\n本学期社团招新于 11 月 25 日正式开始，共有 8 个社团参与招新。\n\n参与方式：在小程序「社团」页浏览社团详情，点击「申请加入」并填写理由，等待社团管理员审核通过即可。\n\n每个社团名额有限，先到先得。\n\n学生社团联合会\n2026 年 11 月 25 日',
    author: '学生社团联合会',
    pinned: true,
    createdAt: offset(-1, 9, 0)
  },
  {
    id: 'n2',
    clubId: 'c1',
    title: '星野街舞社秋季专场门票开放领取',
    content: '秋季专场《Wild》将于本周五 19:00 在大学生活动中心报告厅开演。\n\n报名通道已在小程序「活动」页开放，凭报名记录入场，无需换票。\n\n演出当天 18:30 开始入场，请提前到场。',
    author: '星野街舞社',
    pinned: false,
    createdAt: offset(-2, 20, 30)
  },
  {
    id: 'n3',
    clubId: '',
    title: '关于社团活动场地申请流程调整的通知',
    content: '自本月起，社团活动场地申请统一在小程序管理端提交，不再接收线下纸质表。\n\n请各社团负责人至少提前 3 个工作日在活动发布时填写场地信息，由社团联合会统一向场馆中心报备。',
    author: '学生社团联合会',
    pinned: false,
    createdAt: offset(-4, 15, 20)
  },
  {
    id: 'n4',
    clubId: 'c4',
    title: '青年志愿者协会冬季支教志愿者招募',
    content: '冬季支教项目现招募志愿者 20 名，服务时间为寒假第一周，地点为对口帮扶小学。\n\n要求：有耐心、能连续参与 5 天、有支教经验者优先。\n\n报名请联系会长周子涵，截止时间 12 月 5 日。',
    author: '青年志愿者协会',
    pinned: false,
    createdAt: offset(-6, 10, 10)
  }
]

const FOUNDED = {
  c1: '2015-09-01',
  c2: '2016-03-01',
  c3: '2012-09-01',
  c4: '2010-05-04',
  c5: '2014-10-01',
  c6: '2013-09-01',
  c7: '2011-09-01',
  c8: '2018-04-01'
}

function createDb() {
  const clubs = CLUBS.map(c => Object.assign({}, c, {
    createdAt: (FOUNDED[c.id] || '2020-09-01') + ' 10:00'
  }))

  // 社团成员
  const members = []
  clubs.forEach((c, ci) => {
    const total = 12 + (ci % 5) * 3
    for (let i = 0; i < total; i++) {
      const isPresident = i === 0
      const name = isPresident ? c.president : nameOf(i, ci + 1)
      members.push({
        id: 'm_' + c.id + '_' + i,
        clubId: c.id,
        userId: isPresident ? 'seed_' + c.id : 'seed_' + c.id + '_' + i,
        name: name,
        studentId: studentIdOf(i, ci),
        role: isPresident ? 'president' : (i < 3 ? 'officer' : 'member'),
        joinedAt: '2025-09-1' + (i % 9) + ' 12:00',
        status: 'active'
      })
    }
  })

  // 活动报名
  const signups = []
  ACTIVITIES.forEach((a, ai) => {
    if (a.draft) return
    const clubMembers = members.filter(m => m.clubId === a.clubId)
    const count = Math.min(a.quota - 1, 4 + (ai * 3) % 11)
    for (let i = 0; i < count; i++) {
      const m = clubMembers[(i * 5 + ai) % clubMembers.length]
      signups.push({
        id: 's_' + a.id + '_' + i,
        activityId: a.id,
        activityTitle: a.title,
        userId: m.userId,
        name: m.name,
        studentId: m.studentId,
        phone: '13' + (5 + i % 6) + '0000' + String(1000 + i),
        remark: '',
        checkedIn: a.endTime < fmt(new Date()),
        createdAt: offset(-(3 + i % 4), 12, 0)
      })
    }
  })

  // 待审批的入社申请
  const applications = [
    {
      id: 'ap1',
      clubId: 'c2',
      clubName: '机器人协会',
      clubEmoji: '🤖',
      userId: 'seed_ap_1',
      name: '李梦琪',
      studentId: '20230115',
      reason: '大一自动化专业，自学过一点 C 语言，想跟着做真实的机器人项目。',
      status: 'pending',
      createdAt: offset(-1, 14, 20)
    },
    {
      id: 'ap2',
      clubId: 'c5',
      clubName: '摄影协会',
      clubEmoji: '📷',
      userId: 'seed_ap_2',
      name: '徐佳怡',
      studentId: '20240228',
      reason: '喜欢拍人像，自己有台二手微单，想找人一起外拍，也想学后期。',
      status: 'pending',
      createdAt: offset(-2, 21, 5)
    },
    {
      id: 'ap3',
      clubId: 'c4',
      clubName: '青年志愿者协会',
      clubEmoji: '🤝',
      userId: 'seed_ap_3',
      name: '林语桐',
      studentId: '20240399',
      reason: '高中做过两年敬老院志愿者，想继续做下去。',
      status: 'pending',
      createdAt: offset(0, 8, 40)
    }
  ]

  return {
    version: 1,
    createdAt: fmt(new Date()),
    currentUser: null,
    users: [],
    clubs: clubs,
    members: members,
    activities: ACTIVITIES.map(a => Object.assign({}, a, { createdAt: offset(-7, 10, 0) })),
    signups: signups,
    notices: NOTICES.map(n => Object.assign({}, n)),
    applications: applications
  }
}

module.exports = {
  CATEGORIES,
  createDb
}
