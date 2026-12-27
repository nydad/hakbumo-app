// node tests/endings.mjs          보통 플레이 18판 (pacing.mjs와 같은 집)
// node tests/endings.mjs --long   여섯 방식 126판 + 한 가지를 꾸준히 고르는 집 80판 + 쉬엄쉬엄 키우는 자동 부모 8판 + 못 본 결말에 따라 아이 부탁과 공부 위주로 더 진행
// node tests/endings.mjs --pairs  같은 아이로 두 대답, 다섯 취미를 따로 끝까지 키워 본다
// node tests/endings.mjs --family 구버전에서 시작한 가족을 졸업까지 진행해 저장 호환성을 확인한다
// 결말을 주입하지 않는다. 첫날부터 졸업까지 보낸 뒤 그 집이 실제로 보았던 보기와 대조한다.
import assert from 'node:assert/strict'
import { engine as e, familyOf, leaveSchool, policyOf } from './engine.mjs'
import { legacy } from './legacy-homes.mjs'
import { flaws } from './kit.mjs'

const long = process.argv.includes('--long')
const ways = ['골고루', '읽는 공부', '아이 말대로', '공부', '다 시키기', '방치']
const focus = {
  운동: ['함께'],
  경청: ['묻기', '함께', '기다리기'],
  절약: ['아끼기', '함께'],
  맡김: ['맡기기'],
}
function plan(s, goal, ordinary, hobby = 3) {
  const c = ordinary(s)
  if (goal === '운동') {
    const board = [...e.planBoard(s, c.dir)]
    board[Math.max(0, board.findIndex((k) => k.startsWith('hobby:')))] = 'hobby:' + hobby
    return { ...c, board }
  }
  if (goal === '맡김') return c
  if (goal === '경청') return { dir: s.wishDir === 'study' ? 'balance' : s.wishDir, role: s.turn % 12 === 9 ? 'us' : 'near' }
  return { dir: s.turn < 51 ? 'balance' : 'save', role: s.turn >= 51 && s.현금 < 300 ? 'work' : c.role }
}
// 대사가 아닌 회상도 그 달의 시간표, 요일, 아이가 부탁한 일과 실제 선택에 맞아야 한다.
const hobbies = { extraChair: 1, workbench: 2, coach: 3, bookmark: 4, screening: 5 }
function inPlan(s, r) {
  const h = s.history.find((h) => h.turn === r.t && !h.auto)
  if (!h) return false
  const day = e.weekdays.indexOf(r.say[0]), chosen = h.board?.[day], agreed = h.agreed && h.asked === h.chosen
  switch (r.title) {
    case '저녁 시간표':
      if (r.say.includes('푹 쉬도록')) return chosen === 'rest'
      if (r.say.includes('가족과 함께')) return chosen === 'family'
      if (r.say.includes('수업이 있었다')) return h.dir === 'study' && r.say.startsWith(['일주일에 나흘', '일주일에 닷새', '일주일에 엿새', '매일'][e.lessonCount(h.board) - 4])
      return chosen === 'hobby:' + hobbies[s.end.tie]
    case '좋아하는 걸 더 하고 싶다던 날': return agreed && h.asked === 'like' && chosen === 'hobby:' + hobbies[s.end.tie]
    case '아이의 부탁을 들어준 날': return agreed && r.say.includes(e.childDirs[h.asked].name)
    case '조금 쉬고 싶다던 날': return h.asked === 'easy' && h.chosen === 'study'
    case '내가 맡은 일': return h.role === 'work'
    case '새 시간표를 짜던 날': return h.dir === (r.say.includes('교육비') ? 'save' : 'study')
    default: return false
  }
}
const seen = new Map(), byWay = new Map()
let games = 0, scenes = 0, exact = 0, echoes = 0, answers = 0
function play(n, way, { answer, hobby, child } = {}) {
  const { options, seed } = familyOf(n)
  if (way === '절약') options.diff = 2
  const wanted = hobby ? focus.운동 : focus[way],
    s = child ?? e.startFamily(options, seed + (focus[way] ? 234 : 1337)),
    policy = ['쉬엄쉬엄', '맡김'].includes(way) ? { ...e.autoPolicy('easy'), item: undefined, pass: false } : policyOf(wanted ? '골고루' : way),
    { pick, season } = policy,
    log = []
  if (wanted) policy.season = (s) => plan(s, hobby ? '운동' : way, season, hobby)
  policy.pick = (s, v) => {
    const preferred = wanted?.map((mark) => v.picks.find((p) => p.mark === mark && !p.why)).find(Boolean)
    const i = answer != null && v.id.startsWith('ho-back-') ? answer : preferred?.i ?? pick(s, v)
    const chosen = v.picks.find((p) => p.i === i)
    assert(chosen && !chosen.why, v.id)
    log.push({ id: v.id, t: s.turn, title: v.title, say: chosen.say })
    return chosen.i
  }
  for (let guard = 0; guard < 1800; guard++) {
    const item = e.current(s)
    if (item?.kind === 'end') break
    if (item) e.autoItem(s, item, policy)
    else e.weekTick(s)
  }
  const where = way + ' ' + s.seed
  assert.equal(e.current(s)?.kind, 'end', where)
  const actual = (r) => log.some((v) => v.t === r.t && v.title === r.title && v.say === r.say && (!r.id || v.id === r.id))
  for (const r of [...(s.familyDays || []), ...(s.familyScenes || [])]) assert(actual(r), where + ' ' + r.id)
  const saved = e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(s))))
  assert(leaveSchool(s, n) && leaveSchool(saved, n), where)
  const { tie, choices, choiceNote, ten } = s.end
  for (const key of ['tie', 'choices', 'choiceNote', 'scene', 'before', 'ten']) assert.deepEqual(s.end[key], saved.end[key], where + ' ' + key)
  assert(choices.length >= 1 && choices.length <= 3, where)
  for (const [i, r] of choices.entries()) {
    assert(!i || r.t > choices[i - 1].t, where)
    if (actual(r)) exact++
    else assert(inPlan(s, r), where + ' ' + r.say)
    scenes++
  }
  if (hobbies[tie]) {
    const months = s.history.filter((h) => !h.auto && h.board.includes('hobby:' + hobbies[tie])).length
    assert(choiceNote.endsWith(' · ' + months + '개월'), where + ' ' + choiceNote)
    const reply = e.afterYears.keepsake(s, tie)
    if (reply) {
      const day = log.find((v) => e.afterYears.subject.get(v.id) === tie && Object.hasOwn(e.afterYears.replies, v.id))
      assert(day && choices.some((v) => v.t === day.t && v.say === day.say), where + ' ' + tie)
      assert.equal(ten.kid, e.tell(s, reply), where)
      assert.equal(e.afterYears.replyDay(saved.end)?.say, day.say, where + ' 앨범')
      answers++
    }
  }
  if (tie === 'dayoff' || tie === 'wednesday') {
    const first = log.find((r) => ['h-collapse', 'h-burnout'].includes(r.id))
    assert(first && choices.some((r) => r.t === first.t && r.say === first.say), where + ' 처음 지친 날')
    const months = s.history.filter((h) => !h.auto && h.turn > first.t && (tie === 'wednesday'
      ? h.dir === 'study'
      : h.dir !== 'study' && h.board.some((k) => k === 'rest' || k === 'family') && e.lessonCount(h.board) <= 3))
    assert(choiceNote.endsWith(' · ' + months.length + '개월'), where + ' ' + choiceNote)
  }
  if (ten.echo) {
    assert(actual(ten.echo), where + ' ' + ten.echo.say)
    assert(!choices.some((r) => r.t === ten.echo.t && r.title === ten.echo.title), where)
    echoes++
  }
  const lines = [s.end.scene, s.end.why, s.end.call[1], s.end.credits.cookie, ...s.end.letter.lines, ten.kid, ten.echo?.text, choiceNote, ...choices.flatMap((r) => [r.title, r.say])]
  for (const line of lines.filter(Boolean)) assert.deepEqual(flaws(line), [], where + ' ' + line)
  seen.set(tie, (seen.get(tie) || 0) + 1)
  if (!byWay.has(way)) byWay.set(way, new Map())
  const row = byWay.get(way)
  row.set(tie, (row.get(tie) || 0) + 1)
  games++
  return s.end
}
const summary = () => console.log(games + '판 · 가족 결말 ' + seen.size + '종 · 선택 ' + scenes + '개(대사와 행동 ' + exact + '개) · 십 년 뒤 회상 ' + echoes + '판 · 취미에 얽힌 대답 ' + answers + '판')
if (process.argv.includes('--pairs')) pairedGames()
else if (process.argv.includes('--family')) families()
else ordinaryGames()

