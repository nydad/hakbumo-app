// node tests/choice-hints.mjs
// 알아낸 성향, 최근에 쓴 말, 큰 비용을 보기와 실제 결과 양쪽에서 대조한다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const site = await serve(), browser = await launch(), errors = []
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site.url)
  await page.waitForFunction(() => typeof setPickHints === 'function')
  for (const [width, height] of [[320, 568], [390, 740], [768, 1024], [1200, 800]]) {
    await page.setViewportSize({ width, height })
    const result = await page.evaluate(async () => {
      await document.fonts.ready
      const visible = (v) => {
        setPickHints(v)
        weighPicks(v.picks, hardPick(v))
        return Object.fromEntries(v.picks.map((p) => [p.i, bareText(topMarks(p).html)]))
      }
      const story = (id) => ({ kind: 'story', id })
      const home = () => startFamily({ mom: 1, girl: 1, area: 0, name: '하린', diff: 1 }, 20261226)
      const read = (id, turn) => {
        s = home()
        s.turn = turn
        s.현금 = 1500
        return visible(openStory(s, story(id)))
      }
      const item = story('a-materials')
      const testLike = (recent, known) => {
        s = home()
        const p = openStory(s, item).picks.find((p) => p.i === 0)
        if (known) s.known[p.mark] = likes(s, p.mark)
        s.lately = recent.map((n) => n ? p.mark : '다른 말')
        const body = visible(openStory(s, item))[0]
        const result = choose(s, item, p.i)
        return [body, result.causes.map((c) => c.by)]
      }
      const hidden = testLike([], false), newTo = testLike([1], true), tired = testLike([1, 0, 0, 1, 0], true)
      const again = testLike([0, 0, 0, 1, 0], true)
      const umbrella = read('h-umbrella', 32), school = read('a-graduation', 47)
      const bus = read('u-gobus', 34)
      const gacha = read('s-gacha', 24), motto = read('a-motto', 24), parcel = read('i-parcel', 24)
      const bank = read('u-open', 31), teeth = read('a-braces', 41)
      const stale = []
      for (const id of ['w-scam-good', 'ho-back-p-wash', 'z2-desk-4']) {
        s = home()
        s.turn = 40
        const v = openStory(s, story(id))
        for (const p of v.picks) {
          p.like = 1
          p.stale = true
        }
        stale.push(...Object.values(visible(v)))
      }
      return { hidden, newTo, tired, again, bus, gacha, motto, parcel, bank, umbrella, teeth, school, stale }
    })
    const { hidden, newTo, tired, again, bus, gacha, motto, parcel, bank, umbrella, school, teeth, stale } = result
    assert.doesNotMatch(hidden[0], /좋아할|싫어할|시큰둥/)
    assert.match(newTo[0], /좋아할/)
    assert(newTo[1].includes('like'))
    assert.match(tired[0], /시큰둥/)
    assert(!tired[0].includes('좋아할') && tired[1].includes('stale'))
    assert.deepEqual(again, newTo)
    assert(stale.length > 0 && !stale.some((word) => word.includes('좋아할 거예요')))
    assert.match(umbrella[0], /어깨/)
    assert.match(umbrella[1], /1만 원/)
    assert.match(school[0], /학교에서/)
    assert.match(school[1], /32만 원/)
    assert.match(school[2], /친구들이랑/)
    assert.match(bus[1], /들키면.*서먹/)
    assert.match(gacha[0], /또 개구리면/)
    assert.match(gacha[1], /열 번/)
    assert.match(motto[2], /누구 말/)
    assert.match(parcel[0], /첫마디/)
    assert.match(bank[0], /120만 원/)
    assert.match(bank[1], /360만 원/)
    assert.match(bank[2], /수첩/)
    assert.match(teeth[0], /280만 원/)
    console.log('○', width + '×' + height, '처음·익숙함·시들함·다시 좋아함과 선택 비용, 졸업식 대조')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  site.close()
}

