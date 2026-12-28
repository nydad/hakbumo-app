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

  // 달마다 네 주짜리 시간표를 쓰는 집. 부탁을 살펴볼 때는 수락하지 않고, 별을 붙일 때만 저장한다.
  for (const [width, height] of [[320, 510], [360, 560], [390, 664], [412, 780]]) {
    await page.setViewportSize({ width, height })
    for (const key of ['table', 'hobby']) {
      const offer = await page.evaluate((key) => {
        for (let seed = 1; seed < 80; seed++) {
          s = startFamily({ name: '하람', mom: 1, girl: 1 }, seed)
          s.board = planBoard(s, 'balance')
          s.turn = 25
          s.week = 2
          s.queue = [{ kind: 'asks', week: 2 }]
          const rows = asks.offers(s), n = rows.findIndex((r) => r.key === key)
          if (n < 0) continue
          view = 'game'
          render()
          window.scrollTo(0, 0)
          return { n, need: rows[n].need, why: askTalk.why(s, rows[n]), goals: rows.map((r) => askTalk.goal(s, r)) }
        }
      }, key)
      assert(offer)
      const notes = page.locator('.ye-memo'), note = notes.nth(offer.n)
      // 첫눈에 읽는 것은 부탁한 사람의 말이다. 조건과 상은 눌러 본 쪽지 한 장만, 수락하기 전에.
      assert((await note.innerText()).includes(offer.why))
      assert.equal(await page.locator('.ye-fridge .ye-prize, .ye-fridge .ye-goal').count(), 0)
      assert.equal(await page.locator('.ye-memo[aria-pressed="true"]').count(), 0)
      assert(await page.locator('.ye-fridge .yr-go').isDisabled())
      assert(await page.locator('.ye-lead').isVisible())
      assert.doesNotMatch(await notes.allInnerTexts().then((a) => a.join(' ')), /싸우고 말도 안 하고|[+]\d/)
      const before = await note.boundingBox()
      for (let j = 0; j < offer.goals.length; j++) {
        await notes.nth(j).tap()
        assert.equal(await notes.nth(j).getAttribute('aria-pressed'), 'true')
        assert.equal(await page.locator('.ye-memo[aria-pressed="true"]').count(), 1)
        assert((await page.locator('.ye-tell .ye-goal').innerText()).includes(offer.goals[j]))
        assert.match(await page.locator('.ye-tell .ye-prize').innerText(), /[+]\d/)
        assert(!await page.evaluate(() => s.asks?.y === 2))
      }
      assert(Math.abs((await note.boundingBox()).y - before.y) < 4, '다른 부탁을 보는 중에 쪽지가 밀렸다')
      await note.tap()
      const tell = await page.locator('.ye-tell').innerText()
      assert(tell.includes(offer.need + '번'), tell)
      assert.match(tell, /주 2번.*한 달에 8번/)
      assert.match(tell, /2월까지.*별 없이 지키면/s)
      assert(!await page.evaluate(() => s.asks?.y === 2))
      const go = page.locator('.ye-fridge .yr-go')
      if (await page.locator('#down').isVisible()) {
        assert.match(await page.locator('#down').innerText(), /조건 확인/)
        await page.locator('#down').tap()
        await page.waitForFunction(() => $('down').hidden)
      }
      const box = await go.boundingBox()
      assert(box && box.height >= 43 && box.y + box.height <= height + 4, width + ' ' + key)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
      await go.tap()
      assert.equal(await page.evaluate(() => s.asks?.list[s.asks.star].key), key)
      assert.deepEqual(errors, [])
    }
  }
  console.log('통과 · 냉장고의 부탁은 누르면 시간표에서 세는 법과 기한이 보이고, 확인해야 별이 붙는다')

  // 이미 결정된 결과는 한 번에 펴도, 한 장씩 읽어도 같다. 작은 화면에서 앞의 대답을 다시 볼 수 있다.
  for (const [width, height, seed, quiet] of [[320, 510, 71], [390, 664, 72], [390, 664, 71, true], [1280, 800, 71]]) {
    await page.setViewportSize({ width, height })
    const ready = await page.evaluate(({ seed, quiet }) => {
      // 앞서 원서를 보려고 여덟 해를 넘긴 기록과 분리한다. 같은 아이가 간식값 문제를 겪는 날도 본다.
      put(metKey, [])
      s = startFamily({ name: '유진', mom: 0, girl: 1 }, seed)
      fastForward(s, 35)
      s.week = 3
      if (quiet) s.affair = { id: 'lend', from: weekNo(s) - 1, last: weekNo(s) - 1, step: 0, heat: 74, peak: 74 }
      s.queue = [{ kind: 'yearend', page: yearTurn.pages().indexOf('stamps'), week: s.week }]
      view = 'game'
      render()
      return s.asks.done.find((r) => r.who === 'child').ok
    }, { seed, quiet })
    const value = () => page.evaluate(() => [s.신뢰, s.열정, s.부부, s.친구, s.체력, s.askLog?.length, s.asks.done])
    const before = await value()
    const notes = page.locator('.ye-stamps .ye-card')
    assert.equal(await notes.count(), 3)
    assert.equal(ready, seed === 71)
    assert.equal(await page.locator('.ye-stamps .ye-child.open.now').count(), Number(ready && !quiet))
    if (width < 810) await page.waitForFunction(() => $('roadmap')?.getAttribute('aria-label')?.includes('초6 첫날'))
    if (!ready || quiet) {
      await notes.nth(1).tap()
      assert.equal(await page.locator('.ye-stamps .ye-card.open').count(), 1)
    }
    await page.locator('.ye-stamps .yr-go').tap()
    assert.equal(await page.locator('.ye-stamps .ye-card.open').count(), 3)
    for (const i of [0, 2, 0]) {
      await notes.nth(i).tap()
      assert(await notes.nth(i).locator('b').first().isVisible())
      assert.equal(await page.locator('.ye-stamps .ye-card.now').count(), 1)
    }
    assert.deepEqual(await value(), before)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    await page.locator('.ye-stamps .yr-go').tap()
    const k = await page.evaluate(() => s.klass)
    await page.locator('.ye-klass .yr-go').tap()
    assert.equal(await page.locator('.ye-klass .ye-card.open').count(), k.list.length)
    if (quiet) assert.doesNotMatch(await page.locator('.ye-klass .ye-cards').innerText(), /“|웃으면서/)
    await page.locator('.ye-klass .ye-card').last().tap()
    assert(await page.locator('.ye-klass .ye-card.now b').isVisible())
    assert.deepEqual(await page.evaluate(() => s.klass), k)
    assert.deepEqual(await value(), before)
    assert.deepEqual(errors, [])
  }
  console.log('통과 · 해낸 부탁을 먼저 보여 준 아이와 쪽지 세 장, 한 번에 본 반 배정, 다시 읽어도 한 번만 받는 선물')

  // 학원 줄이기 여덟 달을 못 채워 아이가 다섯 달로 고쳤다. 2월의 도장과 졸업식의 별이 같은 결과여야 한다.
  await page.setViewportSize({ width: 320, height: 568 })
  const adjusted = await page.evaluate(() => {
    s = startFamily({ name: '진서', mom: 1, girl: 0 }, 71)
    Object.assign(s, { 신뢰: 70, history: [], record: [], papers: [] })
    asks.take(s, 0, [
      { who: 'child', key: 'light', need: 8, per: 1, lv: 2 },
      { who: 'partner', key: 'us', need: 4, lv: 1 },
      { who: 'teacher', key: 'stress', need: 8, line: 60, lv: 3 },
    ])
    for (let t = 24; t <= 35; t++) {
      s.turn = t
      s.history.push({ turn: t, board: Array(7).fill(t < 31 ? 'academy:1' : 'rest'), role: 'near', cash: 80 })
      s.record.push({ turn: t, stress: 30 })
      asks.month(s)
    }
    s.week = 3
    s.queue = [{ kind: 'yearend', page: yearTurn.pages().indexOf('stamps'), week: s.week }]
    view = 'game'
    render()
    const book = document.createElement('div')
    book.innerHTML = yearTurn.years(s, { asks: asks.record(s) })
    return [s.asks.cut, book.querySelector('.ye-log p').textContent, book.querySelector('.ye-log .star.on')?.textContent]
  })
  assert.deepEqual(adjusted, [5, '부탁 3장 가운데 2장을 들어줬어요. 그중 1장은 줄인 만큼 지켰어요.', '☆'])
  const letter = page.locator('.ye-stamps .ye-child.open.now')
  assert.match(await letter.innerText(), /동그라미/)
  assert.equal(await letter.locator('.ye-seal.ye-no').count(), 0)
  await page.locator('.ye-stamps .yr-go').tap()
  assert.match(await page.locator('.ye-after').innerText(), /두 장을 해냈어요/)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  assert.deepEqual(errors, [])
  console.log('통과 · 아이와 다시 약속한 다섯 달을 지키면 2월 도장과 졸업 앨범에 함께 남는다')

  // 신뢰를 높인 보람은 수첩과 실제로 아이한테 물어봤을 때 모두 확인할 수 있다.
  for (const [width, height, trust] of [[320, 568, 38], [390, 740, 70], [1280, 800, 50], [360, 640, 39.9], [375, 667, 44.9], [390, 740, 64.9], [320, 568, 71.9], [360, 640, 72], [390, 740, 78], [390, 740, 80]]) {
    await page.setViewportSize({ width, height })
    const onHeart = await page.evaluate((n) => {
      if ($('pop').open) $('pop').close()
      flowClear()
      s = startFamily({ name: '하린', mom: 1, girl: 1 }, 697)
      view = 'game'
      Object.assign(s, { turn: 26, week: 1, 신뢰: n, 피로: n < 45 ? 74 : 34, 스트레스: 42 })
      if (n === 80) Object.assign(s, { role: 'near', dir: 'balance', 자율: 82, 부부: 79, 열정: 84, board: ['self:0', 'online:1', 'hobby:1', 'rest', 'rest', 'rest', 'rest'] })
      s.streak.close = n === 72 ? 11 : 12
      if (n === 80) s.flags.beside = { year: year(s) }
      const frame = document.createElement('div')
      frame.innerHTML = familyPanel(s)
      const hearts = [...frame.querySelectorAll('.fp-heart[data-k="신뢰"]')]
      const meter = frame.querySelector('[role=meter] .fp-heart[data-k="신뢰"]').closest('[role=meter]')
      notebook()
      return [...new Set(hearts.map((h) => h.querySelector('.fp-n').textContent)), meter.getAttribute('aria-valuenow')]
    }, trust)
    assert.deepEqual(onHeart, Array(2).fill(String(Math.floor(trust))))
    if (width <= 810) {
      const link = page.locator('.fp-page .fp-part-go').filter({ hasText: '버릇과 마음' })
      assert.match(await link.innerText(), /나랑 사이/)
      await link.tap()
    }
    const part = page.locator('.fp-part').filter({ hasText: '버릇과 마음' })
    const summary = await part.innerText()
    assert.equal(await part.locator('li .fp-n').first().innerText(), String(Math.floor(trust)))
    assert.match(summary, trust < 45 ? /꺼내기 어려워/ : trust >= 60 ? /첫사랑의 단서/ : /걱정스러운 일이/)
    assert.match(summary, /피곤함과 스트레스는 낮을수록/)
    await part.locator('summary').filter({ hasText: '아이와 가까워지면' }).tap()
    const help = await part.innerText()
    assert.match(help, /같은 시간을 공부해도/)
    assert.match(help, /72 이상으로 12주.*한 학년에 한 번/)
    assert.equal(help.includes('11주 이어졌어요'), trust === 72)
    assert.equal(help.includes('지금은 이 조건을 채웠어요'), trust === 78)
    assert.equal(help.includes('이미 아이가 먼저 나섰어요'), trust === 80)
    assert.equal(await part.locator('.fp-bond [aria-current]').innerText(), '지금 ' + (trust < 40 ? 35 : trust >= 65 ? 55 : 45) + '%')
    if (trust === 80) {
      const guidance = part.locator('details').filter({ hasText: '잘 지내는데' })
      assert.doesNotMatch(help, /인강을 합쳐/)
      await guidance.locator('summary').tap()
      assert.match(await guidance.innerText(), /혼자 공부와 인강을 합쳐/)
      assert.match(await guidance.innerText(), /쉬엄쉬엄 간다/)
      const marked = await guidance.locator('p:has(strong) b').allTextContents()
      assert.deepEqual(marked, ['나랑 사이', '스스로 하기'])
    }
    assert(await part.evaluate((node) => node.scrollWidth <= node.clientWidth + 1))
    // 같은 칸이라도 앞의 한 줄과 대답이 함께 들어갈 때와 대답만 남을 때 높이가 다르다.
    await page.evaluate(() => {
      $('pop').close()
      Object.assign(s, { board: planBoard(s, 'balance'), queue: [], omen: { id: 'lend', asked: 0, used: [] } })
      flowView()
      flowClear()
      flow.heading = ''
      showLine(signLine(s))
    })
    await page.locator('#caption .fl-ask').tap()
    const shown = await page.evaluate(() => {
      const cap = $('caption'), reply = cap.textContent
      const box = cap.getBoundingClientRect(), next = document.querySelector('.fl-go').getBoundingClientRect()
      const clue = cap.querySelector('.now .fl-clue')?.getBoundingClientRect()
      const visible = !!clue && clue.height > 0 && clue.top >= box.top && clue.bottom <= box.bottom
      const note = (trust, change, stress = 0) => {
        const next = { ...s, 신뢰: trust, 스트레스: 72 }
        const list = document.createElement('div')
        list.innerHTML = gaugeRows(next, [['신뢰', change], ['스트레스', stress]])
        return list.querySelector('.fl-gnote')?.textContent || ''
      }
      return { reply, visible, fits: cap.scrollHeight <= cap.clientHeight + 2 && box.bottom <= next.top + 1 && next.bottom <= innerHeight + 1, rose: note(48, 6), extra: note(61, 4), chance: note(65, 1), ordinary: note(64, 1), warn: note(48, 6, 9) }
    })
    assert.equal(shown.reply.includes('나를 믿고 꺼낸 얘기'), trust >= 45, shown.reply)
    assert.equal(shown.visible, trust >= 45, width + 'px ' + shown.reply)
    if (width <= 810) assert(shown.fits, width + 'px ' + shown.reply)
    assert.match(shown.rose, /속얘기/)
    assert.match(shown.extra, /한마디 더/)
    assert.match(shown.chance, /주사위/)
    assert.equal(shown.ordinary, '')
    assert.match(shown.warn, /스트레스/)
    assert.deepEqual(errors, [])
  }
  console.log('통과 · 수첩의 12주와 먼저 돕는 날, 아이에게 묻기와 작은 화면의 답, 승부수의 확률 차이와 스트레스 경고 우선')
  // 등록할 학교가 달랐던 밤은 자동 부모가 건너뛴다. 화면으로 대답하고 저장을 다시 열어 2월을 맞는다.
  await page.setViewportSize({ width: 390, height: 664 })
  await page.goto(site.url, { timeout: 90000 })
  const lastMonth = await page.evaluate(() => {
    s = startFamily({ name: '하린', mom: 1, girl: 1 }, 20260302)
    fastForward(s, 119)
    return JSON.stringify(s)
  })
  for (const [goal, trust, action, how, next] of [
    [false, 40, 0, 'gave', 'kid'],
    [false, 61.9, 1, 'yielded', 'kid'],
    [false, 62, 1, 'agreed', 'mine'],
    [false, 75, 2, 'forced', 'forced'],
    [true, 79.9, 1, 'forced', 'forced'],
    [true, 80, 1, 'agreed', 'mine'],
  ]) {
    const pair = await page.evaluate(({ lastMonth, goal, trust }) => {
      s = mendSave(JSON.parse(lastMonth))
      view = 'game'
      Object.assign(s, { turn: 119, week: 0, registered: null, offers: [3, 7], admission: '정시', outcomes: [], 신뢰: trust, queue: [] })
      const wish = currentApplicationTalk(s, true)?.id
      const score = (i) => (i === wish ? 6 : 0) + (colleges[i].field === mainTrack(s) ? 5 : 0) + colleges[i].cut * 0.1
      const [kid, mine] = [...s.offers].sort((a, b) => score(b) - score(a))
      s.goal = goal ? { id: kid } : null
      s.queue = [{ kind: 'wait', step: 'notice', regular: true, week: 0, night: { mine, step: 'ask' } }]
      render()
      return { kid, mine }
    }, { lastMonth, goal, trust })
    const press = async (i) => {
      const more = page.getByRole('button', { name: '다음', exact: true }).first()
      for (let j = 0; j < 3 && await more.isVisible(); j++) {
        await more.tap()
        await page.waitForTimeout(350)
      }
      const pick = page.locator('button.option:visible').nth(i)
      await pick.tap()
      await page.waitForTimeout(400)
    }
    await page.waitForFunction(() => s.queue[0]?.night && document.querySelectorAll('button.option').length >= 3)
    await press(action)
    const held = await page.evaluate(() => s.queue[0]?.night?.step === 'held')
    assert.equal(held, action === 1 && trust < (goal ? 80 : 62))
    if (held) await press(how === 'forced' ? 1 : 0)
    const result = await page.evaluate(() => {
      const night = s.collegeNight
      // 등록 화면을 닫고 다음 주로 넘어간다. 대학 등록 기록 외에는 다음 이야기의 번호를 쓰지 않는다.
      s = moments.mend(mendSave(JSON.parse(JSON.stringify(s))))
      s.queue = []
      for (let k = 0; k < 10 && s.turn === 119; k++) {
        const q = current(s)
        if (q?.id?.startsWith('q2-night-')) {
          const v = openStory(s, q)
          const p = v.picks.find((row) => !row.why)
          choose(s, q, p.i)
          return { night, id: q.id, text: v.text, said: p.say, kept: s.collegeNight.reply, echo: nightEcho(s, s.registered) }
        }
        if (q?.kind === 'end') break
        if (q) autoItem(s, q)
        else weekTick(s)
      }
      return { night, id: current(s)?.id }
    })
    assert.deepEqual(errors, [])
    assert.equal(result.night?.how, how)
    assert.equal(result.night.final, next === 'kid' ? pair.kid : pair.mine)
    assert.equal(result.id, 'q2-night-' + next, JSON.stringify(result))
    assert.equal(result.said, result.kept)
    assert(result.echo && !/[{}]|undefined/.test(result.text + result.echo))
  }
  console.log('통과 · 합격한 두 학교를 두고 나눈 말, 신뢰 62·80과 2월 대답, 졸업 뒤 회상')

  // 사본으로 본 계약을 실제로 눌러 저장한다. 대출이 있는 작은 화면과 현금으로 옮긴 집을 각각 비교한다.
  for (const [width, height, to, cash] of [[320, 568, 1, 2000], [390, 844, 5, 5000]]) {
    await page.setViewportSize({ width, height })
    await page.goto(site.url, { timeout: 90000 })
    const preview = await page.evaluate(({ to, cash }) => {
      s = makeFamily({ name: '윤재', area: 0, girl: 1 }, 721)
      s.turn = 65
      s.현금 = cash
      s.board = planBoard(s, 'balance')
      const item = { kind: 'story', id: 'h-big-deposit', week: 0 }
      s.queue = [item]
      choose(s, item, 1)
      s.turn++
      view = 'game'
      save()
      moveView()
      return { deal: relocation(s, to, relocation(s, to).after < 0), old: buddyName(s) }
    }, { to, cash })
    await page.locator('.yr-house[data-town="' + to + '"]').click()
    const sheet = await page.locator('.yr-deal').innerText()
    assert.match(sheet, /학교가 바뀌어요/)
    assert(sheet.replaceAll(',', '').includes(preview.deal.after + '만'), sheet)
    await page.locator('.yr-deal .yr-go').click()
    const stamp = page.getByText('도장 찍기', { exact: true })
    await stamp.waitFor()
    assert(await page.evaluate(() => s.area === 0 && read(slot).area === 0 && s.flags.bump >= s.turn))
    await stamp.click()
    await page.getByText('다 먹고 짐 풀기', { exact: true }).waitFor()
    const result = await page.evaluate(() => {
      const z = moments.mend(mendSave(read(slot))), m = monthMoney(z, true)
      return {
        area: z.area, cash: z.현금, debt: z.debt, old: previousBuddy(z), cost: m.housing,
        promised: towns[z.area][2], net: m.net, line: afterLine(z)?.text,
        wide: document.documentElement.scrollWidth > innerWidth + 1,
      }
    })
    assert.equal(result.area, to)
    assert.equal(result.cash, preview.deal.after)
    assert.equal(result.debt, preview.deal.draw)
    assert.equal(result.old, preview.old)
    assert.equal(result.cost, result.promised)
    assert.match(result.line, /옛날 집/)
    assert(!result.wide)
    const net = (result.net < 0 ? '−' : result.net > 0 ? '+' : '') + Math.abs(result.net) + '만'
    assert(sheet.replaceAll(',', '').includes('→ ' + net), sheet + ' / ' + net)
    assert.deepEqual(errors, [])
  }
  console.log('통과 · 휴대폰 이사 계약서와 도장 찍은 뒤의 대출·잔액·월세·다음 달 살림과 이전 집 이야기')

  // 대학 배치표의 농어촌 자리는 지금 사는 곳이 아니라 중1부터 살아온 기록을 따른다.
  {
    const wide = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
    wide.setDefaultTimeout(20000)
    await wide.goto(site.url)
    const seen = await wide.evaluate(() => {
      const chart = (area, now) => {
        s = startFamily({ name: '하린', mom: 1, girl: 1, area }, 20260302)
        fastForward(s, 114)
        s.area = now
        s.정보 = 70
        collegeChart()
        return [...document.querySelectorAll('.fr-all i')].filter((v) => v.innerText === '농어촌' && v.closest('li')).length
      }
      const counts = [chart(5, 5), chart(5, 0), chart(0, 5)], schools = new Set(colleges.map((c) => c.school))
      const shown = new Set([...document.querySelectorAll('.fr-all li b')].map((v) => v.innerText))
      fridgeSheet()
      const [steps, side] = ['.fr-steps', '.fr-side'].map((q) => document.querySelector(q).getBoundingClientRect())
      return { counts, missing: [...schools].filter((v) => !shown.has(v)), beside: Math.abs(steps.top - side.top) < 4 && steps.right <= side.left }
    })
    assert(seen.counts[0] > 10 && seen.counts[1] === seen.counts[0], '시골에서 여섯 해를 다니고 이사한 집에 농어촌 자리가 없다: ' + seen.counts)
    // 학과가 농어촌 자리뿐인 대학(남강대)은 못 쓰는 집에도 어디쯤인지 보이게 남는다.
    assert.equal(seen.counts[2], 1, '고3에 시골로 온 집에 농어촌 자리가 보인다')
    assert.deepEqual(seen.missing, [], '배치표에 없는 대학')
    assert(seen.beside, '넓은 화면에서 배치표가 쪽지 밑으로 밀렸다')
    await wide.close()
    console.log('통과 · 대학 배치표에 모든 대학이 있고 농어촌 자리는 살아온 기록을 따른다')
  }
} finally {
  await browser.close()
  await site.close()
}
