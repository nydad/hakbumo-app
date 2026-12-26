// 실제 주간 문자 뽑기에서 한 갈래씩 다른 후보를 잠깐 빼고 확인한다.
//   node tests/messages.mjs
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'
import { flaws } from './kit.mjs'

const bank = [...e.buzzTalks], copy = structuredClone
const root = { leftlight: ['goodnight', 0, 1], regular: ['tinyshop', 0, 0], borrowstar: ['letterstar', 0, 0], usagain: ['samebus', 0, 1], suresure: ['whitepage', 0, 0] }
const projects = { coinfair: 'coinbridge', slowrunner: 'relay', pageclub: 'pagefold', twoboxes: 'fourboxes', mazecard: 'firstchair', detourmap: 'countstep', mymargin: 'secondtry' }
root.twochairs = ['lunchpair', 0, 1]
const days = {
  goodnight: 'pocket', voicealarm: 'voice', longway: 'walk', onefork: 'snack', unopened: 'parcel',
  hallwaycall: 'listen', twocups: 'tea', justtwo: 'invite', calendarshare: 'seam', onequestion: 'curious',
}
const dorm = ['pink', 'seaweed', 'rollcall', 'breakfast', 'voicealarm', 'unopened', 'hallwaycall']
function fixture(t, n = 0, at = t.st[0]) {
  const id = t.id, s = e.makeFamily({ name: n ? '하람' : '유나', girl: n % 2, mom: n % 2 }, n + 17)
  Object.assign(s, {
    area: 0, role: 'work', board: ['academy:0', 'hobby:3', 'rest', 'rest', 'rest', 'rest', 'rest'],
    buzz: [], buzzAt: 0, 신뢰: t.far ? 39 : 77, 친구: 40, hush: 0, queue: [],
    repeatMode: id === 'seasonal' ? 2 : 1,
    school: t.work ? e.highs.work.name : dorm.includes(id) ? e.highs.sci.name : '',
  })
  if (t.phone !== 'none' && (t.phone !== 'all' || n)) s.flags.phone = true
  if (t.work) s.flags.hired = true
  if (id === 'eraserbits') s.flags.jeongsi = true
  if (id === 'unsend') s.스트레스 = 70
  if (id === 'twochairs' || id === 'endside') s.친구 = 62
  if (id === 'calendarshare') s.flags.separate = true
  if (id === 'justfriend') s.seen['f-hangup'] = 87
  if (['elderroom', 'secret3'].includes(id)) s.elder = { kind: 'second', girl: !n, name: '민서' }
  if (id === 'oldphone') s.buzz.push({ id: 'pork', week: 105, turn: 26, from: s.name, said: [[0, '나 오늘 급식 두 번 먹음']], back: 0 })
  if (id === 'sleepover2') s.buzz.push({ id: 'sleepover', turn: 49, back: 1 })
  if (t.slot) s.board[1] = t.slot === 'self' ? 'self:0' : t.slot
  if (projects[id]) s.buzz.push({ id: projects[id], turn: 29, back: 0, follow: n })
  if (root[id]) {
    const [prev, back, follow] = root[id]
    s.buzz.push({ id: prev, turn: prev === 'tinyshop' || prev === 'goodnight' ? 28 : 68, back, follow })
  }
  for (let week = 24 * 4; week < 132 * 4; week++) {
    s.turn = Math.floor(week / 4)
    s.week = week % 4
    if (e.stage(s) !== at || (t.done && ![11, 12, 1, 2].includes(e.month(s)))) continue
    if (t.done) s.sat = { mean: 65 }
    if (days[id]) s.since = { parentDay: days[id], turn: s.turn }
    if (e.buzz.fits(s, t)) return s
  }
  return null
}
function real(row) {
  assert.ok(row?.from && row.said.length, row?.id)
  for (const [who, text] of row.said) {
    assert([0, 1, 2, 3, 4].includes(who))
    assert.deepEqual(flaws(text), [], row.id + ' ' + text)
    if (who === 2) assert(text.split('|')[1], row.id + ' 사진 설명')
  }
}
const stats = { 도착: 0, 답장: 0, 한마디더: 0, 늦은답: 0, 무응답: 0 }
const next = (s) => { if (++s.week === 4) { s.week = 0; s.turn++ } }
const choose = (t, n, at) => {
  const s = fixture(t, n, at)
  if (!s) return false
  if (t.slot) assert(!e.buzz.fits({ ...s, board: Array(7).fill('rest') }, t), t.id + ' 이번 시간표에 없는 활동')
  if (root[t.id] || projects[t.id]) {
    const prev = s.buzz[0]
    for (const change of [{ late: 1 }, { back: null }, { follow: undefined }, { turn: s.turn - 5 }]) {
      assert(!e.buzz.fits({ ...s, buzz: [{ ...prev, ...change }] }, t), t.id + ' 앞선 약속이 없거나 얼마 안 됐다')
    }
    if (root[t.id]) assert(!e.buzz.fits({ ...s, buzz: [{ ...prev, follow: 1 - prev.follow }] }, t), t.id + ' 다른 대답에서 나온 뒷이야기')
  }
  e.buzzTalks.splice(0, e.buzzTalks.length, t)
  const row = e.buzz.week(s)
  assert.equal(row?.id, t.id, t.id + ' 발송')
  next(s)
  real(row)
  stats.도착++
  assert.deepEqual(e.buzz.waits(s), [row])
  assert.deepEqual(e.buzz.morePicks(s, row), [])
  assert.equal(e.buzz.picks(s, row).length, t.back.length)
  if (t.phone === 'none' || (t.phone === 'all' && !e.buzz.phoneOf({ ...s, turn: row.turn }))) assert.notEqual(row.from, s.name, t.id)
  for (const [i, a] of t.back.entries()) {
    const z = copy(s), live = z.buzz.at(-1)
    const say = e.buzz.picks(z, live)[i]
    assert(e.buzz.reply(z, live, i), t.id)
    stats.답장++
    assert.equal(live.said[live.sent][1], say)
    assert.deepEqual(flaws(say), [], t.id + ' ' + say)
    assert.equal(e.buzz.back(z, t.id), i)
    assert.equal(e.buzz.reply(z, live, 0), null)
    assert(!e.buzz.waits(z).length)
    real(live)
    const more = e.buzz.morePicks(z, live)
    assert.equal(more.length, a.more?.length || 0, t.id)
    for (let j = 0; j < more.length; j++) {
      const save = JSON.parse(JSON.stringify(z)), old = copy(save), b = save.buzz.at(-1), start = b.said.length
      assert(e.buzz.follow(save, b, j), t.id)
      stats.한마디더++
      real(b)
      assert.equal(b.said[start][1], more[j])
      assert.equal(b.said.at(-1)[0], 0)
      assert.equal(e.buzz.follow(save, b, j), null)
      assert.deepEqual(e.buzz.morePicks(save, b), [])
      old.buzz.at(-1).said = b.said
      old.buzz.at(-1).follow = j
      assert.deepEqual(save, old, t.id + ' 한마디 더 보낼 때 효과나 날짜가 바뀌었다')
    }
    next(z)
    assert.deepEqual(e.buzz.morePicks(z, live), [])
  }
  for (let j = 0; j < 13 && !row.shut; j++) {
    const got = e.buzz.week(s)
    if (got) {
      const z = copy(s), last = z.buzz.at(-1)
      assert.equal(got, row)
      assert(row.late)
      assert(e.buzz.reply(z, last, 0))
      assert.equal(e.buzz.back(z, t.id), null)
      assert.deepEqual(e.buzz.morePicks(z, last), [])
      real(last)
      stats.늦은답++
    }
    next(s)
  }
  assert(row.shut && !e.buzz.picks(s, row).length)
  stats.무응답++
  return true
}
try {
  for (const t of bank) {
    const phases = t.st.filter((st) => {
      const ok = choose(t, 0, st)
      if (ok) assert(choose(t, 1, st))
      return ok
    })
    assert.deepEqual(phases, t.st, t.id + ' 도착할 수 없는 학년')
  }
} finally {
  e.buzzTalks.splice(0, e.buzzTalks.length, ...bank)
}
console.log('○ 문자', bank.length, '갈래', stats)

