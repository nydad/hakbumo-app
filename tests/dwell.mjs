// 사람 속도로 틀어 놓고, 읽기 전에 저절로 사라지는 글이 있는지 잰다. 엔진을 빨리 돌리는 시험은 이런 글을 못 잡는다.
//   node tests/dwell.mjs [초=45]
// 네 화면을 한꺼번에 띄운다. 자동 플레이 둘(보통, 아주 빠르게)과 손으로 넘기는 둘(천천히, 아주 빠르게)이다.
// 손으로 넘길 때는 글을 다 읽을 만큼 기다렸다가 누른다. 누르지 않았는데 사라진 글만 센다.
import { launch, serve } from './browser.mjs'
import { stop } from './kit.mjs'

const seconds = Number(process.argv[2]) || 45,
  homes = [
    { name: '자동, 보통, 초5', speed: 1, auto: true, turn: 25, seed: 7 },
    { name: '자동, 아주 빠르게, 중2', speed: 3, auto: true, turn: 61, seed: 21 },
    { name: '손으로, 천천히, 초6', speed: 0, auto: false, turn: 37, seed: 14 },
    { name: '손으로, 아주 빠르게, 고1', speed: 3, auto: false, turn: 85, seed: 33 },
  ],
  // 한 글자에 0.08초. 아주 빠르게는 훑어보겠다고 고른 것이라 조금 덜 기다린다.
  need = (text, speed) => (400 + text.replace(/\s/g, '').length * 80) * (speed === 3 ? 0.6 : 0.85),
  browser = await launch(),
  site = await serve()

async function watch({ name, speed, auto, turn, seed }) {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true }),
    page = await context.newPage(),
    wrong = []
  page.on('pageerror', (e) => wrong.push(String(e).slice(0, 200)))
  await page.addInitScript((n) => localStorage.setItem('hakbumo-speed', JSON.stringify(n)), speed)
  await page.goto(site.url)
  await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
  await page.evaluate(
    ([turn, seed, auto]) => {
      s = startFamily({ name: '지우', girl: 1, mom: 1 }, seed)
      s.board = planBoard(s, 'balance')
      const policy = autoPolicy('balance')
      for (let n = 0; n < 9000 && (s.turn < turn || current(s)?.kind === 'season'); n++) {
        const item = current(s)
        item ? autoItem(s, item, policy) : weekTick(s)
      }
      const live = new Map()
      Object.assign(window, { gone: [], live, taps: [0] })
      addEventListener('pointerdown', () => taps.push(performance.now()), true)
      // 글을 담는 칸들. 늘 바뀌는 날짜와 가족 판의 숫자, 단추는 읽을거리가 아니다.
      const boxes = '#caption p, #caption .capHead, #caption .fl-q, #stamp p, #stamp b, .fl-narr p, .fl-slip p, .fl-letter p, .fl-told, .fl-extra, .fl-rise p, #buzz-note p, .bz-note p, .sn-bubble p, .sm-note, #paper p, #paper li'
      const shown = (n) => {
        const r = n.getBoundingClientRect()
        if (r.width < 3 || r.height < 3 || r.bottom < 2 || r.top > innerHeight - 2) return false
        for (let p = n; p && p !== document; p = p.parentElement) {
          const c = getComputedStyle(p)
          if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.35) return false
        }
        return true
      }
      const look = () => {
        const now = performance.now(),
          seen = new Set()
        for (const n of document.querySelectorAll(boxes)) {
          if (n.closest('.fp, button, [hidden]') || !shown(n)) continue
          const text = n.textContent.replace(/\s+/g, ' ').trim()
          if ((text.match(/[가-힣]/g) || []).length < 6) continue
          seen.add(text)
          if (!live.has(text)) live.set(text, { text, from: now, view, id: current(s)?.id || current(s)?.kind || '', cls: n.className || n.parentElement?.className || n.tagName })
        }
        for (const [text, v] of live) {
          if (seen.has(text)) continue
          live.delete(text)
          const tap = taps.at(-1)
          // 나타나는 동안 앞뒤가 붙어 자라는 글은 더 긴 글이 이어받는다.
          if ([...seen].some((t) => t.includes(text))) continue
          gone.push({ ...v, ms: Math.round(now - v.from), touched: tap > v.from - 50 && now - tap < 700 })
        }
      }
      setInterval(look, 60)
      view = 'game'
      if (auto) localStorage.setItem('hakbumo-auto', JSON.stringify({ on: true, mode: 'all', way: 'balance', from: null }))
      autoBoot()
      render()
    },
    [turn, seed, auto],
  )
  const from = Date.now()
  while (Date.now() - from < seconds * 1000) {
    await page.waitForTimeout(400)
    if (auto) continue
    // 새로 나온 글을 다 읽을 만큼 기다린 뒤에 누른다.
    const spot = await page.evaluate(() => {
      const last = taps.at(-1),
        fresh = [...live.values()].filter((v) => v.from >= last - 20),
        since = performance.now() - Math.max(last, ...fresh.map((v) => v.from))
      if (since < Math.min(15000, 700 + fresh.reduce((n, v) => n + v.text.length, 0) * 80)) return null
      const open = document.querySelector('#pop')?.open,
        list = [...document.querySelectorAll('#pop[open] button.gold, #pop[open] button, .fl-next, .sn-main, [data-sn="same"], .fl-pick, .sf-pick, #under button, #paper button')].filter(
          (n) => n.offsetWidth && !n.disabled && !n.closest('header, footer, .fp') && (!open || n.closest('#pop')),
        )
      for (const n of [...list, document.querySelector('#caption')]) {
        n.scrollIntoView({ block: 'nearest', behavior: 'instant' })
        const r = n.getBoundingClientRect(),
          at = [r.x + r.width / 2, r.y + Math.min(r.height / 2, 40)],
          top = document.elementFromPoint(...at)
        if (top && (n.contains(top) || top.contains(n))) return at
      }
      return null
    })
    if (spot) await page.touchscreen.tap(...spot)
  }
  const { rows, still } = await page.evaluate(() => ({ rows: gone, still: live.size }))
  await context.close()
  return { name, wrong, seen: rows.length + still, bad: rows.filter((v) => !v.touched && v.ms < need(v.text, speed)) }
}

const list = await Promise.all(homes.map(watch))
await browser.close()
site.close()
let faults = 0
for (const { name, wrong, seen, bad } of list) {
  console.log(`${name}: 글 ${seen}개, 읽기 전에 사라진 글 ${bad.length}개`)
  for (const v of bad.slice(0, 8)) console.log(`  ✕ ${(v.ms / 1000).toFixed(1)}초 [${v.view} ${v.id} ${v.cls}] ${v.text.slice(0, 70)}`)
  for (const text of new Set(wrong)) console.log('  ✕ 오류 ' + text)
  if (seen < 3) stop(`${name}: 글이 거의 안 나왔다. 화면이 멈춘 것 같다.`)
  faults += bad.length + wrong.length
}
if (faults) stop(`읽기 전에 사라진 글과 오류가 ${faults}가지 있다.`)
console.log('사람 속도로 읽기: 다 읽을 수 있다')
