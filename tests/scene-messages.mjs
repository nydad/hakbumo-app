// node tests/scene-messages.mjs — 선택 화면과 결과 화면이 실제로 고른 인물 칸을 확인한다.
import assert from 'node:assert/strict'
import { launch, serve } from './browser.mjs'

function watch(file, source) {
  if (!file.endsWith('/screen/art.js')) return source
  const at = 'tableau = tableauOf(s, scene, how)'
  return source.replace(at, at + `
    window.sceneInfo = () => {
      const t = tableau, people = makeCast(t, t.facts)
      return {
        place: t.key, light: t.light, text: t.text, who: t.who,
        phone: people.filter(a => a.card?.phone).map(a => a.role),
        ...Object.fromEntries(people.filter(a => a.art.length).map(a => [a.role, a.art[0].slice(0, 2)]))
      }
    }`)
}

const site = await serve(undefined, watch), browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 764 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site.url)
  await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
  const rows = await page.evaluate(() => {
    function open(id, turn, { mom = 1, girl = 0, variant = 0, answer, shown = 1, week = 3, debt, rest, first } = {}) {
      s = startFamily({ name: girl ? '은서' : '준호', mom, girl, area: 2, diff: 0 }, 914905)
      firstSpring.openDay(s)
      firstSpring.sign(s, '하고 싶은 거')
      s.turn = turn
      s.week = week
      if (debt) s.truths = { ...s.truths, debt }
      if (rest === 'leave') s.flags.onLeave = turn + 2
      if (rest === 'sick' || rest === 'return') {
        s.flags.sickRest = true
        s.seen['w-sick-work'] = turn - (rest === 'sick' ? 1 : 2)
      }
      if (first != null) s.yarn = { id: 'petition', step: 4, how: [first, 0, 1], at: weekNo(s) - 3 }
      if (id === 'v-cold-voice') s.temper.order = false
      s.board = planBoard(s, 'balance')
      s.faced = { [id]: variant }
      s.queue = [{ id, week: s.week, kind: 'story', shown }]
      view = 'game'
      flowClear()
      storyView(s.queue[0])
      if (answer == null) return sceneInfo()
      const result = choose(s, s.queue[0], answer)
      resultView(result)
      return { ...sceneInfo(), learned: result.learned?.text || '' }
    }
    function paper(near = false, turn = s.turn) {
      const pen = document.createElement('canvas').getContext('2d'), written = []
      pen.fillText = (value) => written.push(value)
      homeShelf.stage(pen, { s, spot: { key: 'fridge', sheet: 'moments', cell: 8 }, unit: 1, near, turn })
      return written.join(' ')
    }
    function notice(first, mom) {
      const shot = open('z2-petition-4', 32, { answer: 0, first, mom })
      const now = paper(), front = paper(true), past = paper(false, s.turn - 1)
      s = mendSave(JSON.parse(JSON.stringify(s)))
      return { ...shot, now, front, past, restored: paper() }
    }
    const shots = {
      notices: [notice(0, 0), notice(1, 1), notice(1, 0), notice(2, 0)],
      citrus: open('z2-petition-4', 32, { first: 1, answer: 2 }),
      noPaper: paper(),
      sheetBefore: open('z2-petition-1', 31),
      leaveCalls: ['leave', 'sick', 'return', null].map((rest) => open('z2-petition-2', 31, { rest })),
      skip: open('w-skip-call', 55, { rest: 'leave' }),
      punch: open('w-punch-open', 55, { rest: 'leave', answer: 2 }),
      rice: open('ho-w-rice', 25),
      cab: open('ho-w-rice', 25, { answer: 0 }),
      video: open('ho-w-rice', 25, { answer: 1 }),
      late: open('ho-w-rice', 25, { answer: 2 }),
      clinic: open('b-flu5', 51, { girl: 1 }),
      danger: open('b-iron', 53, { mom: 0 }),
      scam: open('b-phish', 55, { mom: 0 }),
      voice: open('w-voice-open', 42, { mom: 0 }),
      mixed: open('a-skip', 26, { girl: 1 }),
      store: open('a-assign', 47, { variant: 1 }),
      echo: open('h-echo', 65),
      gone: open('a-quit-call', 37),
      police: open('c-scooter', 73, { girl: 1 }),
      replied: open('f-approval', 53, { mom: 0, answer: 0 }),
      note: open('f-approval', 53, { mom: 0, answer: 1 }),
      report: open('hx-report-3', 90, { mom: 0, answer: 1 }),
      snack: open('w-rival-hurt-me', 112, { answer: 1 }),
      sleeping: open('d-stream-sleep', 101),
      diary: open('a-vacation-end', 29, { girl: 1, week: 2, answer: 0 }),
      teacher: open('a-vacation-end', 29, { girl: 1, week: 2, answer: 1 }),
      neighbor: open('a-ramen', 33, { mom: 0 }),
      noodle: open('a-ramen', 33, { mom: 0, answer: 0 }),
      neighborMom: open('a-ramen', 33, { mom: 0, answer: 1 }),
      essay: open('a-essay', 32, { mom: 0, girl: 1, answer: 0 }),
      hero: open('f-latecomer', 76),
      knock: open('f-latecomer', 76, { answer: 2 }),
      ran: [0, 1].map((shown) => open('b-run', 53, { week: 0, shown })),
      talkCall: [0, 1].map((shown) => open('w-talk-hurt-you', 54, { mom: 0, shown })),
      workCall: open('w-sick-work', 86, { mom: 0 }),
      winter: [0, 1].map((answer) => open('d-lasttrip', 107, { answer })),
      replay: [open('e-proof', 116), open('e-proof', 116, { answer: 1 })],
      coast: ['e-sea', 'e-sea-late'].map((id) => [1, 2].map((answer) => open(id, 117, { answer }))),
      seaCall: open('e-proof', 116, { answer: 2 }),
      passedPhone: open('e-snore', 123, { answer: 0 }),
      talk: open('w-talk-hurt-you', 54, { mom: 0, answer: 1 }),
      other: open('w-insult-hurt-you', 55, { girl: 1 }),
      counsel: open('w-insult-hurt-you', 55, { girl: 1, answer: 1 }),
      loan: open('w-lend-class', 54, { answer: 1 }),
      debt: ['coin', 'kin', 'wage'].map((debt) => open('w-debt-kid', 98, { girl: 1, answer: 2, debt })),
      bank: open('w-fee-phone', 108, { mom: 0, answer: 0 }),
      evening: open('w-fee-phone', 108, { mom: 0, answer: 2 }),
      pay: open('h-broke', 54, { week: 0, mom: 0 }),
      glasses: open('b-glasses', 55, { mom: 0, girl: 1, answer: 0 }),
      exam: open('c-flu', 81, { mom: 0, girl: 1, answer: 0, week: 1 }),
      cold: open('v-cold-voice', 114),
      visit: open('v-cold-voice', 114, { answer: 2 }),
    }
    // 날짜와 어른만 바꾸고 같은 거실에서 같은 표정으로 문자와 통화를 번갈아 그린다.
    const cells = []
    for (const mom of [1, 0]) {
      s = startFamily({ name: '연우', mom, girl: 1 }, 318)
      for (const turn of [25, 110]) {
        s.turn = turn
        for (const place of ['living', 'office']) {
          // 휴대폰을 크게 찍는 무작위 구도는 빼고, 사람이 보이는 구도에서 비교한다.
          const beat = { place, tag: place === 'office' ? '회사' : '거실', who: 'meOnly', run: 'phone' }
          for (const text of ['모르는 번호로 문자가 왔다.', '‘오늘 탕수육 나옴.’ 연우한테서 카톡이 왔다.', '선생님이 전화하셨다.']) {
            runScene({ ...beat, text })
            cells.push({ mom, turn, place, ...sceneInfo() })
          }
        }
      }
    }
    runScene({ place: 'living', who: 'couple', run: 'phone', text: '아내가 카드값이 줄었다고 문자를 보여 줬다. 같이 좋아했는데 다시 보니 지난달 문자였다.', tag: '거실' })
    shots.partner = sceneInfo()
    // 같은 집, 같은 냉장고, 같은 표정으로 결과만 바뀌어도 무대에 새 글씨가 찍혀야 한다.
    const stage = document.querySelector('#stage').getContext('2d')
    const write = stage.fillText.bind(stage)
    stage.fillText = (value, ...args) => {
      if (value === '☆' || value === '지각!') window.ink = value
      write(value, ...args)
    }
    window.postNotice = (first) => open('z2-petition-4', 32, { first, answer: 0 })
    return { shots, cells }
  })
  const r = rows.shots
  assert.match(r.rice.text, /톡이 열한 통/)
  assert.deepEqual(r.rice.me, ['momdad7', 4])
  assert.deepEqual(r.rice.phone, [])
  assert.deepEqual([r.cab.place, r.cab.child, r.cab.learned], ['kitchenNight', ['asleep', 4], ''])
  assert.deepEqual([r.video.me, r.video.place, r.video.light], [['momdad7', 4], 'office', 'night'])
  assert.match(r.video.learned, /엄마랑 같이/)
  assert.deepEqual([r.late.me, r.late.place, r.late.learned], [['momdad6', 0], 'kitchenNight', ''])
  assert.deepEqual([r.clinic.me, r.clinic.child], [['momdad6', 0], ['masked', 1]])
  for (const urgent of [r.danger, r.scam]) {
    assert.deepEqual(urgent.me, ['momdad6', 6])
    assert.deepEqual(urgent.phone, [])
  }
  assert.equal(r.voice.me[0], 'momdad5')
  assert.equal(r.voice.phone.length, 1)
  assert.match(r.mixed.text, /문자/)
  assert.equal(r.mixed.me[0], 'momdad5')
  assert.deepEqual(r.mixed.phone, ['child'])
  assert.deepEqual(r.store.me, ['momdad3', 4])
  for (const after of [r.echo, r.gone, r.police]) assert.deepEqual(after.phone, [])
  assert.deepEqual([r.replied.me, r.note.me], [['momdad6', 2], ['momdad4', 2]])
  for (const morning of [r.replied, r.note]) assert.deepEqual([morning.place, morning.light, morning.who], ['kitchen', 'day', 'meOnly'])
  assert.deepEqual([r.report.place, r.report.light, r.report.who], ['room', 'night', 'me'])
  assert.deepEqual([r.snack.place, r.snack.light, r.snack.who], ['kitchenNight', 'night', 'me'])
  assert.deepEqual(r.sleeping.child, ['asleep', 6])
  assert.deepEqual([r.diary.place, r.diary.light, r.diary.child[0]], ['desk', 'night', 'asleep'])
  assert.deepEqual([r.teacher.place, r.teacher.light, r.teacher.who], ['classroom', 'day', 'teacher'])
  assert.deepEqual([r.essay.place, r.essay.light], ['desk', 'night'])
  // 편의점에 있던 아이와 데리러 온 엄마는 모두 옆집 식구다.
  for (const x of [r.neighbor, r.noodle, r.neighborMom]) {
    assert.equal(x.light, 'night')
    assert(!x.child && x.rival)
    assert.deepEqual(x.rival, r.neighbor.rival)
  }
  assert(r.neighbor.me && r.noodle.me && r.neighborMom.moms && !r.neighborMom.me)
  assert.equal(r.hero.phone.length, 1)
  assert.equal(r.hero.me[0], 'worried')
  assert.deepEqual([r.knock.place, r.knock.who, r.knock.phone], ['shutDoor', 'meOnly', []])
  for (const x of r.ran) {
    assert.deepEqual(x.phone, ['grandma'])
    assert.equal(x.me[0], 'worried')
    assert.equal(x.partner[0], 'momdad1')
  }
  for (const x of [r.loan, r.other]) assert.equal(x.me[0], 'momdad6')
  for (const x of [...r.talkCall, r.workCall]) assert.equal(x.me[0], 'worried')
  assert.equal(r.workCall.partner[0], 'momdad1')
  assert.deepEqual(r.leaveCalls.map((x) => x.place), ['living', 'living', 'office', 'office'])
  assert.deepEqual([r.skip.place, r.punch.place], ['living', 'living'])
  assert.doesNotMatch(r.skip.text, /출근/)
  assert.equal(r.sheetBefore.place, 'kitchenNight')
  assert(r.sheetBefore.me && r.sheetBefore.child)
  for (const [i, x] of r.notices.entries()) {
    assert.equal(x.place, 'fridge')
    assert.match(x.now, [/똥.*☆/, /화장실 아님 엄마가 시킴/, /화장실 아님 아빠가 시킴/, /지각!/][i])
    assert.match(x.text, [/별을 그렸다/, /엄마가 시킴/, /아빠가 시킴/, /지각!/][i])
    assert.equal(x.restored, x.now)
    assert.deepEqual([x.learned, x.past, x.front], ['', '', ''])
  }
  assert.deepEqual([r.noPaper, r.citrus.learned], ['', ''])
  for (const day of r.winter) assert.equal(day.place, 'beach')
  assert.deepEqual(r.replay[0].child, r.replay[1].child)
  assert.match(r.replay[1].text, /12월 25일.*강릉/)
  for (const [meal, waves] of r.coast) {
    assert.match(meal.text, /두 그릇/)
    assert.equal(meal.place, 'places:4') // 순두부집으로 바뀐 그림, 분식집 기본값과 구분한다.
    assert.equal(waves.place, 'beach')
    assert.doesNotMatch(waves.text, /앉아/)
    assert.match(waves.text, /녹음/)
  }
  assert.deepEqual([r.seaCall.place, r.seaCall.light, r.seaCall.me[0]], ['living', 'night', 'momdad7'])
  assert.match(r.seaCall.text, /셋이 온 거지.*녹음 지운다/)
  assert.equal(r.seaCall.learned, '')
  // 아이와 얘기하다가 짝에게 넘긴 수화기까지 내가 계속 들고 있으면 안 된다.
  assert.equal(r.passedPhone.partner[0], 'momdad3')
  assert.equal(r.talk.place, 'snack')
  assert.equal(r.counsel.place, 'counsel')
  for (const x of [r.talk, r.counsel]) assert(x.child && x.friend && !x.me && !x.phone.length)
  for (const [i, x] of r.debt.entries()) {
    assert.match(x.text, [/코인/, /사촌/, /월급/][i])
    assert.deepEqual([x.place, x.light, x.who], ['living', 'night', 'partner'])
    assert(x.child && x.partner && !x.me)
  }
  for (const x of [r.diary, r.talk, r.counsel, ...r.debt, r.glasses]) assert.equal(x.learned, '')
  assert.deepEqual([r.pay.place, r.pay.light, r.pay.who], ['kitchen', 'day', 'couple'])
  assert.deepEqual([r.bank.place, r.bank.me[0]], ['bank', 'momdad1'])
  assert.deepEqual([r.evening.who, r.evening.light, r.evening.phone], ['couple', 'night', []])
  assert.deepEqual(r.cold.phone, ['child'])
  assert.equal(r.cold.me[0], 'worried')
  assert.equal(r.exam.child[0], 'masked')
  assert.equal(r.visit.child[0], 'masked')
  for (const [n, { mom, turn, place, me }] of rows.cells.entries()) {
    const i = (mom ? 0 : 2) + (turn === 110 ? 1 : 0) + (place === 'office' ? 4 : 0)
    if (n % 3 === 2) assert(!['momdad6', 'momdad7'].includes(me[0]))
    else assert.deepEqual(me, [n % 3 ? 'momdad7' : 'momdad6', i])
  }
  assert.deepEqual(r.partner.partner, ['momdad7', 1])
  await page.evaluate(() => postNotice(2))
  await page.waitForFunction(() => window.ink === '지각!')
  await page.evaluate(() => postNotice(0))
  await page.waitForFunction(() => window.ink === '☆')
  // 7월 전단지 위, 같은 종류의 여행이어도 지난 사진마다 다녀온 곳이 달라야 한다.
  await page.setViewportSize({ width: 1360, height: 860 })
  const wall = await page.evaluate(() => {
    flowClear()
    s = startFamily({ name: '시우', mom: 1, girl: 0, area: 2 }, 20296623)
    for (const turn of [29, 41, 53]) {
      s.turn = turn
      s.week = 1
      s.board = planBoard(s, 'balance')
      s.holidayHistory.push({ turn: turn - 1, kind: 4 })
      s.holiday = { kind: 4, turn, title: vacationTypes[4].title, text: '출발' }
      s.queue = [{ id: 'w-trip-rain', week: 1, kind: 'story' }]
      choose(s, s.queue[0], turn === 53 ? 0 : 2)
      if (turn === 41) playDays.autoDay(s, 'summer')
      else endHoliday(s)
    }
    s = mendSave(JSON.parse(JSON.stringify(s)))
    s.turn = 64
    s.week = 3
    s.holiday = null
    s.queue = [{ kind: 'holiday', week: 3 }]
    holidayView(s.queue[0])
    return [...document.querySelectorAll('.yr-past .photo')].map((x) => [x.getAttribute('aria-label'), !!x.querySelector('canvas')])
  })
  assert.deepEqual(wall, [['우리 집 욕실', false], ['아파트 놀이터', true], ['비 오는 바닷가', false]])
  // 초5에 골랐던 전단지를 초6에 다시 떼도 중학생으로 건너뛰지 않는다.
  const summer = await page.evaluate(() => {
    function repeat(seed, i, hush = false) {
      s = makeFamily({ name: '하린', mom: 1, girl: 1, area: 2, diff: 1 }, seed)
      const leave = (turn) => {
        const item = { kind: 'holiday', week: 3 }
        Object.assign(s, { turn, week: 3, 현금: 640, queue: [item] })
        const day = takeHoliday(s, i)
        if (!day) throw new Error('방학에 없는 활동 ' + seed + '/' + i)
        item.taken = { i, ...day }
        s = mendSave(JSON.parse(JSON.stringify(s)))
        holidayView(s.queue[0])
        const said = document.querySelector('.yr-bye q').textContent
        s.turn++
        s.queue = [{ kind: 'summer', watched: true, week: 3 }]
        summerView(s.queue[0])
        return [said, $('caption').textContent, s.album.at(-1).place]
      }
      if (hush) s.affair = { id: 'left', step: 1, how: [0] }
      const first = leave(28)
      s.affair = null
      return [first, leave(40)]
    }
    function trip(id, pick, old) {
      s = startFamily({ name: '시우', mom: 1, girl: 0, area: 2 }, 20296623)
      Object.assign(s, { turn: 29, week: 1, holiday: { kind: 4, turn: 29, title: vacationTypes[4].title, text: '출발' } })
      s.board = planBoard(s, 'balance')
      if (id === 'two') s.flags.separate = true
      s.queue = [{ id: 'w-trip-' + id, week: 1, kind: 'story' }]
      choose(s, s.queue[0], pick)
      if (old) delete s.holiday.tripScene.pick
      delete s.flags.separate
      s = mendSave(JSON.parse(JSON.stringify(s)))
      s.week = 3
      s.queue = [{ kind: 'summer', week: 3 }]
      summerView(s.queue[0])
      return [sceneInfo().who, $('caption').querySelector('p').textContent, s.album.at(-1).who]
    }
    return {
      camp: repeat(1, 1), rest: repeat(2, 0), quiet: repeat(2, 0, true),
      two: [0, 1, 2].map((n) => trip('two', n)), old: trip('two', 0, true),
      rain: [0, 1, 2].map((n) => trip('rain', n)),
    }
  })
  assert.match(summer.camp[0][0], /준비물/)
  assert.match(summer.camp[1][0], /올해도 제이.*작년 선생님/)
  assert.doesNotMatch(summer.camp[1][0], /중학생/)
  assert.match(summer.camp[1][1], /하이, 제이/)
  assert.equal(summer.camp[1][2], 'gym')
  assert.match(summer.rest[0][0], /천 원/)
  assert.match(summer.rest[1][0], /이천 원/)
  assert.doesNotMatch(summer.quiet[1][0], /물가|이천 원/)
  for (const [n, [who, text, album]] of summer.two.entries()) {
    assert.equal(who, 'me')
    assert.equal(album, who)
    assert.match(text, [/모자/, /파도 소리/, /베개/][n])
    assert.match(summer.rain[n][1], [/비옷/, /보드게임/, /욕실/][n])
  }
  assert.doesNotMatch(summer.old[1], /모자|파도 소리|베개/)
  console.log('통과 · 두 해 연속 고른 방학, 따돌림을 겪은 여름, 화해한 뒤에 돌아본 둘만의 여행, 비 오는 날 세 가지와 예전 저장')
  // 긴 이름과 긴 잔액이 겹쳤을 때도 세 번째 가격표가 화면 아래로 밀리지 않는다.
  for (const [width, height] of [[320, 568], [360, 800], [390, 765], [412, 780]]) {
    await page.setViewportSize({ width, height })
    const fit = await page.evaluate(async () => {
      await document.fonts.ready
      return [0, 15835].every((cash) => {
        s = startFamily({ name: '아름드리', mom: 1, girl: 1, diff: 1, area: 0 }, 648183)
        Object.assign(s, { turn: 40, week: 3, 현금: cash, queue: [{ kind: 'holiday', week: 3 }], holidayHistory: [{ kind: 4, turn: 28 }] })
        holidayView(s.queue[0])
        const cards = [...document.querySelectorAll('.yr-flyer')]
        return cards.length === 3 && cards.every((card) => {
          const again = card.querySelector('.yr-again')
          const price = card.querySelector('.yr-cost')
          return price.offsetHeight && card.getBoundingClientRect().bottom <= innerHeight + 1 &&
            (!again || again.getBoundingClientRect().right < card.querySelector('.yr-body').getBoundingClientRect().left) &&
            (!card.disabled || card.querySelector('.yr-yes').offsetHeight)
        })
      })
    })
    assert(fit, width + '×' + height + ' 방학 전단지')
  }
  console.log('통과 · 작은 휴대폰에서도 방학 비용과 고르지 못하는 까닭, 작년의 기억이 보인다')
  assert.deepEqual(errors, [])
  console.log('통과 · 지난여름 사진 세 장, 서명지에 남은 선택과 이어하기, 휴직과 복직, 저녁 톡, 이웃집과 우리 집, 통화와 문자, 마스크, 부모가 폰을 보는 그림 16칸')
} finally {
  await browser.close()
  site.close()
}
