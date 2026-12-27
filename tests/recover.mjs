// 저장이 한 칸 깨지거나 화면을 그리다 넘어져도 빈 화면이나 안 눌리는 화면으로 끝나지 않는다.
//   node tests/recover.mjs [빌드한 게임 폴더]
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { engine as e } from './engine.mjs'
const home = e.startFamily({ name: '하린', girl: 1, mom: 1, diff: 1, area: 0 }, 20260302)
e.fastForward(home, 46)
const server = await serve(process.argv[2]),
  browser = await launch()
const resume = async (page) => {
  await page.evaluate(() => document.querySelector('.st-resume').click())
  await page.waitForFunction(() => !document.querySelector('.st-title') || document.querySelector('dialog[open]'), null, { timeout: 20000 }).catch(() => assert.fail('‘이어하기’를 눌러도 아무 일이 없다'))
}
const opened = async (page) => assert.equal(await page.evaluate(() => !!document.querySelector('.st-title')), false, '하던 집이 안 열린다')
// 사람처럼 ‘다음’과 보기를 누른다. 날짜가 넘어가거나 까닭을 말하는 창이 떠야 한다.
const goes = async (page, from) => {
  for (let i = 0; i < 60; i++) {
    await page.evaluate(() => {
      const next = [...document.querySelectorAll('.fl-go, #under .fl-next, #under .fl-read, #under .fl-pick')].find((n) => !n.disabled && n.offsetHeight)
      if (!document.querySelector('dialog[open]')) next?.click()
    })
    await page.waitForTimeout(400)
    const [week, told] = await page.evaluate(() => [s ? s.turn * 4 + s.week : 0, !!document.querySelector('dialog[open]')])
    if (told) return '창'
    if (week > from) return '날짜'
  }
  return '멈춤'
}
const now = home.turn * 4 + home.week
const cases = {
  '앨범 칸이 깨져도 첫 화면이 나온다': [{ album: {} }, async (page) => { await resume(page); await opened(page) }],
  '첫 화면도 못 그리면 까닭과 단추가 보인다': [{ album: [null], start: '#under button' }, async (page) => {
    assert.match(await page.evaluate(() => document.body.innerText), /저장한 것을 읽지 못해서[^]*다시 열기/)
  }],
  '비어 버린 칸 하나 때문에 집이 안 열리지 않는다': [{ slot: { ...home, name: null, area: null, salary: null, 신뢰: null, queue: [null] } }, async (page) => {
    await resume(page)
    await opened(page)
    assert.equal(await page.evaluate(() => Number.isFinite(s.신뢰) && s.salary.length === 2 && !!s.name), true, '깨진 칸을 못 채웠다')
  }],
  '못 여는 결과 글은 건너뛴다': [{ slot: { ...home, unread: { title: 'ㄱ', then: 'ㄴ', affair: { id: '없는 일', over: 'good' } } } }, async (page) => { await resume(page); await opened(page) }],
  '날짜가 흐르다 한 번 넘어져도 이어서 간다': [{}, async (page) => {
    await page.evaluate(() => { const real = weekTick; let n = 0; weekTick = (z) => { if (!n++) throw Error('시험'); return real(z) } })
    await resume(page)
    assert.equal(await goes(page, now), '날짜')
  }],
  '날짜가 늘 넘어지면 첫 화면에서 알려 준다': [{}, async (page) => {
    await page.evaluate(() => { weekTick = () => { throw Error('시험') } })
    await resume(page)
    assert.equal(await goes(page, now), '창')
  }],
}
let bad = 0
try {
  for (const [name, [kept, play]] of Object.entries(cases)) {
    const page = await browser.newPage({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    page.setDefaultTimeout(30000)
    try {
      await page.addInitScript((rows) => { for (const [k, v] of Object.entries(rows)) localStorage.setItem(k, JSON.stringify(v)) }, { 'hakbumo-diaries': kept.slot || home, ...(kept.album && { 'hakbumo-album': kept.album }) })
      await page.goto(server.url)
      await page.waitForSelector(kept.start || '.st-title .st-resume').catch(() => assert.fail('첫 화면이 비었다'))
      await play(page)
      console.log('○ ' + name)
    } catch (err) {
      bad++
      console.log('✕ ' + name + '\n    ' + err.message.split('\n')[0])
    } finally {
      await page.close()
    }
  }
} finally {
  await browser.close()
  server.close()
}
if (bad) process.exitCode = 1
