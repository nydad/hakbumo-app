// node tests/first-days.mjs
// 같은 아이에게 다르게 답한 집, 같은 답을 한 다른 집. 부모가 실제로 고른 말과 아이가 나중에 꺼내는 말을 함께 본다.
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'

const opts = { mom: 1, girl: 1, diff: 1, name: '하린', area: 0 }
const children = new Map()
for (let k = 0; k < 256; k++) {
  const seed = 20261226 + 9703 * k
  children.set(e.firstSpring.key(e.makeFamily(opts, seed)), seed)
}
assert.equal(children.size, 8)
// 계절 화면이 실제로 고르는 회상을 쓴다. 앞서 고른 것을 잊기 쉬운 저장과 복원, 일지 밀림도 거친다.
function remembered(s, turn, id) {
  const copy = e.mendSave(JSON.parse(JSON.stringify(s)))
  Object.assign(copy, { turn, week: 0, since: { turn: turn - 3 }, role: 'near', 신뢰: 70, log: [], album: [] })
  e.backThen.open(copy)
  const row = e.backThen.row(copy)
  assert.equal(row?.id, id, JSON.stringify(row))
  assert.doesNotMatch(row.text, /[{}]|undefined|NaN|이\/가|은\/는/)
  return row.text
}
const winterWords = {
  coach: [/축구화/, /발 앞으로/, /다친 사람/],
  shop: [/응급실/, /연필 영수증/, /늦잠/],
  radio: [/사연/, /문틈/, /신청곡/],
  diner: [/덜 맵게/, /젓가락/, /대파/],
  record: [/붕대/, /열아홉/, /양말/],
  beetle: [/곤충 병원/, /대벌레/, /학교 앞/],
  comic: [/말풍선/, /눈을 꼭/, /준비물/],
  rich: [/밴드/, /백 원짜리/, /수학/],
}
const replies = new Set(), echoes = new Set(), winters = new Set()
for (const [key, seed] of children) {
  for (const [name, mom, girl] of [['하린', 1, 1], ['시우', 0, 0], ['준', 1, 0], ['수아', 0, 1]]) {
    const start = e.startFamily({ ...opts, name, mom, girl }, seed)
    const { hello, dream, picks } = e.firstSpring.form(start)
    assert.equal(e.firstSpring.key(start), key)
    assert(hello && dream && picks.length === 3)
    for (const [word, text] of picks) {
      // 처음엔 고르지 않은 집, 옛날 저장에는 답을 지어내지 않는다.
      const s = structuredClone(start)
      e.firstSpring.sign(s, word)
      assert.equal(s.flags.hope, word)
      assert.equal(s.flags.survey, key)
      assert.equal(e.firstSpring.echo(s), null)
      const log = s.album.at(-1).body
      assert(log.includes(dream) && log.includes(word))
      const line = e.tell(s, text).replace('\n', ' ')
      assert(log.includes(line))
      const old = structuredClone(s)
      delete old.flags.survey
      old.week = 2
      assert.equal(e.firstSpring.echo(old), null)
      assert.equal(e.firstSpring.winter(old), null)
      assert.equal(e.firstSpring.winter(s), null)
      // 저장했다 다시 열어도 같은 시간에 딱 한 번, 내가 고른 대사만 돌아온다.
      const at = JSON.parse(JSON.stringify(s))
      at.week = 2
      const result = e.firstSpring.echo(at)
      assert(result.ago && result.pick.includes(word))
      assert(!/[{}]|undefined|NaN|이\/가|은\/는/.test(log + result.text), log)
      assert.equal(e.firstSpring.echo(at), null)
      const winter = remembered(at, 33, 'able0')
      assert.match(winter, winterWords[key][picks.findIndex(([w]) => w === word)])
      if (name === '하린') {
        winters.add(winter)
        replies.add(line)
        echoes.add(result.text)
        const policy = e.autoPolicy('balance')
        const got = []
        for (let k = 0; k < 60 && s.turn < e.START + 2; k++) {
          const item = e.current(s)
          if (item) e.autoItem(s, item, policy)
          else for (const v of e.weekTick(s)?.lines || []) if (v.back === result.back) got.push(v)
        }
        assert.deepEqual(got.map((x) => x.text), [result.text], key + ' ' + word)
      }
    }
  }
}
assert.equal(replies.size, 24)
assert.equal(echoes.size, 24)
assert.equal(winters.size, 24)
console.log('첫날 여덟 아이 × 부모 대답 셋 × 네 가족, 실제 첫 두 달과 저장 후 겨울의 회상 대조 통과')

