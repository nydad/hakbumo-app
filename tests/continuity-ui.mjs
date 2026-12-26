// 원서 식탁에서 아이와 정한 장수, 담임의 추천, 이전 저장의 봉투 자리를 함께 본다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const site = await serve(process.argv[2]), browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(20000)
  await page.goto(site.url)
  await page.evaluate(() => {
    s = startFamily({ name: '하린', mom: 1, girl: 1 }, 20260302)
    fastForward(s, 114)
    view = 'game'
    s.week = 2
    s.picks = []
    s.flags.fourOnly = 999
    s.queue = [{ kind: 'apply', week: 2, step: 'spread', rush: true }]
    save()
    render()
  })
  const readDesk = async (count) => {
    await page.waitForFunction((n) => document.querySelectorAll('#ad-lay button.ad-env').length === n, count)
    const rows = await page.evaluate(() => ({
      text: $('paper').innerText,
      picks: s.picks,
      slots: s.queue[0].slots,
      blank: [...document.querySelectorAll('#ad-lay span.ad-env.blank')].map((v) => v.innerText),
      overflow: $('paper').scrollWidth > $('paper').clientWidth + 2,
    }))
    assert.match(rows.text, count === 4 ? /원서 네 장/ : /원서 여섯 장/)
    assert.deepEqual(rows.blank, Array(6 - count).fill('약속대로 비움'))
    assert(!rows.overflow && rows.picks.length <= count)
    assert.deepEqual(rows.slots.filter((id) => id != null && id >= 0), rows.picks)
    assert.deepEqual(errors, [])
    return rows
  }
  const tap = async (words) => {
    const button = page.getByRole('button', { name: words }).first()
    await button.tap()
    await page.waitForTimeout(350)
  }
  const first = await readDesk(4)
  assert(first.picks.length)
  await tap(/이렇게 내면/)
  for (let i = 0; i < 5 && await page.getByRole('button', { name: '다음', exact: true }).isVisible(); i++) await tap(/^다음$/)
  await tap(/담임께/)
  await tap(/한꺼번에 편다/)
  await readDesk(4)

  // 예전에는 어느 자리에나 원서를 놓을 수 있었다. 직접 고른 학교와 자리는 그대로 남아야 한다.
  await page.evaluate((picks) => {
    const slots = Array(6 - picks.length).fill(-1).concat(picks)
    s.picks = picks
    s.queue = [{ kind: 'apply', week: 2, step: 'spread', slots }]
    save()
    s = moments.mend(mendSave(read(slot)))
    render()
  }, first.picks)
  for (const [width, height] of [[390, 664], [320, 510], [1280, 800]]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => render())
    const old = await readDesk(4)
    assert.deepEqual(old.picks, first.picks)
    assert.equal(old.slots[5], first.picks.at(-1))
  }
  await page.evaluate(() => {
    delete s.flags.fourOnly
    render()
  })
  await readDesk(6)
  console.log('통과 · 원서 네 장 약속, 담임께 다시 맡기기, 예전 저장과 일반 여섯 장')
  const goal = await page.evaluate(() => {
    const c = colleges.find((v) => !v.special && !v.recommended && !canApply(s, v.id, []))
    s.goal = { id: c.id, turn: 85 }
    s.cruxes = { pair: { end: 'good', turn: 112 } }
    s.picks = []
    s.conversations = []
    delete s.flags.autumnWish
    delete s.flags.dreamSide
    s.queue = [{ kind: 'apply', week: 2 }]
    render()
    return { id: c.id, title: c.title }
  })
  const words = await page.locator('#caption').innerText()
  assert(words.includes(goal.title) && words.includes('같이 쓰기로'), words)
  await page.evaluate(({ id }) => {
    s.conversations = [{ regular: false, id, year: 9, turnedDown: true, promise: false }]
    s.queue = [{ kind: 'apply', week: 2, step: 'spread', rush: true }]
    render()
  }, goal)
  const refused = await readDesk(6)
  assert(!refused.picks.includes(goal.id))
  assert.match(refused.text, /빼기로 했어요/)
  console.log('통과 · 단짝과 쓰려던 원서와 식탁에서 빼기로 한 원서')
} finally {
  await browser.close()
  await site.close()
}
