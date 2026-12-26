// 졸업식까지의 생활을 직접 정해 두고, 같은 대학에 간 아이들의 가족 결말과 문장을 따로 확인한다.
// 첫날부터 매주 진행하는 시험은 endings.mjs 에 있다.
import { engine as e } from './engine.mjs'

export const terms = [88, 93, 100, 105, 112, 117]
// 공부 잘하는 고3 졸업생
export function graduate(seed = 12, options = {}) {
  const s = e.makeFamily(options, seed)
  for (const k of e.skills) s[k] = 92
  Object.assign(s, { 집중: 86, 자율: 83, 성실: 80, portfolio: 4, subjects: [2, 6], joints: ['local', 'local'] })
  s.recommendations = [e.colleges[6].school]
  for (const t of terms) {
    s.turn = t
    e.recordTerm(s)
  }
  s.turn = 119
  s.sat = e.csat(s)
  return s
}

export const memory = (n, row) => Array.from({ length: n }, (_, i) => ({ turn: 24 + i, trust: 80, other: 80, stress: 25, bond: 75, drive: 70, diligence: 65, tired: 30, ...row }))
export function ready(row, more = {}, options = {}) {
  const s = graduate(12, options)
  s.record = memory(95, row)
  s.history = Array.from({ length: 95 }, (_, i) => ({ turn: 24 + i, driver: -1, withMe: 0, cash: 100, board: Array(7).fill('rest'), hobby: 0 }))
  const r = s.record[0]
  Object.assign(s, { 신뢰: r.trust, 다른신뢰: r.other, 스트레스: r.stress, 부부: r.bond, 열정: r.drive, 성실: r.diligence, 피로: r.tired, 현금: 3000 }, more)
  return s
}

// 부모 역할과 이름이 달라져도 같은 사건에서 같은 갈래가 나오는지 본다.
export function* familyLives(options = {}, school = 3) {
  const choices = (s, mark, ...months) => {
    for (const k of [0, 1, 2]) {
      const list = months.filter((turn) => e.stage({ turn }) === k)
      if (list.length) (s.familyDays ||= []).push({ id: 'ho-back-r-desk', mark, months: list, t: list[0], title: '책상 밑에 쓴 약속', say: '“그럼 무슨 얘기부터 할까?”' })
    }
  }
  const often = Array.from({ length: 16 }, (_, i) => 25 + 5 * i)
  const wish = (s) => {
    s.pledges = 26
    for (const r of s.history) {
      r.role = 'near'
      if (r.turn % 3 === 0 && r.turn < 102) Object.assign(r, { chosen: 'balance', asked: 'balance', agreed: true })
    }
  }
  const hobby = (n) => (s) => {
    choices(s, '함께', ...often)
    for (const r of s.history) r.board[1] = 'hobby:' + n
  }
  const families = {
    myturn: wish,
    groupchat(s) {
      wish(s)
      s.flags.separate = 999
    },
    keys(s) {
      s.temper.order = false
      choices(s, '맡기기', ...often)
    },
    bookmark: hobby(4),
    screening: hobby(5),
    coach: hobby(3),
    workbench: hobby(2),
    extraChair: hobby(1),
    coinbox(s) {
      for (const r of s.history.slice(0, 42)) Object.assign(r, { cash: -80, dir: 'save' })
    },
    dayoff(s) {
      s.seen['h-burnout'] = 55
      choices(s, '쉬게', ...often)
    },
    wednesday(s) {
      s.seen['h-collapse'] = 55
      for (const r of s.history) r.dir = 'study'
    },
    unlisted(s) {
      s.temper.candor = false
      for (const r of s.history) Object.assign(r, { dir: 'study', board: Array(6).fill('academy:2').concat('rest') })
    },
    nightshift(s) {
      for (const r of s.history) r.role = 'work'
    },
    doorbell(s) {
      for (const r of s.record) if (r.turn >= 48 && r.turn < 84) r.trust = 37
      choices(s, '나서기', ...Array.from({ length: 14 }, (_, i) => 25 + i * 4))
      choices(s, '기다리기', ...Array.from({ length: 14 }, (_, i) => 85 + i * 2))
    },
  }
  for (const [tie, play] of Object.entries(families)) {
    const far = ['nightshift', 'unlisted'].includes(tie),
      s = ready(tie === 'unlisted' ? { trust: 26, other: 30 } : far ? { trust: 34, other: 70 } : {}, { offers: [school], registered: school }, options)
    s.자율 = 80
    play(s)
    yield { tie, s, far }
  }
}