// 두 번째 집은 장래 희망 조사서를 건너뛴다. 화면에서 직접 들은 현관의 첫마디만 따른다.
{
  const cue = {
    coach: '삼 대 영',
    shop: '연필',
    radio: '실내화 주머니',
    diner: '딸기',
    record: '초시계',
    beetle: '나뭇가지',
    comic: '귤',
    rich: '신발 두 짝',
  }
  const heard = new Set()
  for (const [key, seed] of children) {
    for (const [name, mom, girl] of [['하린', 1, 1], ['시우', 0, 0]]) {
      const s = e.firstSpring.openDay(e.startFamily({ ...opts, name, mom, girl }, seed))
      s.round = 2
      assert.equal(e.firstSpring.winter(s), null)
      s.flags.fronted = true // 첫마디 기록이 없던 저장
      assert.equal(e.firstSpring.winter(s), null)
      s.flags.frontVoice = e.firstSpring.key(s)
      assert.equal(e.firstSpring.echo(s), null)
      const t = remembered(s, 33, 'able0')
      assert(t.includes(cue[key]), [name, key, t].join(' '))
      assert.doesNotMatch(t, /달걀찜|조사서|장래 희망/)
      if (mom) heard.add(t)
      s.flags.frontVoice = 'unknown'
      assert.equal(e.firstSpring.winter(s), null)
    }
  }
  assert.equal(heard.size, 8)
  console.log('새 집 현관에서 처음 들은 말과 여덟 가지 회상, 옛 저장과 건너뛴 집 대조 통과')
}

// 그 전 집과 닮은 아이로 돌아가는지도 본다. 같은 아이를 다시 키울 때는 집을 새로 뽑지 않는다.
const last = []
for (let n = 0; n < 90; n++) {
  const seed = e.heir.apart(last[0], 20261226 + n * 15991, last)
  const z = e.makeFamily(opts, seed)
  for (const prior of last) {
    assert.notEqual(z.affinity, prior.affinity)
    assert.notEqual(e.firstSpring.key(z), e.firstSpring.key(prior))
    assert(Object.keys(z.temper).filter((k) => z.temper[k] !== prior.temper[k]).length >= 4)
  }
  last.unshift({ origin: { family: z.family, seed, area: z.area }, temper: z.temper, affinity: z.affinity })
  last.length = Math.min(2, last.length)
}
console.log('새 집 90번, 앞 두 아이와 첫날 모습·성향·좋아하는 과목 대조 통과')

