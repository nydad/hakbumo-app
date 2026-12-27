// node tests/calendar.mjs [집 수] [--read]
// 초5부터 중2까지의 글을 달력과 하나도 빠짐없이 맞춰 본다. 읽어서 찾던 것을 기계가 찾게 한 것이다.
//   학교 말이 든 이야기와 줄이 방학에도 나올 수 있으면, atSchool: true 를 달았거나 사람이 읽고 괜찮다고 적은 글이어야 한다.
//   지금이 방학이라고 말하는 글은 atSchool: false 를 달아야 학교에 가는 주에 안 나온다.
//   ‘지난달’, ‘보름째’처럼 지난 시간을 못 박은 글은 사람이 읽고 맞다고 적은 글이어야 한다.
// 새 글이 걸리면 이렇게 한다.
//   학교에 가는 날에만 맞는 글이면 atSchool: true 를 단다. 틀릴 수 있는 시간이면 ‘얼마 전에’처럼 고친다.
//   그대로 맞는 글이면 목록을 읽어 보고 node tests/calendar.mjs --read 로 적어 둔다. 안 읽고 적지 않는다.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { engine as e, familyOf, policyOf, ways } from './engine.mjs'

const book = new URL('./calendar-read.json', import.meta.url),
  homes = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 24),
  read = new Set(JSON.parse(readFileSync(book, 'utf8'))),
  end = 72
const markOf = (t) => {
  let n = 5381
  for (let i = 0; i < t.length; i++) n = (Math.imul(n, 33) ^ t.charCodeAt(i)) >>> 0
  return n.toString(36)
}
const schoolWords = /학교|등교|하교|하굣길|등굣길|급식|교실|담임|반 애|반에서|짝꿍|수업|체육|쉬는 시간|점심시간|교문|운동장|복도|알림장|준비물|지각|조퇴|결석|방과 ?후|교복|실내화|칠판|[1-7]교시|시간표|수행평가|조별|모둠|동아리|학예회|장기 ?자랑|보건실|매점/,
  timeWords = /지난주|저번 주|지난달|저번 달|이번 달(만|에만|에)|올해만|[한두세네]\s?(주|달) (전|째|뒤|만에)|[0-9]+(주|일|달) (전|째|만에)|보름|일주일 (전|째|만에)|열흘|며칠 (전|만에)|작년|재작년|지난 (봄|여름|가을|겨울|학기|방학)/
// 지금이 방학이라고 말하는 글. 학교에 가는 주에 나오면 틀린다.
const breakWords = /방학이(라|고|다|니|어서|지)|방학 (중|내내)|이번 방학|방학 숙제|개학 전|방학인데/
const hangul = /[가-힣]/
// 함수로 쓴 글은 그 안의 글자만 꺼낸다. 어느 가지로 갈지는 모르므로 다 본다.
const textsIn = (v) =>
  typeof v === 'function'
    ? [...v.toString().replace(/\/\/[^\n]*/g, '').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]).filter((t) => hangul.test(t))
    : typeof v === 'string' ? [v]
      : Array.isArray(v) ? v.flatMap(textsIn)
        : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => (textKeys.has(k) ? textsIn(x) : []))
          : []
const textKeys = new Set(['title', 'text', 'lines', 'pick', 'faces', 'say', 'then', 'miss', 'slip', 'risk', 'forks', 'right', 'wrong', 'forms', 't', 'talk', 'reply'])
const sentences = (t) => t.split(/(?<=[.?!…]”?)\s+/)
// 이 이야기나 줄이 나올 수 있는 [달, 주] 가운데 학교에 안 가는 때가 있나
const weeks = Array.from({ length: 48 }, (_, i) => ({ turn: 24 + ((i >> 2) % 12), week: i % 4 })),
  noClass = weeks.filter((s) => !e.classWeek({ ...s })),
  inClass = weeks.filter((s) => e.classWeek({ ...s }))
const opens = ({ from, to, months, week }, list = noClass) =>
  list.some((s) => {
    const m = e.month(s)
    if (months && !months.includes(m)) return false
    if (typeof week === 'number' && week !== s.week) return false
    if (from == null) return true
    for (let t = Math.max(from, 24); t <= Math.min(to, end - 1); t++) if (e.month({ turn: t }) === m) return true
    return false
  })

// ── 초5~중2에 나올 수 있는 이야기 ──
const { all } = e.storyBook()
const windowOf = (x) => {
  if (x.at) {
    const at = [x.at].flat().map((a) => (typeof a === 'string' ? e.turnOf(a) : a))
    return { from: Math.min(...at), to: Math.max(...at) }
  }
  return x.from ? { from: e.turnOf(x.from), to: e.turnOf(x.to || '고3-12') } : {}
}
const late = new Set(),
  spanned = (a) => (a.span || []).some(([from]) => e.turnOf(from) < end)
for (const a of Object.values(e.affairs)) {
  if (spanned(a)) continue
  for (const id of [a.open, a.good, a.bad, a.away, ...(a.beats || []).map((b) => b.id)]) if (typeof id === 'string') late.add(id)
}
const tales = [...all.values()].filter((x) => {
  const w = windowOf(x)
  if (w.from != null) return w.from < end && w.to >= 24
  return !late.has(x.id) && !/^(c|d|e|g|p|q|u|v|hx|q2|n|y)-/.test(x.id)
})
// ── 같은 때의 한 줄 ──
const lines = []
const line = (where, r) => {
  if (!r) return
  for (const x of [r, ...(r.forms || []), r.slip, r.miss]) if (x) lines.push({ where, months: r.months, r: typeof x === 'string' ? { ...r, t: x } : { ...r, ...x } })
}
e.feedLines.forEach((r) => (r.st && !r.st.some((x) => x < 2) ? 0 : line('feed/' + r.act, r)))
for (const [id, rows] of Object.entries(e.afterBook)) if (!late.has(id) && !/^(c|d|e|g|p|q|u|v|hx|q2|n|y)-/.test(id)) for (const r of [rows].flat()) line('after/' + id, r)
for (const [id, a] of Object.entries(e.affairs)) if (spanned(a)) for (const k of ['signs', 'lines']) for (const r of a[k] || []) line(id + '/' + k, r)