// 앞 아이의 결말을 물려받아도 이번 아이의 '그때 우리 집의 선택'에는 이번에 실제로 고른 말만 있어야 한다.
function families() {
  const read = globalThis.read, parents = new Set()
  const album = (r) => e.moments.mendEnd(JSON.parse(JSON.stringify(r)))
  globalThis.archiveKey = 'hakbumo-album'
  try {
    for (let i = 0; i < 12; i++) {
      const shelf = []
      globalThis.read = (key, fallback) => key === globalThis.archiveKey ? structuredClone(shelf) : fallback
      const first = album(play(i, ways[i % ways.length]))
      assert.equal(legacy.kindOf(first), 'second')
      shelf.push(first)
      const sibling = legacy.family(first, { name: i % 2 ? '하람' : '가온', girl: i % 2 })
      assert.equal(sibling.elder.tie, first.tie)
      assert.equal(sibling.elder.name, first.origin.name)
      const second = album(play(i, '골고루', { child: sibling, hobby: 1 + i % 5 }))
      assert.equal(legacy.kindOf(second), 'next')
      assert.equal(second.before, '')
      shelf.unshift(second)
      const grandchild = legacy.family(second, { name: '하늘', girl: (i >> 1) % 2 })
      assert.equal(grandchild.elder.sib.name, first.origin.name)
      assert.equal(grandchild.elder.name, second.origin.name)
      assert.equal(grandchild.elder.tie, second.tie)
      assert.equal(grandchild.family.mom, second.origin.family.girl)
      const last = album(play(i, ways[(i + 1) % ways.length], { child: grandchild }))
      assert.equal(legacy.kindOf(last), '')
      const text = e.homeLater.grownUp[second.tie]
      const other = e.tell(grandchild, '{내부모}') === '엄마' ? '아빠' : '엄마'
      assert.equal(last.before, e.tell(grandchild, text, { 내다른부모: other }))
      assert(last.before && !flaws(last.before).length, last.before)
      parents.add(second.tie)
    }
  } finally {
    globalThis.read = read
    delete globalThis.archiveKey
  }
  summary()
  console.log('12가족에서 첫째부터 손주까지 진행 · 부모가 된 둘째의 서로 다른 회상 ' + parents.size + '종')
}

