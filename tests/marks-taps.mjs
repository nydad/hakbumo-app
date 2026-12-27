// 점수 나온 날, 종이가 저절로 넘어가는 사이에 손이 먼저 간 집도 화면이 서지 않는가.
// 네 장이 넘어가는 동안 마지막 장을 두 번 누르면, 벌써 뒤집은 장을 또 뒤집으라는 단추만 남던 일이 있었다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
const site = await serve(),
  browser = await launch()
let met = 0,
  rushed = 0
for (const [width, height] of [[360, 740], [1200, 800]]) {
  const page = await browser.newPage({ viewport: { width, height } }),
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site.url)
  await page.waitForFunction(() => typeof startFamily === 'function' && typeof marksView === 'function')
  for (let seed = 1; seed < 7; seed++) {
    const found = await page.evaluate((seed) => {
      s = startFamily({ mom: seed % 2, girl: (seed >> 1) % 2, area: 0, name: '하린', diff: 1 }, 20261200 + seed)
      const policy = autoPolicy('balance')
      for (let i = 0; i < 1500 && s.turn < 90; i++) {
        const item = current(s)
        if (item?.kind === 'marks') {
          save()
          render()
          // 첫 시험에는 점수부터 말하는 이야기가 먼저 온다. 듣고 나서 식탁에 앉는다.
          for (let n = 0; n < 4 && current(s)?.kind === 'story'; n++) {
            autoItem(s, current(s), policy)
            render()
          }
          return current(s)?.kind === 'marks' ? 'marks' : ''
        }
        if (item) autoItem(s, item, policy)
        else weekTick(s)
      }
      return ''
    }, seed)
    if (!found) continue
    met++
    const said = await page.evaluate(async (seed) => {
      const rest = (ms) => new Promise((r) => setTimeout(r, ms)),
        shown = (q) => [...document.querySelectorAll(q)].filter((n) => n.offsetWidth && !n.disabled && getComputedStyle(n).visibility !== 'hidden')
      const log = []
      let rushed = 0
      // 한마디를 고르고, 종이가 넘어가기 시작하면 남은 종이를 쉬지 않고 두드린다.
      for (let i = 0; i < 400 && current(s)?.kind === 'marks'; i++) {
        const pick = shown('#under .fl-pick')[0],
          rush = shown('#under .ed-rush')[0],
          papers = shown('.ed-table .ed-paper:not(.open)')
        if (pick) pick.click()
        else if (rush) rushed = 1, rush.click()
        else if (papers.length === 1 && i % 2 === seed % 2) papers[0].click()
        else (shown('#under .fl-next')[0] || shown('#under button')[0])?.click()
        const word = shown('#under .fl-next')[0]?.innerText || ''
        if (word !== log.at(-1)) log.push(word)
        // 마지막 장을 뒤집고 나서는 점수를 읽느라 손을 멈춘다. 그사이에 저절로 넘어가던 쪽이 뒤늦게 끼어들면 안 된다.
        const flipped = papers.length === 1 && !shown('.ed-table .ed-paper:not(.open)').length
        await rest(flipped ? 1100 : 40)
      }
      return { kind: current(s)?.kind || '', rushed, log: log.slice(-6) }
    }, seed)
    rushed += said.rushed
    assert.notEqual(said.kind, 'marks', `${width}×${height} ${seed}번 집: 점수 나온 날에서 못 나왔다 ${JSON.stringify(said)}`)
  }
  assert.deepEqual(errors, [])
  await page.close()
}
assert(met > 5 && rushed > 5, '점수 나온 날을 만난 집이 ' + met + '집, 한꺼번에 뒤집은 집이 ' + rushed + '집뿐이다')
console.log('○ 점수 나온 날', rushed + '집에서 종이가 넘어가는 사이에 서둘러 눌러도 끝까지 간다')
await browser.close()
site.close?.()
process.exit()
