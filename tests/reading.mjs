// 읽기 전에 글이 사라지지 않는지, 말풍선 꼬리가 말한 사람을 가리키는지 본다.
//   node tests/reading.mjs
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

const server = await serve(),
  browser = await launch()
async function home(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width <= 810, hasTouch: width <= 810 })
  page.setDefaultTimeout(20000)
  await page.goto(server.url)
  await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
  await page.evaluate(() => {
    s = startFamily({ name: '한결', girl: 0, mom: 0 }, 20260301)
    s.board = planBoard(s, 'balance')
  })
  return page
}
// 부모가 검사를 받는 중에도 아이의 공연 표 이야기는 보인다.
// 긴 글 때문에 그림이 낮아지면 부모의 큰일 이름표가 아이 눈을 가리지 않고 위로 올라간다.
async function concert() {
  const page = await home(390, 760)
  const child = await page.evaluate(() => {
    s.turn = 70
    Object.assign(s, { 자율: 95, 신뢰: 65, dir: 'like' })
    s.affair = { id: 'sick', from: weekNo(s) - 10, last: weekNo(s) - 2, step: 1, heat: 25, peak: 60, first: 55, clues: [], used: [] }
    const q = { kind: 'story', week: 0, id: 'b-concert' }
    s.queue = [q]
    view = 'game'
    flowView()
    flowClear()
    drawAffair(true)
    const previous = $('affair').innerText
    arrive(q)
    return { previous, saved: s.unsaid?.sameWeek }
  })
  assert.match(child.previous, /10주째/)
  assert(child.saved)
  await page.evaluate(() => document.fonts.ready)
  const badge = page.locator('#affair .fl-affair')
  await page.waitForSelector('.frame[data-short-badge] .fl-affair')
  assert.match(await badge.innerText(), /11주째/)
  assert.match(await page.locator('#caption').innerText(), /표 잡은 사람 수고비/)
  const box = await badge.boundingBox(), frame = await page.locator('.frame').boundingBox()
  assert(frame.height < 210 && box.y + box.height <= frame.y + 44 && box.height >= 44, JSON.stringify({ box, frame }))
  await badge.tap()
  const sheet = page.locator('dialog[open]')
  assert.match(await sheet.innerText(), /내 재검사/)
  assert.match(await sheet.innerText(), /11주째/)
  await page.close()
}
// 앞줄에 이어 처음으로 단서가 나오는 때. 알려 주는 말이 뒤늦게 붙으면 앞줄이나 그 말이 1~2초 만에 지워졌다.
async function clue(width, height) {
  const page = await home(width, height)
  for (const order of ['뒤', '앞']) {
    const seen = await page.evaluate(async (order) => {
      localStorage.removeItem('hakbumo-clue-told')
      view = 'game'
      flowView()
      flowClear()
      s.unsaid = null
      const plain = { text: '황사 때문에 셋 다 마스크를 쓰고 나갔다.' },
        hint = { text: '친구가 두고 간 우산을 들고 뛰어갔다.', clue: true },
        lines = order === '뒤' ? [plain, hint] : [hint, plain],
        first = lines[0].text
      playScene(lines, () => {})
      const look = () => [$('caption').textContent.includes(first), !!document.querySelector('.fl-narr')]
      const before = look()
      await new Promise((ok) => setTimeout(ok, 3500))
      return { before, after: look() }
    }, order)
    assert.deepEqual(seen.after, seen.before, `${width}px, 단서가 ${order}: 누르지 않았는데 글이나 알려 주는 말이 사라졌다`)
    assert(seen.after[0], `${width}px, 단서가 ${order}: 첫 줄이 안 보인다`)
  }
  await page.close()
}
// 예전에 ‘저절로 넘기기’와 ‘아주 빠르게’를 골라 둔 사람도, 글이 나오면 누를 때까지 서 있어야 한다. 누르면 넘어간다.
async function fast(width, height) {
  const page = await home(width, height)
  await page.evaluate(() => {
    localStorage.setItem('hakbumo-tap', 'false')
    localStorage.setItem('hakbumo-speed', '3')
    view = 'game'
    flowView()
    flowClear()
    s.unsaid = null
    window['넘어감'] = 0
    playScene([{ text: '아이가 현관에서 신발을 벗다 말고 한참 서 있었다.' }], () => window['넘어감']++)
  })
  await page.waitForTimeout(5000)
  assert.equal(await page.evaluate(() => window['넘어감']), 0, `${width}px: 아주 빠르게에서 읽기 전에 글이 넘어갔다`)
  assert.equal(await page.evaluate(() => flow.speed), 3)
  await page.locator('.fl-go').click()
  await page.waitForTimeout(200)
  assert.equal(await page.evaluate(() => window['넘어감']), 1, `${width}px: 눌러도 안 넘어간다`)
  // 멈춘 자동 플레이를 꺼도 눌러서 넘어가야 한다.
  await page.evaluate(() => {
    flow.playing = false
    flowTurn()
  })
  assert.equal(await page.evaluate(() => flow.playing && !flow.held), true, '멈춘 채로 서 있다')
  await page.close()
}
// 아이가 보낸 문자는 한마디가 길수록 오래 떠 있어야 한다.
async function chat() {
  const page = await home(1280, 800)
  const long = '체육복 놓고 왔는데 지금 갖다줄 수 있어'
  const ms = await page.evaluate(async (long) => {
    view = 'game'
    flowView()
    flowClear()
    buzzbox.arrive({ id: 'x', from: s.name, turn: s.turn, week: 0, at: '오후 1:10', said: [[0, long], [0, '아니다 됐어']], sent: 2 })
    const from = performance.now(),
      words = () => document.querySelector('#buzz-note em')?.textContent
    while (words() === long && performance.now() - from < 9000) await new Promise((ok) => setTimeout(ok, 30))
    return performance.now() - from
  }, long)
  assert(ms >= long.length * 90, `${long.length}자 문자가 ${Math.round(ms)}ms 만에 바뀌었다`)
  await page.close()
}
// 계절을 정하면 짝은 왼쪽, 아이는 오른쪽에 선다. 아이 말풍선의 꼬리는 그림의 오른쪽 절반에서 아래로 나와야 한다.
async function tail(width, height) {
  const page = await home(width, height)
  await page.evaluate(() => {
    view = 'game'
    render()
  })
  for (let i = 0; i < 24 && !(await page.locator('.sn-bubble[data-pair]').count()); i++) {
    await page.evaluate((i) => {
      const seen = (q) => [...document.querySelectorAll(q)].filter((n) => n.offsetWidth && !n.disabled),
        cards = seen('.sn-row[data-open="1"] .sn-card')
      ;(cards[i % (cards.length || 1)] || seen('.sn-main')[0])?.click()
    }, i)
    await page.waitForTimeout(500)
  }
  const spot = await page.evaluate(() => {
    const n = document.querySelector('.sn-bubble[data-pair]')
    if (!n) return null
    const look = getComputedStyle(n, ':before'),
      box = n.getBoundingClientRect(),
      frame = document.querySelector('.frame').getBoundingClientRect(),
      zoom = box.width / n.offsetWidth
    return { x: (box.right - parseFloat(look.right) * zoom - frame.left) / frame.width, down: parseFloat(look.bottom) < 0 }
  })
  assert(spot, `${width}px: 아이와 짝이 대답하는 화면까지 못 갔다`)
  assert(spot.down && spot.x > 0.58 && spot.x < 0.85, `${width}px: 꼬리가 아이 쪽이 아니다 ${JSON.stringify(spot)}`)
  await page.close()
}
// 마지막 답의 끝과 ‘자세히’의 누르는 자리가 겹치면 손끝 하나로 엉뚱한 일을 고르게 된다.
async function tripChoices(width, height) {
  const page = await home(width, height)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(async () => {
    await document.fonts.ready
    s.turn = 89
    s.week = 1
    view = 'game'
    s.queue = [{ id: 'w-trip-book', kind: 'story', week: 1 }]
    storyView(s.queue[0])
  })
  await page.waitForFunction(() => flow.step !== null)
  if (await page.locator('.fl-ready').isVisible()) await page.locator('.fl-ready').tap()
  const detail = page.locator('#under .fl-detail')
  await detail.waitFor({ state: 'visible' })
  const hit = await detail.evaluate((button) => {
    const box = button.getBoundingClientRect(), last = button.previousElementSibling.getBoundingClientRect()
    return { gap: box.top - last.bottom, height: box.height, room: innerHeight - box.bottom, x: box.right - 24, y: box.bottom - 2 }
  })
  assert(hit.gap >= 0 && hit.height >= 44 && hit.room >= 0, `${width}px ${JSON.stringify(hit)}`)
  await page.touchscreen.tap(hit.x, hit.y)
  await page.waitForSelector('#book.all-marks .fl-detail')
  assert.equal(await page.evaluate(() => current(s).id), 'w-trip-book')
  await page.close()
}
// 처음 하는 집의 고민은 선택지의 실제 순서에 붙는다. 아이 반응을 알아낸 뒤에는 알게 된 것이 먼저다.
async function firstChoice(width, height) {
  const page = await home(width, height)
  await page.evaluate(async () => {
    view = 'game'
    const item = { id: 'a-materials', kind: 'story', week: 0 }
    s.queue = [item]
    storyView(item)
    await document.fonts.ready
  })
  const state = await page.evaluate(() => {
    const pick = () => flow.shown.map((p) => [p.i, topMarks(p).html.replace(/<[^>]+>/g, ' ')])
    const first = pick()
    s.known.함께 = 1
    storyView(s.queue[0])
    const known = pick()
    const item = { id: 'a-chonghoe', kind: 'story', week: 0 }
    s.queue = [item]
    storyView(item)
    const recall = document.querySelector('.fl-recall')?.textContent
    const room = []
    for (const at of ['story', 'flow']) {
      document.getElementById('book').dataset.view = at
      const cash = document.querySelector('.fp-strip .fp-purse .fp-n')
      for (const n of ['1,800만', '−3,900만', '1억 9,990만', '−1억 2,345만']) {
        cash.textContent = n
        cash.style.setProperty('--len', n.length)
        const rect = cash.getBoundingClientRect(),
          parent = cash.closest('button').getBoundingClientRect(),
          hearts = document.querySelector('.fp-strip .fp-chain').getBoundingClientRect()
        if (!rect.width || rect.right > parent.right + 0.5 || rect.left < hearts.right - 0.5) room.push([at, n])
      }
    }
    return { first: Object.fromEntries(first), known: Object.fromEntries(known), recall, room }
  })
  assert.match(state.first[2], /한 개로 뭘 만들 수 있을까/)
  assert.doesNotMatch(JSON.stringify(state.first), /망원경|쌍안경|고르면 달라지는/)
  assert.match(state.known[0], /좋아할/)
  assert.doesNotMatch(state.recall || '', /아직 적어 둔 것이 없다/)
  assert.deepEqual(state.room, [], width + 'px 가족 판 ' + JSON.stringify(state.room))
  await page.close()
}
try {
  await Promise.all([firstChoice(320, 600), firstChoice(375, 812)])
  console.log('접힌 가족 판의 하트와 잔액, 첫날 선택지와 알아낸 반응이 맞는다.')
  await concert()
  console.log('아이의 공연 표 장면에서 큰일 이름표가 위로 올라가고, 누르면 진행 상황이 열린다.')
  await Promise.all([tripChoices(320, 514), tripChoices(390, 664)])
  console.log('가족 여행에서 마지막 답을 건드리지 않고 화면 끝의 ‘자세히’를 누른다.')
  // 창마다 캐시 없이 소스를 다시 읽는다. 한꺼번에 일곱 창을 불러오면 글이 뜨기도 전에
  // 로딩 시간이 초과되므로 같은 검사의 두 화면만 짝지어 연다.
  await Promise.all([clue(390, 664), clue(1280, 800)])
  await Promise.all([fast(390, 664), fast(1280, 800)])
  await chat()
  await Promise.all([tail(1000, 657), tail(1280, 800)])
  console.log('글이 읽기 전에 사라지지 않고, 꼬리가 말한 사람을 가리킨다.')
} finally {
  await browser.close()
  server.close()
}
