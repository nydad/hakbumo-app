// 두 번째로 하는 사람. 키우던 집이나 졸업한 집이 있는 기기에서만 어긋나는 것을 본다.
// 다른 검사는 거의 다 저장이 없는 새 기기에서 시작해서, 앞 집의 것이 남거나 그림이 늦게 오는 일을 만나지 못한다.
//   node tests/returning.mjs [빌드한 게임 폴더] [--url 주소] [--part 1/2] [--only 정류장]
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { engine as e } from './engine.mjs'
import { ready } from './graduates.mjs'
const value = (name) => { const i = process.argv.indexOf(name); return i < 0 ? '' : process.argv[i + 1] || '' }
const asked = value('--part') || '1/1',
  [part, parts] = asked.split('/').map(Number)
assert(/^\d+\/\d+$/.test(asked) && part >= 1 && part <= parts, '--part 는 1/2 처럼 적는다: ' + asked)
const server = value('--url') ? { url: value('--url'), close() {} } : await serve(process.argv[2]?.startsWith('--') ? undefined : process.argv[2]),
  browser = await launch()
const PC = [1280, 800], 휴대폰 = [390, 664]
const child = (name, months) => {
  const z = e.startFamily({ name, girl: 1, mom: 1, diff: 1, area: 0 }, 20260302)
  e.fastForward(z, 24 + months)
  return z
}
const grown = ready({}, { round: 1 }, { name: '서윤', girl: 1, mom: 1, diff: 1 })
grown.end = { ...e.epilogue(grown, 3), runId: 'test-1', round: 1 }
const going = child('하린', 16),
  before = child('도윤', 9),
  march = child('하린', 12),
  leftOn = { on: true, mode: 'all', way: 'even', from: null }