// 첫 사건부터 졸업식, 수첩의 물건과 중학교의 회상까지. 화면에서 순서를 섞어도 보기에 붙은 번호로 대답한다.
const openers = new Map()
for (let n = 0; n < 144; n++) {
  const s = e.firstSpring.openDay(e.startFamily(opts, 20261226 + 9703 * n))
  const first = e.current(s)
  assert.equal(first?.kind, 'story')
  assert.equal(first.week, 0)
  assert(first.id === s.flags.beganWith && !e.passOf(s, first), first.id)
  assert.equal(s.queue.filter((q) => q.id === first.id).length, 1)
  assert(!s.queue.some((q) => q.id === 'a-chart' || q.id === 'a-dream'))
  if (!openers.has(first.id)) openers.set(first.id, s)
}
assert.equal(openers.size, 12)
const tracks = new Set(), cards = new Set()
for (const [id, original] of openers) {
  const repeated = new Set()
  for (let n = 0; n < 12; n++) {
    const day = e.startFamily(opts, original.seed)
    day.flags.met = [...repeated]
    e.firstSpring.openDay(day)
    assert(!repeated.has(day.flags.beganWith), id)
    repeated.add(day.flags.beganWith)
  }
  const scene = e.storyOf(id)
  const total = new Set()
  for (const [i, choice] of scene.pick.entries()) {
    for (let k = 0; k < 40; k++) {
      // 같은 보기에서 성향 때문에 달라지는 대답, 승부수가 통하는 경우와 안 통하는 경우를 모두 찾는다.
      const s = structuredClone(original)
      if (k) {
        const other = e.makeFamily(opts, original.seed + k * 3709)
        s.seed = other.seed
        s.temper = other.temper
      }
      const item = e.current(s)
      const p = e.picksOf(s, scene)[i]
      const beforeCash = s.현금
      const outcome = e.choose(s, item, i)
      assert(outcome, id + ' ' + i)
      if (id === 's-gacha') assert.equal(s.현금, beforeCash, outcome.then)
      const key = s.flags.firstDayAnswer
      assert(key != null, [id, i, outcome.say, outcome.then].join(' '))
      const track = id + '/' + key
      if (total.has(key)) continue
      total.add(key)
      tracks.add(track)
      const back = e.mendSave(JSON.parse(JSON.stringify(s)))
      const memory = e.firstSpring.prize(back)
      assert(memory && !cards.has(memory.line), track)
      if (outcome.dare) assert.equal(key, outcome.dare.won ? 'win' : 'lose')
      else if (outcome.slipped) assert.equal(key, i + ':slip')
      else if (p.miss && e.likes(s, p.mark) < 0) assert.equal(key, i + ':miss')
      else assert.equal(key, String(i))
      if (id === 's-order') {
        const labels = { 0: /무슨 맛인지/, '0:miss': /여보세요/, 1: /흉내/, '1:miss': /방문을 닫고/, 2: /대신 시켜/, win: /치킨무/, lose: /라면/ }
        const order = remembered(back, 66, 'able2')
        assert.match(order, labels[key], track)
        const later = structuredClone(back)
        later.seen[id]++
        assert.match(remembered(later, 66, 'able2'), /여보세요.*적던/)
        delete later.seen[id]
        assert.match(remembered(later, 66, 'able2'), /쿠폰을 열 장/)
      }
      cards.add(memory.line)
      for (let j = 0; j < 3; j++) {
        const z = structuredClone(back)
        z.turn = e.turnOf('초6-2')
        z.week = 1
        const grad = { kind: 'story', id: 'a-graduation', week: 1 }
        z.queue = [grad]
        const shown = e.openStory(z, grad)
        const sentence = e.tell(z, memory.line)
        assert(shown.text.includes(sentence) && shown.text.includes(memory.name), track)
        const result = e.choose(z, grad, j)
        assert(result && !/우산상|우산을 안/.test(result.then), track)
        const saved = e.mendSave(JSON.parse(JSON.stringify(z)))
        const thing = e.homeThings.rows(saved).find((t) => t.id === 'umbrellaprize')
        assert(thing && thing.say.includes(sentence) && thing.name === memory.name, [track, j, result.slipped])
        const later = e.homeThings.byId(thing.id, saved).later.t
        assert(later.includes(thing.name) && !/우산상/.test(later))
        assert(!/[{}]|undefined|NaN/.test(thing.say))
        // 상장만 바뀌고 한 달 뒤 액자 대신 새 우산이 나타나거나, 다른 선택의 일기가 붙어서는 안 된다.
        const page = e.recall.days({ origin: { name: saved.name, family: saved.family }, diaryDates: e.recall.datesOf(saved), diaryWays: e.recall.dayWays(saved) })
          .find((x) => x.key === 'day/a-graduation')
        assert(page)
        const afternoon = id === 's-order' ? ['phone', /사장님/, /사랑합니다/] :
          id === 's-spelling' ? ['note', /하트/, /하트/] : ['rabbit', /토끼/, /토끼/]
        if (j === 2) assert.equal(saved.flags.gradWalk, afternoon[0], track)
        if (!result.slipped) assert.match(page.text, [/액자/, /고기/, afternoon[1]][j], [track, j])
        const after = saved.after?.find((x) => x.id === grad.id)
        assert(after, track)
        saved.turn = Math.floor(after.at / 4)
        saved.week = after.at % 4
        const line = e.afterLine(saved, (x) => x.id === grad.id)
        assert(line && !/우산|[{}]/.test(line.text), [track, j, line?.text])
        if (!j) assert(line.text.includes(memory.name) && line.text.includes('액자'), track)
        if (j === 2) assert.match(line.text, afternoon[2])
        if (result.slipped) assert.match(line.text, /절반/)
      }
      if (!choice.risk && !choice.miss && !p.dare) break
    }
  }
}
assert.equal(tracks.size, 45, [...tracks].join(', '))
assert.equal(cards.size, tracks.size)
const oldHome = e.startFamily(opts, 77)
assert.equal(e.firstSpring.prize(oldHome), null)
assert(e.firstSpring.graduation(oldHome).includes('우산상'))
console.log('첫 사건 12편, 결과 ' + tracks.size + '개, 졸업식 선택 3개씩과 상장·수첩·일기·한 달 뒤의 말 대조 통과')

