// node tests/replay.mjs [첫 집 수] [그중 세 집을 연이어 키울 기기 수]
// 이름·동네·처음 건넨 말이 같아도 나중에 서로 다른 이야기를 꺼낼 수 있는가.
// 실제 시작 화면과 계절 보기에서 읽을 수 있는 선택을 수집한다. 나머지 진행은 자동이다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { sameQuestions } from './parent-questions.mjs'

const fresh = Number(process.argv[2] || 32), phones = Number(process.argv[3] || 8)
assert(Number.isInteger(fresh) && fresh >= 24 && Number.isInteger(phones) && phones >= 6 && phones <= fresh)
function inject(path, code) {
  if (path.endsWith('/screen/start.js')) return code.replace('const startKit = { fresh:', 'globalThis.entryTest = {openDay, taleOf, hire, tradesFor, lastBook, newSeed}; const startKit = { fresh:')
  if (!path.endsWith('/screen/season.js')) return code
  // 자동으로 한 해를 넘기면 사람에게만 보이는 고민과 지나친 카드 기록이 빠진다.
  // 화면과 같이 보이는 카드만 기록하고, 아이가 바란 쪽이 있으면 그 보기를 고른다.
  return code.replace('if (openFork()) return', `if (globalThis.replaySeason) {
    const cards = onceCards(), fork = letsFork() ? forks.now(s, cards) : null
    const seen = (fork ? fork.picks.filter((p) => p.only) : cards).map((c) => c.only.key)
    const p = fork && (fork.picks.find((choice) => choice.dir === s.wishDir) || fork.picks[0])
    const dir = p ? p.dir : s.wishDir
    const board = p ? forkBoard(p) : boardOf(dir, '')
    const hid = cards.map((c) => c.only.key).filter((k) => !seen.includes(k))
    const event = { t: s.turn, id: fork?.id, ask: fork?.ask, seen, choices: fork?.picks.map((choice) => choice.name) || [] }
    setSeason(s, { dir, board, hid, role: p?.role || 'near', once: p?.only?.key || '', hobby: p?.only ? 0 : hobbyIn(board) })
    if (fork) forks.take(s, fork, p)
    return event
  }
  if (openFork()) return`)
}
function play({ device, round, through }) {
  const base = 20261226 + device * 9703 + round * 15991
  const before = entryTest.lastBook(), seed = entryTest.newSeed(before, base)
  s = startFamily({ name: '하린', girl: 1, mom: 1, diff: 1, area: 0 }, seed)
  if (before) entryTest.hire(s, entryTest.tradesFor(before)[0].key)
  entryTest.openDay(s)
  s.round = roundOf(s)
  if (s.round !== round + 1) throw Error('새 집 기록 누락 ' + seed)
  const form = entryTest.taleOf(s, true), answer = form[1].picks[1]
  if (!round) firstSpring.sign(s, answer[0])
  else {
    // 두 번째부터는 집 소개에서 첫마디만 읽고 ‘바로 시작하기’를 누르는 경로.
    s.flags.fronted = true
    s.flags.frontVoice = firstSpring.key(s)
    vows.start(s, [])
  }
  const readings = [], visits = [], direct = [], reactions = [], all = [], policy = autoPolicy('balance')
  const kid = { voice: firstSpring.key(s), affinity: s.affinity, temper: s.temper, reply: answer[1] }
  const original = choose
  try {
    globalThis.replaySeason = true
    choose = function (z, item, i, by) {
      if (z !== s) return original(...arguments)
      meetStory(item.id)
      if (z.turn >= 48) return original(...arguments)
      all.push({ id: item.id, t: z.turn, w: z.week })
      if (by) return original(...arguments)
      const v = openStory(z, item)
      // 잠긴 보기는 빼고 실제로 두 가지 이상을 고를 수 있어야 한다.
      const canChoose = v.picks.filter((p) => !p.why).length >= 2
      const record = readings.length < 10 && canChoose
      const names = record && tell(z, '{아이}|{이름}|{친구}|{친구이름}|{단짝}|{반친구}|{상대}|{셋째}|{그애}|{그애이름}|{이웃}|{이웃이름}')
      const out = original(...arguments)
      if (out && canChoose) {
        direct.push(item.id)
        if (item.id === 'r-class' || item.id === 'm-grad' || item.id.startsWith('w-trip-')) {
          reactions.push({ id: item.id, say: v.picks.find((p) => p.i === i)?.say, then: out.then })
        }
      }
      if (out && record) {
        const say = v.picks.find((p) => p.i === i)?.say
        // 받침 있는 이름 뒤의 ‘이’까지 가린다. 이름만 다른 집도 같은 대화로 센다.
        const words = [...new Set(names.split('|').filter(Boolean))].sort((a, b) => b.length - a.length)
          .reduce((text, name) => text.replaceAll(name, '○'), JSON.stringify([v.text, say, out.then]))
        readings.push({ id: item.id, text: v.text, say, then: out.then, words })
      }
      return out
    }
    for (let step = 0; step < 3600 && !s.end; step++) {
      const item = current(s)
      if (!through && s.turn >= 48) break
      if (!item) weekTick(s)
      else if (item.kind === 'season' && s.turn < 116) {
        const visit = seasonView(item)
        visits.push(visit)
        const k = s.queue.indexOf(item)
        if (k >= 0) s.queue.splice(k, 1)
        if (visits.length > 32) throw Error('계절이 반복됨 ' + seed + ' ' + s.turn)
      } else autoItem(s, item, policy)
    }
    if (through && !s.end) throw Error('진행 멈춤 ' + seed + ' ' + s.turn)
    if (s.end && !s.end.archived) {
      s.end.archived = true
      keepRecord(s.end)
    }
    return { seed, kid, readings, all, direct, reactions, seasons: visits, visits: visits.filter((v) => v.t > 24 && v.t < 48) }
  } finally {
    choose = original
    delete globalThis.replaySeason
  }
}
// “단짝과 절교했다”는 다섯 주에 걸쳐도 한 가지다. 다시 나온 약속과 제목만 다른 같은 일도 묶는다.
// 앞에서 긴 이야기를 만난 집도 다른 집과 똑같이 서로 다른 소재 열 가지를 비교한다.
const similar = {
  'a-chongmu': 'a-chonghoe', 'a-tablet-deal': 'a-tablet', 's-recorder': 'a-recorder', 's-holiday': 'h-info-1',
  'h-big-care': 'f-busy', 'h-skip': 'a-skip', 'z-bong-tv': 'a-skip', 'h-lie': 'b-pc', 'c-flu': 'c-lunch',
  'm-tax': 'd-yearend', 'h-umbrella': 'd-umbrella', 'h-big-summer': 'h-fridge', 'h-big-loan': 'u-uncle', 'd-quitall': 'r-cram',
}
function subject(id) {
  if (id.startsWith('w-')) return id.split('-').slice(0, 2).join('-')
  return similar[id] || id.replace(/^ho-back-/, 'ho-').replace(/^(z-eun-hiker)2$/, '$1')
    .replace(/^(h-flu|h-shoes)-.*$/, '$1').replace(/^(z2-.*)-[1-5]$/, '$1')
}
const topics = (home) => [...new Set(home.direct.map(subject))].slice(0, 10)
function checkStory(row) {
  const { seed, all } = row
  assert.equal(topics(row).length, 10, '초6까지 직접 고른 소재가 부족하다 ' + seed)
  for (const [a, b] of [['s-holiday', 'h-info-1'], ['s-recorder', 'a-recorder']]) {
    assert(!all.some((r) => r.id === a) || !all.some((r) => r.id === b), seed + ' ' + a + ' 다음에 ' + b)
  }
  // 배우자가 대신 고른 날도 석 달 동안은 이미 정한 저녁 약속이 있다.
  for (const care of all.filter((r) => r.id === 'm-sitter')) {
    for (const job of all.filter((r) => r.id === 'h-work-1' || r.id === 'f-leader')) {
      const gap = 4 * (job.t - care.t) + job.w - care.w
      const enough = gap >= 0 ? gap >= 12 : care.t - job.t >= (job.id === 'h-work-1' ? 6 : 3)
      assert(enough, seed + ' 저녁 약속 겹침 ' + JSON.stringify([care, job]))
    }
  }
}
const site = await serve(undefined, inject), browser = await launch(), first = [], adjacent = [], errors = []
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 } })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site.url)
  await page.waitForFunction(() => typeof autoPolicy === 'function' && typeof keepRecord === 'function' && typeof entryTest === 'object')
  for (let device = 0; device < fresh; device++) {
    await page.evaluate(() => localStorage.clear())
    let prev
    for (let round = 0; round < (device < phones ? 3 : 1); round++) {
      const row = await page.evaluate(play, { device, round, through: device < phones })
      const { seed, readings, visits } = row
      checkStory(row)
      assert.equal(readings.length, 10, '직접 고를 이야기 부족 ' + seed)
      assert.equal(visits.length, 7, '초등 계절 누락 ' + seed)
      for (const v of visits) {
        const where = [seed, v.t, v.id].join('/')
        assert(v.id && v.ask && v.choices.length >= 2, where)
        assert.equal(new Set(v.choices).size, v.choices.length, '같은 보기 ' + where)
        assert.doesNotMatch([v.ask, ...v.choices].join(' '), /[{}]|undefined|NaN/, where)
      }
      for (const r of readings) {
        assert(r.text && r.say && r.then, seed + '/' + r.id)
        assert.doesNotMatch(r.words, /[{}]|undefined|NaN|\[object Object\]/, seed + '/' + r.id)
      }
      if (prev) {
        assert.notEqual(row.kid.voice, prev.kid.voice)
        const diff = Object.keys(row.kid.temper).filter((k) => row.kid.temper[k] !== prev.kid.temper[k])
        assert(diff.length >= 4, '같은 기기의 다음 아이 ' + seed)
        adjacent.push([prev, row])
      } else first.push(row)
      prev = row
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  site.close()
}

// 이어지는 장면들도 같은 사건 번호로 있으면 모두 겹친 것으로 센다. 문장까지 같은지도 따로 본다.
const pairs = first.flatMap((one, i) => first.slice(i + 1).map((two) => [one, two]))
// 주차, 등장인물, 보상, 대사가 달라도 같은 결정을 시키면 겹친다. 앞 다섯 개는 따로 본다.
assert.equal(sameQuestions(['s-fare', 'h-info-1'], ['z-eun-loop', 'h-gone']), 1)
assert.equal(sameQuestions(['s-fare', 'h-info-1'], ['z-eun-loop', 's-doorcode']), 2)
function byQuestion(label, rows) {
  for (const count of [5, 10]) {
    const take = (v) => topics(v).slice(0, count)
    const hits = rows.map(([one, two]) => sameQuestions(take(one), take(two)))
    const mean = hits.reduce((sum, n) => sum + n, 0) / hits.length
    const most = Math.max(...hits)
    const overlap = hits.filter((n) => n >= count / 2).length
    const examples = rows[hits.indexOf(most)].map((v) => v.seed)
    console.log(label, '첫', count + '가지 부모 고민', rows.length + '쌍', '평균', mean.toFixed(2), '절반 이상', overlap + '쌍', '최대', most, examples)
    // 독립된 첫 집쌍의 절반 이상이 같은 고민을 과반수 겪던 상태로 돌아가지 않게 한다.
    if (rows.length >= 200) assert(overlap < rows.length / 2, label + ' 평소 고르는 일의 절반 이상이 겹친다')
  }
}
byQuestion('처음 키운 두 집', pairs)
byQuestion('이어서 키운 두 집', adjacent)

// 같은 사건에서 같은 답을 눌렀다는 이유로 다음 이야기까지 같아지지는 않는지 본다.
// 절교 이야기처럼 여러 번 이어지는 일은 그 다음 아홉 소재 중 한 번만 센다.
const nextTopics = new Map(first.map((home) => [home, new Set(topics(home).slice(1))]))
const sharedStart = pairs.filter(([one, two]) => {
  const a = one.readings[0], b = two.readings[0]
  return a.id === b.id && a.say === b.say
})
const together = sharedStart.map(([one, two]) => [...nextTopics.get(one)].filter((topic) => nextTopics.get(two).has(topic)).length)
if (together.length) {
  const mean = together.reduce((total, n) => total + n, 0) / together.length
  const alike = together.filter((n) => n >= 4).length
  console.log('첫 사건과 대답이 같은', together.length + '쌍', '다음 아홉 소재 중 평균', mean.toFixed(2), '최대', Math.max(...together), '4개 이상', alike + '쌍')
  if (together.length >= 30) {
    assert(mean < 2.5, '같은 답을 고른 뒤에도 겹치는 소재가 너무 많다')
    assert(alike <= together.length * 0.2, '같은 답을 고른 집들이 첫 열 소재의 절반 이상을 같이 보게 된다')
  }
}

const events = (v) => v.readings.map((r) => r.id)
const words = (v) => v.readings.map((r) => r.words)
const turns = (v) => v.visits.map((r) => r.id)
function compare(name, rows, list, limit, half = 1) {
  const hits = rows.map(([one, two]) => {
    const seen = new Set(list(one))
    const shared = list(two).filter((id) => seen.has(id))
    if (list === words && shared.length >= 5) {
      console.log('같은 대화가 절반 이상', one.seed, two.seed, two.readings.filter((r) => shared.includes(r.words)).map((r) => r.id))
    }
    return shared.length
  })
  const avg = hits.reduce((n, x) => n + x, 0) / hits.length
  console.log(name, rows.length + '쌍', '평균', avg.toFixed(2), '최대', Math.max(...hits), '5개 이상', hits.filter((x) => x >= 5).length + '쌍')
  assert(avg < limit, name + ' 겹침이 너무 잦다')
  assert(hits.filter((x) => x >= 5).length <= rows.length * half, name + ' 절반 이상 같은 집이 너무 많다')
}
const total = (key) => new Set(first.map(key)).size
const dreams = total((v) => v.kid.voice), openings = total((v) => events(v)[0])
console.log('첫 집', fresh + '곳에서', '아이 첫마디', dreams + '가지', '첫 선택 사건', openings + '가지')
assert(dreams >= 6 && total((v) => v.kid.reply) >= 6)
assert(openings >= 8)
compare('다른 기기, 서로 다른 첫 열 소재', pairs, topics, 2.4, 0.08)
compare('같은 기기의 다음 집, 서로 다른 첫 열 소재', adjacent, topics, 1.6, 0.08)
compare('다른 기기, 직접 고른 첫 열 장면', pairs, events, 2.5)
compare('다른 기기, 대사와 대답과 결과가 같은 장면', pairs, words, 1.3, 0.01)
compare('다른 기기, 초등의 일곱 계절', pairs, turns, 3.1)
compare('같은 기기의 다음 집, 첫 열 장면', adjacent, events, 1.4)
compare('같은 기기의 다음 집, 초등의 일곱 계절', adjacent, turns, 2.2)

// 같은 장면에서 같은 답을 골라도 아이의 뒷말이 늘 똑같지는 않은지 본다.
// 친구를 소개하는 대목은 친구 이름만 달라질 수 있어 마지막 열여섯 글자도 따로 센다.
const both = new Map()
for (const [left, right] of adjacent) for (const a of left.reactions) {
  const b = right.reactions.find((r) => r.id === a.id && r.say === a.say)
  if (!b) continue
  const name = a.id + ' · ' + a.say
  const tally = both.get(name) || { pairs: 0, same: 0, last: 0 }
  tally.pairs++
  if (a.then === b.then) tally.same++
  if (a.then.slice(-16) === b.then.slice(-16)) tally.last++
  both.set(name, tally)
  // 이전 집과 첫마디가 다른 아이의 시험은 끝나는 방식도 다르다.
  if (a.id === 'r-class' && a.say === '넷을 다 외워서 맞혀 보인다') {
    assert.notEqual(a.then.slice(-16), b.then.slice(-16), name + ' ' + [left.seed, right.seed])
  }
}
for (const [name, r] of both) {
  console.log(name, r.pairs + '쌍', '결과 일치', r.same + '쌍', '마지막 열여섯 글자 일치', r.last + '쌍')
}
// 세 번째 집은 바로 앞집만 피하고 첫 집과 똑같아지기 쉽다. 앞선 두 집을 합쳐서 비교한다.
for (const [label, limit, what] of [['초등 질문', 48, 'ask'], ['초등 한정 카드', 48, 'seen'], ['고3 가을까지 한정 카드', 116, 'seen']]) {
  let total = 0, again = 0
  const items = (v) => v.seasons.filter((r) => r.t > 24 && r.t < limit).flatMap((r) => r[what]).filter(Boolean)
  for (let i = 0; i < adjacent.length; i += 2) {
    const [one, two] = adjacent[i], last = adjacent[i + 1][1]
    const read = new Set([...items(one), ...items(two)])
    const now = items(last)
    total += now.length
    again += now.filter((x) => read.has(x)).length
  }
  console.log('세 번째 집', label, total + '번', '봤던 것', again + '번', '처음', total - again + '번')
  if (what === 'ask') {
    assert.equal(total, phones * 7)
    if (phones >= 20) assert(again < total / 2, '세 번째 판에서 초등 질문의 절반 이상이 앞선 두 판과 같다')
  }
}

