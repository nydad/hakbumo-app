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
        // 여러 꼴로 오는 이야기는 처음 쓴 꼴을 읽는다.
        s.faced = { [id]: 0 }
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
      // 평소의 피로와 한계까지 내려가는 체력은 다르게 읽힌다. 짧은 표시와 자세히 양쪽 모두 본다.
      const readEvening = (id, energy, nerves) => {
        s = home()
        Object.assign(s, { turn: 25, 체력: energy, 예민: nerves, 현금: 1500 })
        const v = openStory(s, story(id)), titles = visible(v)
        const info = Object.fromEntries(v.picks.map((p) => [p.i, {
          hidden: topMarks(p).hid, html: topMarks(p).html,
          changes: openChips(p).map((c) => c.key),
          full: pickButton(p, () => {}, 1).split('class="fl-marks')[0],
        }]))
        return { titles, info }
      }
      const meal = readEvening('ho-w-rice', 90, 10)
      const low = readEvening('ho-w-rice', 23, 10)
      const rest = readEvening('ho-w-reasons', 90, 10)
      const tense = readEvening('ho-w-reasons', 90, 44)
      const secret = readEvening('h-secret', 90, 10)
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
      s = home()
      const signals = ['w-copy-good', 'a-materials', 'a-materials', 's-gacha'].map((id) => {
        const v = openStory(s, story(id))
        // 같은 말은 양쪽 모두에서 빠진다. 그러면 안내도 실제 물음표가 처음 보일 때까지 미룬다.
        if (id === 'w-copy-good') for (const p of v.picks) p.thought = '어떻게 받아들일까?'
        visible(v)
        const question = v.picks.some((p) => topMarks(p).html.includes('fl-tag ask'))
        return { question, text: askLine(v), memory: s.flags.askTold || '' }
      })
      // 선생님 앞에서 한 말을 듣고 고르는 장면. 자동 진행용 점수로 아이 마음이나 체력을 예고하면 안 된다.
      s = startFamily({ mom: 0, girl: 1, area: 0, name: '다은', diff: 1 }, 741209)
      Object.assign(s, { turn: 99, 체력: 32, crux: { id: 'paper', how: [1, 2, 0], step: 4, track: 0, side: 0 } })
      s.known.정보 = 1
      const form = visible(openStory(s, story('hx-paper-4')))
      s.crux.step = 5
      const last = openStory(s, story('hx-paper-5')), crossroads = visible(last)
      const costs = last.picks.map((p) => p.tolls)
      // 소설을 꺼낼 때는 반응을 따로 펼쳐 본다. 처음부터 다 아는 집이어도 간식 값과 체력 경고만 먼저 보인다.
      const inCar = (energy, knows) => {
        s = home()
        Object.assign(s, { turn: 111, 체력: energy, 현금: 1500, 신뢰: 64 })
        s.seen['v-contest'] = 97
        s.seen['v-contest-end'] = 98
        s.flags.contestKind = 0
        s.storyAnswers = { 'v-contest': { turn: 97, i: 0 } }
        if (knows) for (const key of Object.keys(tastes)) s.known[key] = likes(s, key)
        const v = openStory(s, story('u-nightcar')), marks = visible(v)
        return { marks, rows: v.picks.map((p) => [p.i, p.say, topMarks(p).hid, bareText(pickButton(p, () => {}, 1).split('class="fl-marks')[0])]) }
      }
      const eve = read('e-eve', 116), books = read('hx-paper-3', 103), grad = read('e-graduation', 119)
      return { eve, books, grad, car: inCar(90, true), carLow: inCar(22, false), form, crossroads, costs, meal, low, rest, tense, secret, signals, hidden, newTo, tired, again, bus, gacha, motto, parcel, bank, umbrella, teeth, school, stale }
    })
    const { hidden, newTo, tired, again, bus, gacha, motto, parcel, bank, umbrella, school, teeth, stale } = result
    const { meal, low, rest, tense, secret } = result
    for (const picked of [result.car, result.carLow]) {
      assert.doesNotMatch(Object.values(picked.marks).join(' '), /좋아할|싫어할|시큰둥|반응|기다려 볼까/)
      assert.match(picked.marks[1], /1만 원/)
      assert.match(picked.rows.find(([i]) => i === 2)[1], /소설 세 번/)
      assert(picked.rows.every(([, , hid]) => hid))
    }
    for (const v of [result.books, result.eve]) assert.doesNotMatch(Object.values(v).join(' '), /예민해져요|마음이 편해져요|서먹해져요|좋아할|시큰둥/)
    assert.equal(result.car.marks[2], '')
    assert.equal(result.grad[0], '')
    assert.equal(result.grad[1], '')
    assert.match(result.grad[2], /5만 원/)
    assert.match(result.car.rows.find(([i]) => i === 1)[3], /좋아한다/)
    assert.match(result.carLow.marks[1], /체력.*1만 원/)
    assert.match(result.form[2], /누구 말투로 쓰게 될까/)
    assert.doesNotMatch(Object.values(result.form).join(' '), /좋아할|싫어할|시큰둥/)
    for (const word of Object.values(result.crossroads)) {
      assert.doesNotMatch(word, /좋아할|싫어할|시큰둥/)
      assert.match(word, /내 체력.*수 있어요/)
    }
    assert.deepEqual(result.costs, [[-10, -6], [-10, -6], [-10, -6]])
    assert.match(secret.titles[0], /지켜 주면 다음에도/)
    assert.match(secret.titles[1], /내가 말한 걸 눈치채면/)
    assert.match(secret.titles[2], /내 얘기도 해 주면/)
    assert(!secret.info[0].changes.includes('부부') && !secret.info[2].changes.includes('성실'))
    assert.match(meal.titles[0], /밥 식기 전에.*2만 원/)
    assert.match(meal.titles[1], /얼굴 보며/)
    assert.match(meal.titles[2], /금방 간다는 말/)
    assert.doesNotMatch(meal.titles[1], /지쳐요|예민해져요/)
    assert(meal.info[1].hidden && meal.info[1].changes.includes('체력'))
    assert.match(low.info[1].html, /fl-tag warn.*내 체력/)
    assert.match(low.titles[0], /내 체력.*2만 원/)
    assert.match(low.info[1].full, /fl-tag warn.*내 체력이 \d+까지 떨어져요/)
    assert.doesNotMatch(meal.info[1].full, /내 체력이 \d+까지/)
    assert.match(rest.titles[0], /금요일 점심을 예약할까/)
    assert.doesNotMatch(rest.titles[0], /예민해져요/)
    assert(rest.info[0].hidden && rest.info[0].changes.includes('예민'))
    assert.match(tense.titles[0], /예민해져요/)
    const [shared, first, againHere, later] = result.signals
    assert(!shared.question && !shared.text && !shared.memory)
    assert(first.question && first.text.includes('물음표') && first.memory === 'a-materials')
    assert.deepEqual(first, againHere)
    assert(!later.text && later.memory === 'a-materials')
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
  // 실제 결과창을 연다. 일상이 꼬여도 확률과 움직인 값은 보이며, 빨간 경보가 표정을 가리지 않는다.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [id, index, turn, phrase] of [
    ['s-gacha', 0, 24, '또 개구리가 나와요'],
    ['a-chonghoe', 2, 24, '내가 총무를 맡아요'],
    ['a-graduation', 1, 47, '친구들이 이렇게 많이 와요'],
    ['a-phone', 0, 30, '탈이 나요'],
  ]) {
    const out = await page.evaluate(({ id, index, turn }) => {
      for (let k = 0; k < 64; k++) {
        s = startFamily({ mom: 1, girl: 1, area: 0, name: '하린', diff: 1 }, 20280632 + k)
        s.turn = turn
        const item = { kind: 'story', id, week: 0 }
        s.queue = [item]
        const p = openStory(s, item).picks.find((pick) => pick.i === index)
        if (!p?.slips || p.why || p.dare) continue
        const r = choose(s, item, index)
        if (!r?.slipped) continue
        const saved = JSON.parse(JSON.stringify(r))
        resultView(saved, () => {})
        return {
          before: p.slips, after: document.querySelector('.fl-cause')?.innerText,
          mood: document.querySelector('#book').dataset.mood, alarm: document.querySelector('#stamp').innerText,
          visible: document.body.innerText.includes(saved.say), cost: saved.moved.find(([key]) => key === '현금')?.[1] || 0,
        }
      }
    }, { id, index, turn })
    assert(out?.visible && out.before.includes(phrase) && out.after.includes(phrase), id + JSON.stringify(out))
    assert.equal(out.before.split('번은')[0], out.after.split('번은')[0])
    assert.equal(out.alarm, id === 'a-phone' ? '탈이 났다' : '')
    assert.equal(out.mood, id === 'a-phone' ? 'crisis' : '')
    if (id === 's-gacha') assert.equal(out.cost, 0)
    if (id === 'a-graduation') assert.equal(out.cost, -32)
  }
  console.log('○ 개구리, 학부모 총회, 졸업식 고깃값, 휴대폰 고장까지 선택 전후 확률과 경보 대조')
  // 기뻐하거나 막 울음을 그친 아이에게 '덜 통했다'는 말이 이어지지 않는다.
  // 실제 장기 마지막 판에서 변화를 펴고, 체력이 모자란 날의 경고와 비교한다.
  await page.setViewportSize({ width: 390, height: 765 })
  const ending = await page.evaluate(() => {
    put(marksKey, false)
    const game = (energy) => {
      s = startFamily({ mom: 0, girl: 1, area: 0, name: '다은', diff: 1 }, 741209)
      const item = { kind: 'story', week: 2, id: 'z2-late20-4', shown: true }
      Object.assign(s, { turn: 44, week: 2, 체력: energy, queue: [item], yarn: { id: 'late20', step: 4, how: [1, 1, 0] } })
      s.known.기다리기 = likes(s, '기다리기')
      view = 'game'
      pickStory(item, openStory(s, item), 0)
      const r = s.unread, box = document.querySelector('#under .fl-result')
      const fold = box.querySelector('.fl-rest')
      const info = { text: r.then, quiet: r.still, first: box.textContent, fold: fold?.textContent, before: !!box.querySelector('.fl-why-so, .fl-told, .fp-chips, .fl-gauges') }
      if (fold) H[fold.dataset.click]()
      return { ...info, after: box.textContent, chips: !!box.querySelector('.fp-chips') }
    }
    const story = game(85), low = game(31)
    const change = (by, moved) => {
      const r = { causes: [{ by, moved }], moved: [['신뢰', 4], ['체력', -8], ['피로', 6]] }
      put(marksKey, true)
      const [, all] = changeRows(s, r, null, false)
      return [bareText(causeRow(s, r)), bareText(all)]
    }
    return { story, low, stale: change('stale', [['신뢰', 1], ['열정', 1]]), less: change('less', [['신뢰', 4]]) }
  })
  assert.match(ending.story.text, /졌는데요/)
  assert(ending.story.quiet && !ending.story.before && ending.story.chips, JSON.stringify(ending.story))
  assert.match(ending.story.fold, /오늘 바뀐 것/)
  assert.doesNotMatch(ending.story.first, /덜 통|시큰둥|지쳤지만/)
  assert.match(ending.story.after, /체력/)
  assert.equal(ending.low.quiet, false)
  assert.match(ending.low.first, /체력|지쳤/)
  assert.equal(ending.stale[0] + ending.less[0], '')
  assert.match(ending.stale[1], /사이와 의욕이 조금 덜 올랐어요/)
  assert.match(ending.less[1], /사이가 덜 멀어졌어요/)
  console.log('○ 장기 마지막 판의 글, 펼쳐 보는 수치와 성향, 낮은 체력 대조')
  // 버린 책을 오래 마음에 담아 두었다는 말 아래에 '뒤끝이 없는 아이'를 붙이지 않는다.
  const talk = await page.evaluate(() => {
    s = startFamily({ mom: 1, girl: 0, area: 0, name: '건우', diff: 1 }, 263415)
    const item = { kind: 'story', week: 1, id: 'u-nightcar', shown: true }
    Object.assign(s, { turn: 109, week: 1, 신뢰: 61, 체력: 52, 스트레스: 55, 피로: 40, queue: [item],
      cruxes: { paper: { turn: 105, end: 'lost', track: 0, how: [2, 2, 2, 2, 2] } } })
    s.known.기다리기 = likes(s, '기다리기')
    put(marksKey, false)
    view = 'game'
    pickStory(item, openStory(s, item), 0)
    const r = s.unread, box = document.querySelector('#under .fl-result'), fold = box.querySelector('.fl-rest')
    const first = box.textContent
    if (fold) H[fold.dataset.click]()
    return { text: r.then, quiet: r.still, bond: s.신뢰, first, after: box.textContent, cause: r.causes?.some((c) => c.by === 'like') }
  })
  assert.match(talk.text, /버릴 줄/)
  assert(talk.cause && talk.bond >= 76 && talk.quiet, JSON.stringify(talk))
  assert.match(talk.first, /오늘 바뀐 것/)
  assert.doesNotMatch(talk.first, /더 잘 통|뒤끝|사이가/)
  assert.match(talk.after, /더 잘 통/)
  assert.doesNotMatch(talk.after, /뒤끝/)
  console.log('○ 차 안에서 나눈 말과 졸업식의 보상은 펼쳐 보고, 지출은 열기 전에도 보인다')
  const transfer = await page.evaluate(() => {
    const p = storyOf('w-skip-belly').pick[1]
    const why = (say) => bigForms.reason(s, { id: 'skip', turns: [{ say, n: 8 }] }, 'bad')
    return {
      picture: [p.place, p.who, p.face],
      school: endedIn('bad', 12, 'skip'), normal: endedIn('bad', 12, 'lost'),
      left: endedIn('moved', 12, 'skip'), back: endedIn('good', 12, 'skip'),
      lifted: why(p.say), other: why('다른 말'),
    }
  })
  assert.deepEqual(transfer.picture, ['gate', 'child', 'quiet'])
  assert.match(transfer.school, /배움터/)
  assert.match(transfer.normal, /막지 못/)
  assert.match(transfer.left, /이사/)
  assert.match(transfer.back, /12주/)
  assert.match(transfer.lifted, /다음 날엔 방문까지 잠갔다/)
  assert.doesNotMatch(transfer.other, /이불|잠갔다/)
  console.log('○ 배움터와 원래 반 복귀, 이사, 다른 큰일의 마무리와 등교 첫날 대조')
  // 뒷말이 가라앉지 않은 날. 아이의 말과 오래갈 영향은 남기고, 돌아보기를 펼쳐 그날의 대화를 찾는다.
  await page.setViewportSize({ width: 320, height: 568 })
  await page.evaluate(() => {
    flowClear()
    s = startFamily({ name: '하람', girl: 1, mom: 1, area: 0, diff: 1 }, 741209)
    view = 'game'
    put(marksKey, false)
    s.truths = { talk: 'heard' }
    s.flags.phone = true
    const at = (id, turn) => {
      s.turn = turn
      s.week = 1
      s.board = planBoard(s, 'balance')
      const item = { kind: 'story', id, week: 1, affair: true, shown: true }
      s.queue = [item]
      return item
    }
    choose(s, at('w-talk-open', 76), 0)
    choose(s, at('w-talk-hurt-me', 77), 2)
    const last = at('w-talk-bad', 79)
    pickStory(last, openStory(s, last), 2)
    const saved = JSON.parse(JSON.stringify(s.unread))
    resultView(saved)
  })
  const result = page.locator('#under .fl-result')
  assert.match(await result.innerText(), /복도에서 누가 소곤거리면/)
  assert.doesNotMatch(await result.innerText(), /문밖에서|하나 더 알았|제일 크게 나빠졌/)
  await result.locator('.fl-rest').click()
  assert.match(await result.locator('.fl-endwhy').innerText(), /문밖에서 그렇게 물었다/)
  assert.match(await result.locator('.fl-enddeed').innerText(), /무슨 말을 했는지/)
  assert.match(await result.locator('.fl-extra.learn').innerText(), /수첩에 적어 둔 말/)
  assert.equal(await result.locator('.fl-extra.learn:empty').count(), 0)
  const visibleNote = await result.evaluate((box) => {
    const why = box.querySelector('.fl-endwhy').getBoundingClientRect()
    return why.top >= box.parentNode.getBoundingClientRect().top && why.bottom <= box.querySelector('.fl-next').getBoundingClientRect().top
  })
  assert(visibleNote, '작은 화면에서 고정된 확인 단추가 돌아보기를 덮었다')
  console.log('○ 뒷말이 끝난 날의 마지막 대사, 저장된 선택과 수첩, 작은 휴대폰에서 펼친 글')
  await page.setViewportSize({ width: 390, height: 740 })
  // 좋아진 수치가 더 커도 돌봐야 할 곳을 먼저 알린다. 다시 들어왔을 때도 같은 신호다.
  const risk = await page.evaluate(() => {
    const open = (energy, tired) => {
      flowClear()
      s = startFamily({ mom: 1, girl: 0, area: 0, name: '건우', diff: 1 }, 263415)
      const item = { kind: 'story', week: 1, id: 'u-nightcar', shown: true }
      Object.assign(s, { turn: 109, week: 1, 신뢰: 61, 체력: energy, 스트레스: 31, 피로: tired, queue: [item] })
      s.known.기다리기 = likes(s, '기다리기')
      view = 'game'
      put(marksKey, false)
      pickStory(item, openStory(s, item), 0)
      const r = JSON.parse(JSON.stringify(s.unread))
      resultView(r)
      return [r.careKey, r.still, document.querySelector('#under .fl-big')?.textContent]
    }
    return [open(31, 40), open(60, 69)]
  })
  assert.deepEqual(risk.map((r) => r.slice(0, 2)), [['체력', false], ['피로', false]])
  assert.match(risk[0][2], /체력이 30 아래/)
  assert.match(risk[1][2], /피곤함.*70/)
  // 수첩에 아는 성향도 감정이 오가는 큰 장면에서는 ‘자세히’와 함께 펼친다.
  await page.evaluate(() => {
    flowClear()
    s = startFamily({ mom: 1, girl: 1, area: 0, name: '봄', diff: 1 }, 890632)
    const item = { kind: 'story', id: 'e-graduation', week: 0, shown: true }
    Object.assign(s, { turn: 119, week: 0, queue: [item], 현금: 1500 })
    s.known.웃기 = -1
    put(marksKey, false)
    view = 'game'
    storyView(item)
  })
  await page.waitForFunction(() => flow.step != null && document.querySelector('#under .fl-detail'))
  const notebook = await page.evaluate(() => {
    if (flow.step === 'read') storyTap(true)
    const note = document.querySelector('#under .fl-recall')
    const before = note?.getBoundingClientRect().height
    H[document.querySelector('#under .fl-detail').dataset.click]()
    return [before, note?.getBoundingClientRect().height, note?.textContent]
  })
  assert(notebook[0] === 0 && notebook[1] > 0 && /농담/.test(notebook[2]), JSON.stringify(notebook))
  console.log('○ 졸업식에서는 수첩의 성향도 자세히를 열었을 때만 표시')
  // 앞 글을 넘긴 직후에도 ‘자세히’로 내용을 읽을 수 있다. 같은 손이 답까지 고르면 안 된다.
  await page.setViewportSize({ width: 360, height: 640 })
  await page.evaluate(() => {
    s = startFamily({ mom: 1, girl: 1, area: 0, name: '하린', diff: 1 }, 20261226)
    s.turn = 25
    view = 'game'
    const item = { kind: 'story', id: 'ho-w-reasons', week: 0, shown: true }
    s.queue = [item]
    put(marksKey, false)
    storyView(item)
  })
  await page.waitForFunction(() => flow.step != null && document.querySelector('#under .fl-detail'))
  const tap = await page.evaluate(() => {
    if (flow.step === 'read') storyTap(true)
    const press = (selector) => {
      const b = document.querySelector('#under ' + selector)
      const { x, y } = b.getBoundingClientRect()
      flow.skipped = flow.tapped = performance.now()
      return b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x + 5, clientY: y + 5 }))
    }
    const allowed = press('.fl-detail i')
    const blocked = !press('.fl-pick')
    return { allowed, blocked, expanded: document.getElementById('book').classList.contains('all-marks'), waiting: current(s)?.id }
  })
  assert.deepEqual(tap, { allowed: true, blocked: true, expanded: true, waiting: 'ho-w-reasons' })
  console.log('○ 글을 막 넘겨도 자세히는 한 번에 열리고, 연달아 누른 선택은 보류')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  site.close()
}