const found = [],
  asks = /classWeek|atSchool|schoolToday|isVacation|schoolOut/
const look = (where, texts, closed, never) => {
  for (const t of new Set(texts.flatMap(sentences))) {
    const why = !closed && schoolWords.test(t) && !/^[^“”]*방학/.test(t) ? '학교' : !never && breakWords.test(t) ? '방학' : timeWords.test(t) ? '시간' : ''
    if (why) found.push({ where, t, why, mark: markOf(t) })
  }
}
for (const x of tales) {
  const w = { ...windowOf(x), months: x.months, week: x.week }
  look(x.id, textsIn(x), x.atSchool != null || !opens(w), x.atSchool === false || !opens(w, inClass))
}
for (const { where, r, months } of lines) {
  // 글에 이런 말이 있으면 엔진이 스스로 거르는 것(course.js 의 amissBook)은 방학에 안 나온다.
  const barred = typeof r.t === 'string' && noClass.filter((s) => !months || months.includes(e.month(s))).every((s) => e.amiss({ ...e.startFamily({ name: '시우', girl: 0, mom: 1, diff: 1, area: 0 }, 5), ...s }, r.t))
  look(where, textsIn(r.t), r.atSchool != null || barred || asks.test(String(r.if || '')) || !opens({ months }), r.atSchool === false || asks.test(String(r.if || '')) || /vacation/.test(where) || !opens({ months }, inClass))
}
const fresh = found.filter((x) => !read.has(x.mark))
if (process.argv.includes('--read')) {
  writeFileSync(book, JSON.stringify([...new Set(found.map((x) => x.mark))].sort()).replaceAll(',', ',\n') + '\n')
  console.log(`읽은 글 ${new Set(found.map((x) => x.mark)).size}개를 적었다. 새로 적은 글 ${fresh.length}개`)
} else if (fresh.length) {
  for (const x of fresh) console.log(`  ${x.why} ${x.where}: ${x.t}`)
  console.log(`읽고 확인해야 할 글 ${fresh.length}개. 이 파일 맨 위에 적은 대로 고치거나 적어 둔다.`)
  process.exitCode = 1
}
console.log(`이야기 ${tales.length}편과 한 줄 ${lines.length}개에서 학교나 지난 시간을 말하는 글 ${found.length}개를 맞춰 봤다`)

// ── 달을 열 때 잡아 둔 이야기도 그 주에 다시 본다(calendar.js 의 holdBack). ──
{
  const s = e.startFamily({ name: '시우', girl: 0, mom: 1, diff: 1, area: 0 }, 11),
    at = (turn, week, id) => {
      Object.assign(s, { turn, week, queue: [{ kind: 'story', id, week }], due: [], seen: {} })
      e.holdBack(s)
      return s.queue.map((q) => q.id + ' ' + q.week).join()
    },
    pick = (turn) => tales.map((x) => e.storyOf(x.id)).find((x) => x?.atSchool === true && !x.crisis && e.fits({ ...s, turn, week: 1, queue: [], due: [], seen: {} }, x)),
    tale = pick(40),
    // 7월 넷째 주는 방학이다.
    later = pick(28)
  assert(tale && later, '확인할 이야기를 못 찾았다')
  assert.equal(at(40, 1, tale.id), tale.id + ' 1', '학교에 가는 주의 이야기를 내렸다')
  assert.equal(at(28, 3, later.id), '', '방학에 학교 이야기가 남았다')
  assert(s.due.some((d) => d.id === later.id), '방학에 못 온 이야기를 다음 달로 미루지 않았다')
}

// ── 실제로 키워서 확인한다. atSchool 을 단 이야기와 줄은 학교에 안 가는 주에 한 번도 나오지 않는다. ──
const strip = (t) => String(t).replace(/<[^>]*>/g, '')
let shown = 0
const marked = new Set(tales.filter((x) => x.atSchool != null).map((x) => x.id))
for (let i = 0; i < homes; i++) {
  const { options, seed } = familyOf(i),
    s = e.startFamily(options, seed),
    policy = policyOf(Object.keys(ways)[i % 6])
  for (let k = 0; k < 2000 && !s.end && s.turn < end; k++) {
    const item = e.current(s)
    if (!item) {
      const at = `${i}번 집 ${s.turn}달 ${s.week}주`,
        off = !e.schoolToday(s)
      const out = e.weekTick(s)
      if (off && s.turn < end) for (const l of out?.lines || []) assert(!l?.atSchool, at + ' ' + strip(l?.text))
      continue
    }
    if (item.kind === 'story' && marked.has(item.id)) {
      shown++
      assert(!e.classMisses(s, e.storyOf(item.id)), `${i}번 집 ${s.turn}달 ${s.week}주에 ${item.id} 이/가 왔다. 달력과 안 맞는 주다`)
    }
    e.autoItem(s, item, policy)
  }
}
console.log(`${homes}집을 키우는 동안 학교 가는 날이나 방학에만 맞는 이야기 ${shown}편이 모두 제 주에 왔다`)
