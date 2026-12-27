// 새 집을 고르는 동안 빈 그림이 없는지 본다. 저장이 없는 기기, 키우던 집이 있는 기기, 졸업한 집이 있는 기기는
// 받아 두는 그림이 서로 다르다. 그림을 받다가 한 번 끊긴 기기도 본다.
//   node tests/pictures.mjs [빌드한 게임 폴더] [--url 주소] [--part 1/2]
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'
import { engine as e } from './engine.mjs'
import { ready } from './graduates.mjs'
const value = (name) => { const i = process.argv.indexOf(name); return i < 0 ? '' : process.argv[i + 1] || '' }
const asked = value('--part') || '1/1',
  [part, parts] = asked.split('/').map(Number)
assert(/^\d+\/\d+$/.test(asked) && part >= 1 && part <= parts, '--part 는 1/2 처럼 적는다: ' + asked)
const folder = process.argv[2]?.startsWith('--') ? undefined : process.argv[2],
  server = value('--url') ? { url: value('--url'), close() {} } : await serve(folder),
  browser = await launch()
const grown = ready({}, { round: 1 }, { name: '서윤', girl: 1, mom: 1, diff: 1 })
grown.end = { ...e.epilogue(grown, 3), runId: 'test-1', round: 1 }
const going = e.startFamily({ name: '하린', girl: 1, mom: 1, diff: 1, area: 0 }, 20260302)
e.fastForward(going, 40)
const homes = [['저장이 없는 기기', null], ['키우던 집이 있는 기기', going], ['졸업한 집이 있는 기기', grown], ['그림이 한 번 끊긴 기기', going, true]]
// 보이는 그림판 가운데 아무것도 안 그렸거나 한 가지 색으로만 칠한 것과, 못 받은 사진
const blanks = () => {
  const found = []
  for (const c of document.querySelectorAll('.st canvas')) {
    const box = c.getBoundingClientRect()
    if (box.width < 40 || box.height < 30 || !c.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const name = c.className || c.parentElement.className || c.parentElement.parentElement.className
    const d = c.width && c.height ? c.getContext('2d').getImageData(0, 0, c.width, c.height).data : []
    let inked = 0
    const tones = new Set()
    for (let i = 0; i < d.length; i += 4 * 7) if (d[i + 3] > 40) { inked++; if (tones.size < 9) tones.add((d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3)) }
    if (inked < 12 || tones.size < 3) found.push(name + ' ' + Math.round(box.width) + 'x' + Math.round(box.height))
  }
  for (const p of document.querySelectorAll('.st img')) if (p.checkVisibility() && p.getBoundingClientRect().width > 40 && p.complete && !p.naturalWidth) found.push('사진 ' + p.src.slice(-40))
  return found
}
async function visit([label, house, broken], [width, height]) {
  const phone = width < 700,
    page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' }),
    errors = [],
    cut = new Set()
  page.setDefaultTimeout(15000)
  page.on('pageerror', (err) => errors.push(err.message))
  const press = async (selector, text = /./) => {
    const el = page.locator(selector).filter({ hasText: text }).first()
    await page.waitForTimeout(325)
    await el.scrollIntoViewIfNeeded()
    if (phone) await el.tap()
    else await el.click()
  }
  // 그림이 늦게 오는 것은 괜찮다. 끝내 안 오는 것을 찾는다.
  const full = async (where) => {
    let left = []
    for (let i = 0; i < 48; i++) {
      left = await page.evaluate(blanks)
      if (!left.length) return
      await page.waitForTimeout(250)
    }
    assert.fail(`${label} ${width}px ${where} 화면에 빈 그림: ${left.join(', ')}`)
  }
  try {
    await page.goto(server.url)
    await page.waitForSelector('.st-title')
    if (house) {
      await page.evaluate((z) => { put(slot, z); if (z.end) put(archiveKey, [z.end]) }, house)
      if (broken)
        await page.route(/(family|town|rooms|regions)[-\w]*\.webp/, (r) => {
          const name = r.request().url().split('/').pop()
          if (cut.has(name)) return r.continue()
          cut.add(name)
          return r.abort()
        })
      await page.reload()
      await page.waitForSelector('.st-title')
    }
    await full('첫')
    await press('.st-menu button, .st-title button', house?.end ? /새로운 집/ : house ? /^\s*처음부터/ : /./)
    await page.waitForSelector('.st-book input')
    await full('이름 짓는')
    for (const [key, v] of [['mom', 0], ['girl', 0], ['mom', 1]]) {
      await press(`[data-${key}="${v}"]`)
      await full(`이름 짓는(${key} ${v})`)
    }
    await press('.st-make[data-step="0"] .st-next')
    await page.waitForSelector('.st-home')
    await full('집 고르는')
    await press('.st-make[data-step="1"] .st-next')
    await page.waitForSelector('.st-pin')
    await full('동네 고르는')
    for (const town of [5, 11, 12, 13, 14]) {
      await page.locator(`.st-pin[data-town="${town}"]`).evaluate((b) => b.click())
      await full('동네 고르는(' + town + '번)')
    }
    await press('.st-make[data-step="2"] .st-next')
    await page.waitForTimeout(500)
    await full('맞바꾸는')
    assert.deepEqual(errors, [])
    if (broken) assert(cut.size >= 3, '끊어 본 그림이 ' + cut.size + '장뿐이다')
    console.log(`${label} ${width}px 빈 그림 없음`)
  } finally {
    await page.close()
  }
}
let bad = 0
try {
  const jobs = homes.flatMap((home) => [[390, 664], [1280, 800]].map((size) => [home, size]))
  for (const [i, job] of jobs.entries()) if (i % parts === part - 1) await visit(...job).catch((err) => { bad++; console.error('✕ ' + err.message.split('\n')[0]) })
} finally {
  await browser.close()
  server.close()
}
if (bad) process.exitCode = 1
