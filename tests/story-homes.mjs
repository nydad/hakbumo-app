// 글을 읽는 여덟 집에서 잘 만나지 않는 조건. 학교, 앞선 사건과 생활을 마련한 뒤
// 실제로 이야기의 조건을 만족하는지를 확인한다. 달력에서 뽑힐 확률과 별개다.
import { engine as e } from './engine.mjs'
import { legacy } from './legacy-homes.mjs'
import { graduate, ready } from './graduates.mjs'

const months = {
  'g-leave2': '고1-1', 'u-nosusi-late': '고3-6',
  'g-newdesk': '고1-6', 'v-carpool-ear': '고1-5', 'v-floor': '고2-5', 'v-early-bed': '고2-10',
  'v-cold-voice': '고3-5', 'v-lastroom': '고3-12', 't-dog-walk': '초5-9', 't-turtle-tank': '중1-3',
  'h-blackout': '고1-7', 'h-big-summer': '중2-7', 'h-big-care': '중1-12', 'h-big-bonus': '중2-12',
  'r-stall': '고1-9', 'r-shop': '고3-5', 'r-race': '고2-9', 'r-pal-night': '고2-9', 'u-dream-bus': '고3-6', 'u-dream-way': '고3-7', 'u-dream-winter': '고3-1',
  'h-evict': '중2-9', 'h-post': '중2-9', 'h-us-1': '초6-9', 'h-us-2': '중2-9', 'h-near-1': '초6-9', 'h-info-1': '초6-9', 'h-work-1': '초6-9',
}
const jasa = new Set('c-pass g-bus g-yaja g-first g-bill g-leave g-leave2 g-moms g-friends g-report g-half g-class'.split(' '))
const elders = new Map()
function previous(far) {
  if (!elders.has(far)) {
    const child = legacy.heirOf(e.epilogue(ready({}, {}, { name: '정우', girl: 0 }), 3))
    const parent = ready(far ? { trust: 12, other: 15 } : {}, {}, { name: '하나', girl: 1, elder: child })
    elders.set(far, legacy.heirOf(e.epilogue(parent, 3)))
  }
  return structuredClone(elders.get(far))
}

function highSchool(s, id, kind) {
  s.high = { aim: kind, sent: {} }
  if (id.startsWith('c-pass-') || id === 'c-pass') s.high.sent[kind] = { in: true }
  if (id === 'p-work-next') s.high.sent.work = { in: false }
  if (id === 'g-work-field' || id === 'g-work-pay') s.flags.hired = 999
  if (id === 'g-leave2') s.seen['g-leave'] = s.turn - 6
  if (id === 'p-sci-won') s.high.sent.gift = { in: true }
  if (id === 'p-sci-dec' || id === 'g-lab-sci') s.high.sent.sci = { in: false }
  if (s.turn < 84) return
  s.school = e.highNames[kind] || e.towns[s.area][5][0]
  if (id === 'g-newdesk') s.high.left = [s.turn - 1, 'sci']
  if (id === 'v-lastroom') s.sat = e.csat(s)
  s.스트레스 = 76
  s.interests = [1, 1, 9, 1]
}
function romance(s, id) {
  const side = { late: 'library', study: 'pal', fight: 'library', school: 'silent', fest: 'eraser', return: 'refuse' }
  const plot = id.startsWith('w-love-') ? side[id.slice(7)] : id.split('-')[1]
  if (!plot || id === 'l-breakup-told') return
  const state = ['l-breakup-slump', 'l-breakup-seat'].includes(id) ? 'over' : ['pal', 'secret', 'breakup'].includes(plot) ? 'dating' : 'like'
  s.flags.phone = 999
  if (plot === 'refuse') s.seen['l-refuse-letter'] = s.turn - 5
  e.hearts.mark(plot, 1, { turn: s.turn - 5, from: s.turn - 5, state })(s)
}
function pressure(s, id) {
  const before = { 'h-nap': 'h-nosebleed', 'h-early': 'h-nosebleed', 'h-runaway': 'h-lock', 'h-burnout': 'h-listless', 'h-broke-again': 'h-broke', 'h-shingles': 'h-shoes' }[id]
  if (before) {
    s.count[before] = before === 'h-broke' ? 2 : 1
    s.seen[before] = s.turn - 8
  }
  if (id === 'h-broke-again') Object.assign(s, { 현금: -3500, debt: 2600, area: 5 })
  if (id === 'h-nap' || id === 'h-early') s.streak.tired = id === 'h-nap' ? 3 : 6
  if (id === 'h-runaway') Object.assign(s, { 신뢰: 15, 스트레스: 80, streak: { ...s.streak, cold: 12 } })
  if (id === 'h-shingles') s.streak.wornPartner = 5
  if (id === 'h-burnout') Object.assign(s, { 열정: 25, streak: { ...s.streak, low: 10 } })
  if (id.startsWith('h-big-')) s.현금 = 4700
  // 크게 싸우고도 반년 넘게 부부 사이가 바닥인 집의 갈림길
  if (/^h-(rooms|counsel|funeral|post)$/.test(id)) {
    s.count['h-fight'] = 2
    s.seen['h-fight'] = s.turn - 12
    s.부부 = 20
    s.slides = { ...s.slides, couple: { ...s.slides?.couple, coldAt: e.weekNo(s) - 40 } }
  }
  if (id === 'h-evict') s.현금 = -5000
  if (id === 'h-far-office') s.flags.movedFar = s.turn - 1
  // 크게 싸우고도 반년 넘게 바닥인 부부. 갈림길 넷 가운데 파견이 오는 집은 아래에서 찾는다.
  if (id === 'h-post') {
    Object.assign(s, { 부부: 20, role: 'work', slides: { couple: { from: 0, coldAt: e.weekNo(s) - 40, told: 0, said: 20 } } })
    s.count['h-fight'] = 1
    s.seen['h-fight'] = s.turn - 14
  }
  const role = /^h-(us|near|work|info)-/.exec(id)?.[1]
  if (role) Object.assign(s, { role: role === 'near' ? 'info' : 'near', tended: { [role]: s.turn - 13 }, 부부: 48, 신뢰: 52, 정보: 21 })
}

