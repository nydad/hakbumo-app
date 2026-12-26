// node tests/first-choices.mjs 48 960
// 초5 아이와 부모의 대답을 고정한다. 첫 보기, 아이의 반응과 경고, 균형형 자동 선택으로 초6 졸업까지 같은 집을 세 번 키운다.
// 평가하는 것은 읽게 된 이야기의 겹침이다. 사람의 만족도나 실제 선택 확률을 추정하지 않는다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { inject, play, subject, topics, checkStory } from './replay-home.mjs'
import { sameQuestions, consecutiveQuestions } from './parent-questions.mjs'

const count = Number(process.argv[2] || 24), start = Number(process.argv[3] || 960)
assert(Number.isSafeInteger(count) && count >= 2 && Number.isSafeInteger(start) && start >= 0)
const strategies = { first: '누를 수 있는 첫 보기', signal: '호감 표시와 경고 참고', default: '기본 자동 선택' }
const routes = Object.keys(strategies), errors = []
const runs = Object.fromEntries(routes.map((key) => [key, []]))
const site = await serve(undefined, inject), browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 } })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(site.url, { timeout: 120000 })
  await page.waitForFunction(() => typeof autoPolicy === 'function' && typeof keepRecord === 'function' && typeof entryTest === 'object')
  for (let device = start; device < start + count; device++) for (const route of routes) {
    await page.evaluate(() => localStorage.clear())
    const row = await page.evaluate(play, { device, round: 0, through: false, route })
    const label = row.seed + ' ' + route
    checkStory(row)
    assert(row.prize?.name && row.prize?.line, label)
    assert.equal(row.reactions.length, row.direct.length, label)
    assert.equal(row.visits.length, 7, label)
    for (const r of row.reactions) {
      assert(r.text && r.say && r.then, label + ' ' + r.id)
      assert.doesNotMatch([r.text, r.lines, r.say, r.then].join(' '), /[{}]|undefined|NaN|\[object Object\]/, label + ' ' + r.id)
      if (route === 'first') assert(r.top, label + ' ' + r.id)
    }
    const base = runs.first[device - start]
    if (base) {
      assert.deepEqual(row.kid, base.kid, label)
      assert.equal(row.seed, base.seed, label)
      assert.equal(row.reactions[0].id, base.reactions[0].id, label)
      if (row.reactions[0].say === base.reactions[0].say) assert.deepEqual(row.prize, base.prize, label)
      else assert.notEqual(row.prize.line, base.prize.line, label + ' 다른 답을 한 두 집의 상장이 같다')
    }
    runs[route].push(row)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  site.close()
}

// 1장면에 표시된 톡, 편지, 같은 답 뒤의 대사까지 같아야 문장 전체가 같다고 센다.
// 다른 장면이라도 부모가 할 고민이 같을 수 있어 소재와 고민은 별도로 센다.
const value = (r) => JSON.stringify([r.id, r.text, r.lines, r.say, r.then])
const size = (items) => new Set(items).size
// 후속편을 한 소재로 묶어도 같은 네 장면을 읽었다는 사실은 남는다.
// 그 소재에서 직접 고른 장면의 개수, 순서와 대화 전문이 모두 같을 때 한 번으로 센다.
function sameSeries(rows) {
  const groups = new Map()
  for (const r of rows) {
    const k = subject(r.id)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(value(r))
  }
  return [...groups.values()].filter((group) => group.length >= 4).map((group) => JSON.stringify(group))
}
function firstWeeks(row) {
  return row.reactions.filter((r) => r.t < 27).map(value)
}
function countPicks(list) {
  const counts = new Map()
  for (const r of list) counts.set(r.say, (counts.get(r.say) || 0) + 1)
  return counts
}
function common(one, two) {
  const rest = [...two]
  return one.filter((k) => {
    const pos = rest.indexOf(k)
    if (pos < 0) return false
    rest.splice(pos, 1)
    return true
  }).length
}
for (const route of routes) {
  const rows = runs[route], pairs = rows.flatMap((a, i) => rows.slice(i + 1).map((b) => [a, b]))
  const actions = rows.flatMap((r) => r.reactions)
  const shared = (title, fn, threshold = 5) => {
    const totals = pairs.map(([a, b]) => fn(a, b))
    console.log(title, '평균', (totals.reduce((m, n) => m + n) / totals.length).toFixed(3), '최대', Math.max(...totals), threshold + '개 이상', totals.filter((n) => n >= threshold).length)
  }
  console.log(strategies[route], rows.length + '집', pairs.length + '쌍', '직접 고른 이야기', actions.length, '첫 보기 외', actions.filter((r) => !r.top).length)
  console.log('첫 사건', size(rows.map((r) => r.direct[0])), '첫마디', size(rows.map((r) => r.kid.voice)), '상장', size(rows.map((r) => r.prize.name)))
  shared('3~5월 같은 본문·같은 대답·같은 결과', (a, b) => common(firstWeeks(a), firstWeeks(b)), 1)
  const series = new Map(rows.map((r) => [r, sameSeries(r.reactions)]))
  shared('한 소재에서 직접 고른 네 장면 이상이 모두 같음', (a, b) => common(series.get(a), series.get(b)), 1)
  for (const id of ['ho-w-rice', 'ho-w-reasons', 'ho-r-desk']) {
    const list = actions.filter((r) => r.id === id)
    const picks = countPicks(list)
    console.log(' ', id, list.length + '집', [...picks].map(([word, n]) => word + ' ' + n + '집').join(', '))
    // 같은 집에서 같은 방식으로 경고를 피해도 매번 똑같은 답으로 쏠리던 세 장면.
    if (route === 'signal' && start === 960 && count >= 48)
      assert(picks.size >= 2, id + '에서 모든 집이 한 답으로 쏠렸다')
  }
  shared('첫 열 소재', (a, b) => common(topics(a), topics(b)))
  shared('첫 열 소재의 부모 고민', (a, b) => sameQuestions(topics(a), topics(b)))
  shared('같은 순서로 잇따른 고민의 최장 길이', (a, b) => consecutiveQuestions(topics(a), topics(b)), 3)
  shared('초5~6 전체 같은 본문·같은 대답·같은 결과', (a, b) => common(a.reactions.map(value), b.reactions.map(value)))
  // 겉의 이야기가 달라도 매번 같은 결론을 내면 들킨다. 같은 보기로 몰린 경우를 따로 남긴다.
  for (const [id, phrase] of [['ho-w-rice', '금방 갈게'], ['i-parcel', '테이프'], ['w-trip-rain', '보드게임'], ['r-class', '냉장고']]) {
    const picks = actions.filter((r) => r.id === id && r.say.includes(phrase))
    console.log(' ', id, picks.length, '결과 종류', size(picks.map((r) => r.then)))
  }
}
for (const route of routes.slice(1)) {
  const changed = runs[route].filter((r, i) => r.reactions[0].say !== runs.first[i].reactions[0].say)
  const letters = runs[route].filter((r, i) => r.prize.line !== runs.first[i].prize.line)
  console.log('첫 보기와', strategies[route], '첫 답 차이', changed.length, '상장 문구 차이', letters.length)
}