function pairedGames() {
  let same = 0, different = 0, sameJob = 0, sameCollege = 0, changedAtCollege = 0, sameCareerAtCollege = 0
  for (let n = 0; n < 16; n++) {
    const [a, b] = [0, 1].map((answer) => play(n, '골고루', { answer }).ten.echo)
    assert(a && b && a.title === b.title && a.t === b.t && a.say !== b.say && a.text !== b.text, '봄의 대답 ' + n)
    const group = Object.values(hobbies).map((hobby) => play(n, '골고루', { hobby }))
    for (const [i, one] of group.entries()) for (const two of group.slice(i + 1)) {
      if (one.tie !== two.tie) assert.notEqual(one.ten.kid, two.ten.kid)
      if (one.title !== two.title) continue
      same++
      const enrolled = one.made && two.made
      if (enrolled) sameCollege++
      if (one.tie !== two.tie) {
        different++
        if (enrolled) changedAtCollege++
        if (one.headline === two.headline) sameJob++
        if (enrolled && one.headline === two.headline) sameCareerAtCollege++
      }
    }
  }
  summary()
  console.log('첫봄의 두 대답 16쌍 · 취미를 달리한 160쌍 중 입시 결과가 같은 ' + same + '쌍, 그중 가족 결말이 다른 ' + different + '쌍, 일까지 같은 ' + sameJob + '쌍')
  console.log('같은 대학과 전공에 등록한 ' + sameCollege + '쌍 중 가족 결말이 다른 ' + changedAtCollege + '쌍, 그중 직업 장면 제목도 같은 ' + sameCareerAtCollege + '쌍')
  assert(different > 0 && changedAtCollege > 0 && sameJob > 0, '진학과 일자리가 같아도 가족 결말은 달라져야 한다')
}