// 추천을 못 받아 꿈꾸던 대학에 못 쓴 고3. 정시까지 온 집은 그 대학에 떨어졌다.
const heldDreams = () => e.colleges.filter((c) => c.recommended && !c.special)
function lostDream(s, id, c) {
  Object.assign(s, graduate(s.seed, { ...s.family, name: s.name, area: 0 }), { turn: e.turnOf(months[id]), goal: { id: c.id }, recommendations: [], offers: [] })
  if (id === 'u-dream-winter') Object.assign(s, { picks: [c.id], outcomes: [{ id: c.id }] })
  else s.sat = null
}
export function storyHome(story, home, when) {
  const { id } = story
  const s = e.makeFamily({ ...home.family, name: home.name, area: 0 }, home.seed)
  s.turn = months[id] ? e.turnOf(months[id]) : when
  s.board = ['academy:1', 'academy:2', 'rest', 'family', 'rest', 'rest', 'rest']
  if (jasa.has(id) || /^(c-pass-|p-|g-|v-)/.test(id)) {
    const kind = jasa.has(id) ? 'jasa' : id.startsWith('v-') ? 'sci' : /^(?:c-pass|p|g)-(lang|sci|art|work)-?/.exec(id)?.[1] || 'local'
    highSchool(s, id, kind)
  } else if (id.startsWith('y-')) {
    s.elder = previous(id === 'y-far' || id === 'y-far2')
    if (id === 'y-far2') s.seen['y-far'] = 33
    s.현금 = 400
    s.부부 = 60
  } else if (/^(l-|w-love-)/.test(id)) romance(s, id)
  else if (id.startsWith('h-')) pressure(s, id)
  else if (id.startsWith('t-dog') || id === 't-turtle-tank') {
    const from = id.startsWith('t-dog') ? 't-dog' : 't-turtle'
    const now = s.turn
    s.turn = 28
    e.homeThings.fromStory(s, from, 0, false)
    s.seen[from] = s.turn
    s.turn = now
  } else if (id === 'f-winter-camp') s.seen['d-winter-camp'] = s.turn
  else if (id === 'f-justcake') s.seen['f-healthy'] = s.turn - 12
  else if (id === 'e-until') s.flags.untilHeard = 999
  else if (id === 'u-nosusi-late') s.seen['u-nosusi'] = e.turnOf('고3-3')
  else if (id === 'e-whosays') Object.assign(s, { registered: null, 현금: 2000, admission: '정시' })
  else if (id === 'e-sea-late') {
    s.flags.tripPromise = 999
    s.seen['e-until'] = s.turn - 6
  } else if (id === 'z-moved-friend') s.flags.newSchool = s.turn - 1
  else if (id === 'd-live-queue') s.board[0] = 'live:2'
  else if (id === 'r-stall' || id === 'r-shop' || id === 'r-race' || id === 'r-pal-night') {
    // 부부가 앞에서 한 일이 있어야 다음 이야기가 온다.
    const from = { 'r-stall': 'r-bread', 'r-shop': 'r-stall', 'r-race': 'r-run', 'r-pal-night': 'r-trip' }[id]
    s.flags[from] = 999
    s.seen[from] = s.turn - 14
  } else if (id.startsWith('u-dream-')) {
    const c = heldDreams().find((c) => {
      lostDream(s, id, c)
      return e.fits(s, story)
    })
    if (!c) return null
  }
  else return null
  // 위기의 확률은 바꾸지 않는다. 이 상황이 실제로 발동하는 집과 주를 찾는다.
  // 첫 연애 이야기는 아직 시작하지 않은 집 중에서 원래 이 갈래를 만나는 집을 고른다.
  const samples = story.crisis || id === 'l-breakup-told' ? 64 : 1
  for (let i = 0; i < samples; i++) {
    s.seed = home.seed + i
    if ((!story.crisis || story.crisis(s)) && e.fits(s, story)) return s
  }
  return null
}
