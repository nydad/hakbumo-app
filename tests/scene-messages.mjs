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
    function open(id, turn, { mom = 1, girl = 0, variant = 0, answer } = {}) {
      s = startFamily({ name: girl ? '은서' : '준호', mom, girl, area: 2, diff: 0 }, 914905)
      firstSpring.openDay(s)
      firstSpring.sign(s, '하고 싶은 거')
      s.turn = turn
      s.week = 3
      s.board = planBoard(s, 'balance')
      s.faced = { [id]: variant }
      s.queue = [{ id, week: s.week, kind: 'story', shown: 1 }]
      view = 'game'
      flowClear()
      storyView(s.queue[0])
      if (answer == null) return sceneInfo()
      const result = choose(s, s.queue[0], answer)
      resultView(result)
      return { ...sceneInfo(), learned: result.learned?.text || '' }
    }
    const shots = {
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
  for (const [n, { mom, turn, place, me }] of rows.cells.entries()) {
    const i = (mom ? 0 : 2) + (turn === 110 ? 1 : 0) + (place === 'office' ? 4 : 0)
    if (n % 3 === 2) assert(!['momdad6', 'momdad7'].includes(me[0]))
    else assert.deepEqual(me, [n % 3 ? 'momdad7' : 'momdad6', i])
  }
  assert.deepEqual(r.partner.partner, ['momdad7', 1])
  assert.deepEqual(errors, [])
  console.log('통과 · 저녁 톡과 세 선택, 통화·문자·마스크·잠든 아이, 집과 회사에서 부모가 폰을 보는 그림 16칸')
} finally {
  await browser.close()
  site.close()
}