function ordinaryGames() {
  for (let n = 0; n < 18; n++) play(n, ways[Math.floor(n / 6)])
  summary()
  if (long) {
    for (let n = 18; n < 126; n++) play(n, ways[(n - 18) % ways.length])
    summary()
    for (let i = 0; i < 24; i++) for (const goal of Object.keys(focus)) if (goal !== '맡김' || i < 8) play(i + 6, goal)
    // 부부 사이까지 챙기면서 아이를 놓아두는 집. 둘이 남은 식탁은 이런 집에만 온다.
    for (let n = 0; n < 8; n++) play(n, '쉬엄쉬엄')
    // 따로 산 뒤에도 아이가 두 사람에게 동시에 연락하려면 오랫동안 아이 부탁을 들어줘야 한다.
    // 공부만 고르면 이 길은 막힌다. 못 만났으면 앞 표본에 이어서 다른 아이들의 부탁을 따라간다.
    for (let n = 126; n < 200 && !seen.has('groupchat'); n++) play(n, '아이 말대로')
    // 백 집에 한 집꼴로 보는 결말이 있다. 앞의 표본에서 못 본 것이 있으면 그 결말이 자주 나오는 방식으로 더 키워 본다.
    // 1,800판에서 separate 는 11판, trophy 는 13판이었고 거의 이 두 방식에서 나왔다.
    for (let n = 200; n < 320 && seen.size < Object.keys(e.endings).length; n++) play(n, n % 2 ? '읽는 공부' : '다 시키기')
    // 둘만 아는 얘기(myside)는 아이 말을 잘 들어 주는 집에서 240판에 10판이 나왔고, 공부를 앞세우는 집에서는 240판에 1판이었다.
    for (let n = 200; n < 320 && !seen.has('myside'); n++) play(n, '경청')
    summary()
  }
  for (const [way, counts] of byWay) console.log(way, [...counts].map(([tie, n]) => e.endings[tie][0] + ' ' + n).join(' · '))
  const missing = Object.keys(e.endings).filter((k) => !seen.has(k))
  if (missing.length) console.log('이번에 만나지 못한 결말', missing.map((k) => e.endings[k][0]).join(' · '))
  if (long) {
    assert.equal(echoes, games, '십 년 뒤 장면에서 첫봄의 선택이 빠졌다')
    assert(answers > 0, '취미를 함께한 날의 대답이 한 번도 돌아오지 않았다')
    // 한 결말이 거의 다 가져가면 어떻게 키워도 똑같이 끝나는 게임이 된다.
    const most = Math.max(...[...seen.values()].map(Number))
    assert(most <= games * 0.4, '한 결말이 ' + most + '판')
    assert.deepEqual(missing, [], '첫날부터 진행한 ' + games + '판에서 못 본 결말이 있다. 조건과 표본을 확인한다')
  }
}
