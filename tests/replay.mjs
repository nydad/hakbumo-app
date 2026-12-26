// node tests/replay.mjs [첫 집 수] [그중 세 집을 연이어 키울 기기 수]
// 이름·동네·처음 건넨 말이 같아도 나중에 서로 다른 이야기를 꺼낼 수 있는가.
// 실제 시작 화면과 계절 보기에서 읽을 수 있는 선택을 수집한다. 나머지 진행은 자동이다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { inject, play, topics, checkStory } from './replay-home.mjs'
import { sameQuestions, consecutiveQuestions } from './parent-questions.mjs'

const fresh = Number(process.argv[2] || 32), phones = Number(process.argv[3] || 8)
assert(Number.isInteger(fresh) && fresh >= 24 && Number.isInteger(phones) && phones >= 6 && phones <= fresh)

const site = await serve(undefined, inject), browser = await launch(), first = [], adjacent = [], errors = []
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 } })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site.url, { timeout: 120000 })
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
assert.equal(consecutiveQuestions(['s-fare', 'i-parcel'], ['i-chicken', 'h-info-1']), 1)
assert.equal(consecutiveQuestions(['s-fare', 'i-parcel'], ['h-hand', 's-doorcode', 'i-chicken']), 2)
assert.equal(consecutiveQuestions(['s-fare', 'i-parcel'], ['s-doorcode', 'h-hand', 'i-chicken']), 1)
assert.deepEqual(topics({ direct: ['a-phone', 'a-red', 'a-phone-rule', 'a-left-out', 'a-left-wait', 'w-left-panel', 'a-cheapest', 'a-envelope', 'gm-hen', 'gm-egg'] }),
  ['a-phone', 'a-left-out', 'a-cheapest', 'gm-hen'])
function byQuestion(label, rows) {
  const runs = rows.map(([a, b]) => consecutiveQuestions(topics(a), topics(b)))
  const longest = Math.max(...runs)
  const seeds = rows[runs.indexOf(longest)].map((v) => v.seed)
  console.log(label, '같은 고민이 같은 순서로 세 번 이상 연속', runs.filter((n) => n >= 3).length + '쌍', '최장', longest, seeds)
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