const cases = {
  // 끝까지 맡겨 졸업한 집의 자동이 새 집의 이름과 동네까지 골라 버렸다.
  '지난 집의 자동은 새 집을 대신 고르지 않는다': [PC, { slot: grown, books: [grown.end], auto: leftOn }, async (page, press) => {
    await press('.st-menu button', /새로운 집/)
    await page.waitForSelector('.st-book input')
    await page.evaluate(() => window['시험 시계']?.(1))
    await page.waitForTimeout(9000)
    assert.equal(await page.evaluate(() => view + '/' + document.querySelector('.st-make').dataset.step), 'start/0', '자동이 이름 짓는 화면을 넘겼다')
  }],
  // 같은 아이를 다시 키우면 자동이 켜진 채로 몇 달이 지나가고, ‘그냥 시작’으로 들어가면 졸업할 때 첫 앨범을 덮었다.
  '같은 아이를 다시 키우면 첫날부터 손으로 하고 앨범도 따로 남는다': [PC, { slot: grown, books: [grown.end], auto: leftOn }, async (page, press) => {
    await press('.st-more button', /졸업 앨범/)
    await press('.bookRows button', /서윤/)
    await press('.bookDeeds button', /같은 아이 다시 키우기/)
    const sure = page.locator('dialog[open] button').filter({ hasText: /처음부터 시작/ })
    await Promise.race([sure.first().waitFor(), page.waitForSelector('.st-make')])
    if (await sure.count()) await press('dialog[open] button', /처음부터 시작/)
    await press('.st-make .st-top .st-small', /그냥 시작/)
    await page.waitForFunction(() => view !== 'start' && s && !s.end)
    await page.waitForTimeout(1500)
    const [turn, on, edition] = await page.evaluate(() => [s.turn, auto.on, s.edition || ''])
    assert.equal(turn, 24, '첫날을 보기 전에 ' + (turn - 24) + '달이 지났다')
    assert.equal(on, false, '지난 집에서 켠 자동이 남았다')
    assert(edition, '다시 키운 집에 번호가 없어서 졸업하면 첫 앨범을 덮는다')
  }],
  // 저장이 지워진다고 묻는 창을 자동이 대신 눌렀다.
  '저장이 지워진다고 묻는 창은 자동이 누르지 않는다': [PC, { slot: going, previous: before }, async (page, press) => {
    await page.evaluate(() => { flow.warp = 0.125 })
    await press('button', /자동 플레이/)
    await press('#pop button', /자동으로 켜 두기/)
    await page.waitForFunction(() => auto.on && !document.querySelector('dialog[open]'))
    await press('.st-menu button', /^\s*처음부터/)
    await page.waitForFunction(() => document.querySelector('dialog[open]')?.innerText.includes('저장이 지워져요') || view !== 'start', null, { timeout: 40000 })
    await page.waitForTimeout(4000)
    assert.equal(await page.evaluate(() => read(previousKey)?.name), '도윤', '바로 전 저장에 있던 집이 지워졌다')
  }],
  // 하던 집이 있으면 첫 화면의 여덟 해가 표지에서 멈췄다.
  '첫 화면의 정류장은 하던 집이 있어도 그해를 보여 준다': [PC, { slot: going }, async (page) => {
    for (const k of [0, 2, 4]) {
      await page.locator('.st-stops li').nth(k).evaluate((n) => n.click())
      await page.waitForFunction((k) => document.querySelectorAll('.st-stops li')[k].classList.contains('on'), k, { timeout: 9000 }).catch(() => assert.fail(k + 1 + '번째 정류장을 눌러도 안 바뀐다'))
    }
  }],
  // 그림이 늦게 오는 동안 엄마에서 아빠로 바꾸면 엄마가 앉아 있기도 했다.
  '그림이 오기 전에 부모를 바꿔도 고른 사람이 앉는다': [휴대폰, { slot: null }, async (page, press) => {
    await press('.st-menu button, .st-title button', /./)
    await page.waitForSelector('.st-book input')
    await page.waitForFunction(() => gallery.family?.complete && gallery.family.naturalWidth)
    await page.waitForTimeout(500)
    // 그림을 잠깐 숨기고 아빠, 엄마를 차례로 누른다. 화면은 160ms 마다 그림이 왔는지 보므로,
    // 엄마의 차례 바로 앞에서 그림을 돌려주면 먼저 누른 아빠가 나중에 그려지던 때와 같다.
    const kept = await page.evaluate(async () => {
      const c = document.querySelector('.st-seat.me canvas'),
        mom = c.toDataURL(),
        real = gallery.family,
        tap = (v) => document.querySelector(`[data-mom="${v}"]`).click(),
        wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
      for (let k = 0; k < 4; k++) {
        gallery.family = new Image()
        tap(0)
        await wait(80)
        tap(1)
        await wait(260)
        gallery.family = real
        await wait(500)
        if (c.toDataURL() !== mom) return false
      }
      return true
    })
    assert(kept, '엄마를 골랐는데 아빠가 앉아 있다')
  }],
  // 새 동네의 사진이 늦으면 앞에 고른 동네의 사진이 그대로 붙어 있었고, 온 뒤에도 엽서로 남았다.
  '사진이 늦은 동네에 앞 동네의 사진이 남지 않는다': [휴대폰, { slot: going, slow: /\/regions2[-\w]*\.webp/ }, async (page, press, free) => {
    await press('.st-menu button', /^\s*처음부터/)
    await page.waitForSelector('.st-book input')
    await press('.st-make[data-step="0"] .st-next')
    await press('.st-make[data-step="1"] .st-next')
    const pin = (n) => page.locator(`.st-pin[data-town="${n}"]`).evaluate((b) => b.click()),
      card = () => page.evaluate(() => { const c = document.querySelector('.st-shot canvas'); return [c.width, c.nextElementSibling?.style.backgroundImage || ''] })
    await pin(4)
    await page.waitForFunction(() => document.querySelector('.st-shot canvas').width > 500)
    await pin(13)
    await page.waitForTimeout(900)
    const [wide, cover] = await card()
    assert(wide < 500 && !cover, '세종을 골랐는데 앞 동네의 사진이 덮여 있다')
    free()
    await page.waitForFunction(() => document.querySelector('.st-shot canvas').width > 500, null, { timeout: 9000 }).catch(() => assert.fail('사진이 다 왔는데 엽서로 남았다'))
  }],
  // 첫날 이야기를 보다가 창이 닫히면 그 이야기를 다시 볼 수 없었다.
  '첫날 이야기를 보다가 새로 고쳐도 첫날부터 다시 연다': [휴대폰, { slot: null }, async (page, press) => {
    await press('.st-menu button, .st-title button', /./)
    await press('.st-make .st-top .st-small', /그냥 시작/)
    await page.waitForFunction(() => view === 'prologue' && !!savedHouse()?.name)
    await page.reload()
    await press('.st-resume', /이어하기/)
    await page.waitForFunction(() => view === 'prologue', null, { timeout: 6000 }).catch(() => assert.fail('첫날 이야기를 건너뛰었다'))
  }],
  // 두 번째 집에서 자동으로 첫날을 보다가 닫고 손으로 이어 하면 표시가 남아서, 나중에 자동을 켜고 이어 할 때 첫날이 다시 열렸다.
  '몇 달 키운 집에서는 첫날 이야기가 다시 열리지 않는다': [휴대폰, { slot: { ...child('하린', 6), round: 2, flags: { ...child('하린', 6).flags, opening: true, survey: undefined } }, auto: leftOn }, async (page, press) => {
    await press('.st-resume', /이어하기/)
    await page.waitForFunction(() => view !== 'start')
    assert.notEqual(await page.evaluate(() => view), 'prologue', '초5 9월에 3월 2일 이야기가 열렸다')
  }],
  // 2월의 마지막 글을 읽다가 새로 고치면 새 학년 3월 2일 아침의 현관이 안 나왔다.
  '해가 바뀌는 주에 새로 고쳐도 3월 2일 현관이 나온다': [휴대폰, { slot: march }, async (page, press) => {
    await press('.st-resume', /이어하기/)
    await page.waitForFunction(() => (s.door || []).some((d) => d.y === 3), null, { timeout: 15000 }).catch(() => assert.fail('현관을 건너뛰었다'))
    // 현관을 넘기면 하던 데로 돌아간다.
    for (let k = 0; k < 8 && (await page.evaluate(() => view === 'flow')); k++) {
      await page.evaluate(() => [...document.querySelectorAll('#under button')].find((b) => /다음/.test(b.innerText) && b.offsetParent)?.click())
      await page.waitForTimeout(1300)
    }
    assert.equal(await page.evaluate(() => view), 'yr-asks', '현관 다음에 올해의 부탁으로 안 넘어간다')
  }],
  // 한 번 끊긴 인물 그림을 아무도 다시 안 불러서 장면에 사람이 없었다.
  '한 번 끊긴 그림은 스스로 다시 받는다': [휴대폰, { slot: going, cut: /\/(home|kids|momdad1)[-\w]*\.webp/ }, async (page) => {
    await page.waitForFunction(() => ['home', 'kids', 'momdad1'].every((n) => gallery[n]?.complete && gallery[n].naturalWidth), null, { timeout: 25000 }).catch(() => assert.fail('끊긴 그림이 25초 뒤에도 안 왔다'))
  }],
}
async function visit(name, [[width, height], home, play]) {
  const phone = width < 700,
    page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' }),
    errors = [],
    held = [],
    cut = new Set()
  let open = !home.slow
  page.setDefaultTimeout(15000)
  // 사파리는 크기를 재는 일이 한 박자 밀리면 알림을 낸다. 다음 박자에 스스로 맞춘다.
  page.on('pageerror', (err) => /^ResizeObserver loop/.test(err.message) || errors.push(err.message))
  const press = async (selector, text = /./) => {
    const el = page.locator(selector).filter({ hasText: text }).first()
    await el.waitFor()
    await page.waitForTimeout(325)
    await el.evaluate((n) => { n.scrollIntoView({ block: 'nearest' }); n.click() })
  }
  const free = () => { open = true; for (const r of held.splice(0)) r.continue() }
  try {
    await page.goto(server.url)
    await page.waitForSelector('.st-title')
    await page.evaluate((h) => {
      if (h.slot) put(slot, h.slot)
      if (h.previous) put(previousKey, h.previous)
      if (h.books) put(archiveKey, h.books)
      if (h.auto) put('hakbumo-auto', h.auto)
    }, { slot: home.slot, previous: home.previous, books: home.books, auto: home.auto })
    if (home.slow) await page.route(home.slow, (r) => (open ? r.continue() : void held.push(r)))
    if (home.cut)
      await page.route(home.cut, (r) => {
        const file = r.request().url().split('/').pop()
        if (cut.has(file)) return r.continue()
        cut.add(file)
        return r.abort()
      })
    await page.reload()
    await page.waitForSelector('.st-title')
    await play(page, press, free)
    assert.deepEqual(errors, [])
    console.log('○ ' + name)
    return true
  } catch (err) {
    console.log('✕ ' + name + '\n    ' + err.message.split('\n')[0])
    return false
  } finally {
    await page.close()
  }
}
let bad = 0
try {
  for (const [i, [name, row]] of Object.entries(cases).entries()) if ((value('--only') ? name.includes(value('--only')) : i % parts === part - 1) && !(await visit(name, row))) bad++
} finally {
  await browser.close()
  server.close()
}
if (bad) process.exitCode = 1