// 같은 계절에 버튼을 다시 눌러도 그대로, 집이 바뀌거나 시간이 지나면 다른 말.
// 좋아하는 것과 부모가 데리러 갈 수 있는 날은 따로 확인한다.
{
  const dayOne = new Set()
  for (const [voice, seed] of children) {
    const s = e.startFamily(opts, seed)
    e.firstSpring.sign(s, '하고 싶은 거')
    const initial = e.schoolCards(s, 'like', true)
    dayOne.add(initial)
    assert.equal(e.schoolCards({ ...s, flags: { fronted: true } }, 'like'), initial, voice)
    for (const key of [...Object.keys(e.childDirs), ...Object.keys(e.meRoles)]) {
      for (const wanted of key in e.childDirs ? [true, false] : [false]) {
        const lines = new Set()
        for (let n = 0; n < 8; n++) {
          const z = { ...s, turn: e.START + 3 * n }
          const line = e.schoolCards(z, key, wanted)
          assert(line && line.length <= 16 && !/[{}]/.test(line), line)
          assert.equal(e.schoolCards(structuredClone(z), key, wanted), line)
          if (key === 'near') {
            assert.doesNotMatch(line, /데리러|기다릴|수업 끝/)
            assert.notEqual(line, e.schoolCards(z, key, false, true))
          }
          assert(!lines.has(line), [voice, key, line].join(' '))
          lines.add(line)
        }
      }
    }
  }
  assert.equal(dayOne.size, 8)
  console.log('초등 8계절의 방향·부모 역할과 원하는 선택, 여덟 아이와 새 집 첫마디 대조 통과')
}

// 8명에게 같은 역할을 고른 집에서도 교실에 붙은 별명이 하나로 굳지 않는다.
for (const role of ['near', 'info', 'work', 'us']) {
  const labels = new Set()
  for (const seed of children.values()) {
    const s = e.makeFamily(opts, seed)
    s.turn = 25
    s.role = role
    const intro = e.tell(s, e.storyOf('a-open').text)
    labels.add(intro.match(/별명은 (.+?)\./)[1])
  }
  assert.equal(labels.size, 4, role)
}
console.log('부모 역할 하나씩 고정하고 여덟 아이의 공개수업 별명 비교 통과')

// 아이가 첫봄에 해 보겠다고 한 일은 직접 고른 취미로 열두 저녁을 보냈을 때 한 번만 이어진다.
{
  const asks = new Set()
  const door = e.storyOf('s-doorcode').pick[1]
  const fish = e.afterBook['only-fork-read5'][1].forms.find((r) => /종이 물고기/.test(r.t))
  assert.doesNotMatch(door.miss.then, /물음표/)
  assert.doesNotMatch(fish.t, /봄에 찍은/, '첫 작품이 여름이나 가을에 완성될 수도 있다')
  function checkMemory(s, memory) {
    assert.equal(door.then(s).includes('물음표'), memory === 'calendar')
    assert.equal(fish.if(s), memory === 'fish')
  }
  for (let seed = 1; seed < 96; seed++) {
    const s = e.startFamily({ ...opts, mom: seed % 2 }, seed)
    const hobby = s.wish, idea = gifts.idea(s, hobby)
    if (!idea || asks.has(idea.ask)) continue
    asks.add(idea.ask)
    const item = s.queue.find((q) => q.kind === 'season')
    const choice = { dir: s.wishDir, role: 'near', board: e.planBoard(s, s.wishDir), hobby, idea: idea.ask }
    assert(choice.board.includes('hobby:' + hobby), seed)
    assert.equal(gifts.idea(s, hobby % 5 + 1), null)
    assert.equal(s.flags.springIdea, undefined)
    e.holdSeason(s, item, choice)
    const out = e.setSeason(s, choice)
    assert.equal(s.flags.springIdea, idea.ask)
    assert.equal(out.child, '“' + idea.reply + '”')
    const z = e.mendSave(JSON.parse(JSON.stringify(s)))
    assert(e.undoSeason(s, item))
    assert.equal(s.flags.springIdea, undefined)
    const other = { ...choice, hobby: hobby % 5 + 1 }
    other.board = other.board.map((key) => key === 'hobby:' + hobby ? 'hobby:' + other.hobby : key)
    e.setSeason(s, other)
    assert.equal(s.flags.springIdea, undefined)
    z.turn += 3
    const night = { turn: e.START, board: ['hobby:' + hobby] }
    z.history = [night, night]
    assert.equal(gifts.line(z), null, '아직 여덟 번 ' + seed)
    checkMemory(z)
    z.history.push(night)
    z.hush = 2
    assert.equal(gifts.line(z), null)
    z.hush = 0
    z.omen = { id: hobby === 3 ? 'cast' : 'party' }
    assert.equal(gifts.line(z), null)
    z.omen = null
    if (hobby === 3) {
      z.wake = { id: 'cast', how: 'good', used: 0, from: e.weekNo(z) - 2 }
      assert.equal(gifts.line(z), null, '회복 중인데 벌써 철봉이나 줄넘기를 잘한다')
      z.wake = null
    }
    const line = gifts.line(z)
    assert(line.back.includes(idea.ask))
    assert.equal(line.text, e.tell(z, idea.t))
    assert.equal(gifts.line(z), null)
    const saved = e.mendSave(JSON.parse(JSON.stringify(z)))
    saved.log = []
    saved.album = []
    checkMemory(saved, /달력/.test(line.text) ? 'calendar' : /물고기/.test(line.text) ? 'fish' : undefined)
    checkMemory({ ...saved, giftSeen: { ...saved.giftSeen, said: [] } })
    checkMemory({ ...saved, flags: {} })
    checkMemory({ ...s, giftSeen: saved.giftSeen })
  }
  assert.equal(asks.size, 10)
  console.log('첫봄 취미 열 가지 제안과 대답, 취소·저장·다른 취미·열두 번째 저녁과 달력 및 영화 회상 대조 통과')
}

