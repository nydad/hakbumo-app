// 졸업 직후, 첫 화면, 앨범에서 새 집을 시작하고 옛 저장의 기록과 이어하기가 남았는지 확인한다.
//   node tests/new-house.mjs [빌드한 게임 폴더]
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { engine as e } from './engine.mjs'
import { ready } from './graduates.mjs'
import { legacy } from './legacy-homes.mjs'
const server = await serve(process.argv[2])
const browser = await launch()
const errors = []
const finish = (name, id, elder) => {
  const z = ready({}, { round: id }, { name, girl: id % 2, mom: 1, diff: 1, elder })
  if (id === 1) Object.assign(z.seen, { 'e-eve': 116, 'a-assign': 46 })
  z.end = { ...e.epilogue(z, 3), runId: 'test-' + id, round: id }
  return z
}
const first = finish('서윤', 1)
const second = finish('수민', 2, legacy.heirOf(first.end))
const third = finish('승아', 3, legacy.heirOf(second.end))
const absent = /가계도|이 집 이어서|이 집 이야기 이어|동생 키우기|부모가 된 집|졸업 사진 다시 보기|누가 찍어 줬을까|기다려요/
async function visit(width, height) {
  const phone = width <= 810
  const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' })
  page.setDefaultTimeout(28000)
  page.on('pageerror', (err) => { errors.push(err.message); console.error(err.stack) })
  const press = async (selector, text = /./) => {
    const el = page.locator(selector).filter({ hasText: text }).first()
    // 연달아 같은 곳에 놓이는 새 단추는 300ms 동안 두 번 누르기를 막는다(game.js).
    await page.waitForTimeout(325)
    await el.scrollIntoViewIfNeeded()
    if (phone) await el.tap()
    else await el.click()
  }
  const clean = async (selector) => assert.doesNotMatch((await page.locator(selector).allTextContents()).join('\n'), absent)
  try {
    await page.goto(server.url)
    await page.waitForSelector('.st-title')
    assert.equal(await page.evaluate(() => typeof relay === 'undefined' && !heir.family && !heir.plan && !heir.kindOf), true)
    await page.evaluate(({ first, second, third }) => {
      put('hakbumo-heir', { name: '나린', runId: first.end.runId, second: true, next: true })
      put(archiveKey, [third.end, second.end])
      preview = false
      s = first
      s.round = s.end.round = 3
      view = 'game'
      finaleView(7, 99)
    }, { first, second, third })
    const onward = '.finNav button.primary'
    await page.waitForSelector(onward)
    await clean('#paper button')
    assert.match(await page.locator(onward).innerText(), /새로운 집에서\s*시작하기/)
    assert.equal(await page.locator(onward).evaluate((b) => b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1), true)
    await press(onward)
    await page.waitForSelector('.st-book input')
    assert.deepEqual(await page.evaluate(() => [view, savedHouse().name, read(archiveKey).length]), ['start', first.name, 3])
    await press('.st-back-step')
    await page.waitForSelector('.st-title')
    await clean('.st-title')
    assert.equal(await page.locator('.st-menu button').filter({ hasText: /새로운 집/ }).count(), 1)
    assert.equal(await page.locator('.st-menu .st-short').count(), 1)
    assert.equal(await page.locator('.st-more button').filter({ hasText: /졸업 편지/ }).count(), 1)
    await press('.st-more button', /졸업 앨범/)
    await page.waitForSelector('#pop[open] .album')
    await clean('#inside button')
    if (phone) await press('#inside button', /졸업한 아이들/)
    await press('.bookRows button', /서윤/)
    await page.waitForSelector('.bookDeeds')
    await clean('.bookDeeds')
    assert.match(await page.locator('.bookDeeds').innerText(), /같은 아이 다시 키우기/)
    await press('.bookDeeds button', /그때 쓴 일기 2편/)
    await page.waitForSelector('.diaryLeaf')
    assert.match(await page.locator('.diaryLeaf').innerText(), /서윤이 일기, 초6 1월[\s\S]+버스/)
    await press('.albumTurn button', /›/)
    assert.match(await page.locator('.diaryLeaf').innerText(), /서윤이 일기, 고3 11월[\s\S]+잠이 안 왔다/)
    await press('.album button', /이 아이의 앨범으로/)
    await page.waitForSelector('.bookDeeds')
    for (const n of [1, 2]) {
      await page.evaluate(n => openBook(read(archiveKey), n), n)
      await clean('.bookDeeds')
      assert.doesNotMatch(await page.locator('.bookDeeds').innerText(), /다시 키우기|그때 쓴 일기/)
      assert.match(await page.locator('.bookDeeds').innerText(), /그림 한 장/)
    }
    await page.evaluate(() => setClose())
    await press('.st-resume', /새로운 집/)
    await page.locator('.st-book input').fill('연우')
    await press('.st-next')
    if (!phone) {
      await press('.st-make[data-step="1"] .st-next')
      await press('.st-make[data-step="2"] .st-next')
    }
    await page.waitForSelector('.st-trades')
    assert.doesNotMatch(await page.locator('.st-trades').innerText(), /앨범을 .*먼저 넘겨|자료를 상자째|상장을 연우가 봤다/)
    await press('.st-make[data-step="3"] .st-next')
    await page.waitForSelector('.vw-front')
    const hello = await page.evaluate(() => tell(s, firstSpring.form(s).hello).split('\n')[0])
    assert((await page.locator('.vw-front .vw-news').innerText()).includes(hello))
    await press('.vw-front .vw-go')
    await page.waitForFunction(() => savedHouse()?.name === '연우')
    assert.deepEqual(await page.evaluate(() => [s.elder, s.name, s.round, read(archiveKey).length, heir.upkeep(s)]), [null, '연우', 4, 3, 0])
    assert(await page.evaluate(() => {
      const saved = savedHouse()
      return !saved.flags.survey && saved.flags.frontVoice === firstSpring.key(saved) && !!firstSpring.winter(saved)
    }), '새 집에서 읽은 말이 저장에 없다')
    for (const r of [first, second]) {
      const old = legacy.family(r.end, { name: '은수', girl: 1 })
      old.round = r.round + 1
      old.flags.fronted = true
      await page.evaluate((z) => {
        resetView('start')
        put(slot, z)
        home(true)
      }, old)
      await press('.st-resume', /이어하기/)
      await page.waitForFunction(() => view !== 'start' && s?.name === '은수')
      assert.equal(await page.evaluate(() => s.elder.kind), old.elder.kind)
      assert.equal(await page.evaluate(() => read(archiveKey).length), 3)
    }
    console.log(width + 'px 졸업 → 새 집, 뒤로 가기, 앨범 3권, 새 회차, 옛 저장 2개 이어하기 통과')
  } catch (err) {
    console.error((await page.locator('body').innerText()).slice(-620))
    throw err
  } finally {
    await page.close()
  }
}
try {
  for (const size of [[390, 780], [1280, 800], [320, 568]]) await visit(...size)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