// 운 좋은 주말도 원래의 주말 한 줄이다. 새 창을 열거나 같은 보상을 두 번 주지 않는다.
{
  const family = (seed) => e.makeFamily(opts, seed)
  const days = e.feedLines.filter((r) => r.lucky)
  assert.equal(days.length, 14)
  for (const r of days) {
    const s = family(38)
    s.turn = r.st.includes(0) ? 26 : 50 // 초5 또는 중1 5월
    Object.assign(s, { 열정: 50, 신뢰: 50, 스트레스: 30, 표현: 30 })
    const only = (x) => x === r
    assert.equal(e.feedLine(s, 'weekend', { only }), null, '보통 주말에도 나옴 ' + r.t)
    const offer = { lucky: true, only }
    const [[stat, delta]] = e.readEffects(r.fx), was = s[stat]
    const line = e.feedLine(s, 'weekend', offer)
    assert(line, r.t)
    assert.doesNotMatch(line.text, /[{}]|undefined|NaN|이\/가|은\/는/)
    assert.deepEqual(line.moved, [[stat, delta]], r.t)
    assert.equal(s[stat], was + delta, r.t)
    assert.equal(e.feedLine(s, 'weekend', offer), null)
    if (r.months) {
      const winter = family(38)
      winter.turn = 34
      assert.equal(e.feedLine(winter, 'weekend', offer), null)
    }
  }
  let seen = 0
  for (let seed = 1; seed <= 96; seed++) {
    const s = family(seed)
    if (!e.luckyWeekend(s)) continue
    const when = e.weekNo(s), replay = e.mendSave(JSON.parse(JSON.stringify(s)))
    assert(e.luckyWeekend({ ...s, 현금: 0, 행운: 0 }))
    for (const filter of [
      { hush: 1 }, { omen: { id: 'cast' } }, { affair: { id: 'party' } },
      { wake: { id: 'cast', from: when - 11 } }, { holiday: { kind: 3, turn: s.turn } },
      { flags: { ...s.flags, luckyAt: when - 35 } },
    ]) assert(!e.luckyWeekend({ ...s, ...filter }), JSON.stringify(filter))
    for (const before of [{ face: 'uneasy' }, { slide: true }, { affair: true }])
      assert(!e.luckyWeekend(s, before))
    const len = s.queue.length, line = e.lifeLine(s)
    assert(line?.lucky, seed)
    assert.deepEqual(e.lifeLine(replay), line, seed)
    assert.equal(s.flags.luckyAt, when)
    assert.equal(s.queue.length, len)
    assert.equal(e.lifeLine(s), null)
    seen++
  }
  assert(seen > 0 && seen < 96, seen)
  console.log('주말 행운 14가지의 효과·계절·저장 복원·중복과 큰일 직후의 예외 대조 통과')
}
