// 날짜·가계·지원 안내의 회귀 검사. node tests/decision-copy.mjs [화면을 저장할 폴더]
// 직접 만든 시험 상태를 쓴다. 접수 버튼을 누르기 전에 상태가 바뀌지 않는지도 확인한다.
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { launch, serve } from './browser.mjs'

const shots = process.argv[2]
if (shots) mkdirSync(shots, { recursive: true })
const server = await serve()
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(180000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => typeof view !== 'undefined' && view === 'start')
  const { money, when, fees } = await page.evaluate(() => {
    const family = () => startFamily({ name: '하람', girl: 1, mom: 0, diff: 1 }, 510007)
    const z = family(), trip = storyOf('d-lasttrip')
    const when = [
      tell(z, trip.text),
      tell(z, trip.pick[2].then),
      tell(z, storyOf('e-proof').text),
      tell(z, storyOf('e-sea-late').text),
    ]
    const money = [9, 0, -4, 13].map((want) => {
      const h = family()
      h.board = Array(7).fill('rest')
      h.salary[0] += want - monthMoney(h, true).net
      const a = forecast(h)
      return [monthMoney(h, true).net, a.net, a.warns.join(' ')]
    })
    // 첫날 잔액으로 전달되는 특강비와, 정하고 나서 내는 한정 카드 값을 각각 한 번만 센다.
    const fees = [
      [144, -31, 22], [144, -31, 0], [130, -31, 0], [131, -31, 0],
      [15, 60, 18], [4200, -22, 18], [4200, -22, 0, 'pastpaper'], [4200, -22, 0, 'market'],
    ].map(([cash, net, cost, card]) => {
      const h = family()
      h.현금 = cash
      h.board = Array(7).fill('rest')
      h.salary[0] += net - monthMoney(h, true).net
      const f = forecast(h, { 현금: cash - cost, ...onceWith(h, card) })
      if (h.현금 !== cash) throw Error('미리 보면서 돈을 썼다')
      return [f.net, f.red, f.budget]
    })
    return { money, when, fees }
  })
  assert.doesNotMatch(when[0], /내년 수능/)
  assert.match(when[1], /첫 주말.*11월 20일/)
  assert.match(when[2], /11월 20일.*22일.*이틀/)
  assert.match(when[3], /12월 25일.*11월 20일/)
  console.log('○ 고2 1월 약속과 녹음, 11월과 12월 회상')
  // 합격 직후에는 아직 등록 전이다. 여행이 '등록을 포기한 집'으로 분류되어 1월로 밀리면 안 된다.
  const trips = await page.evaluate(() => {
    const visit = (november, state) => {
      const h = startFamily({ name: '하람', girl: 1, mom: 0, diff: 0 }, 510007)
      h.현금 = 1200
      h.turn = turnOf('고2-2')
      h.week = 2
      const pick = (id, i) => {
        h.queue = [{ kind: 'story', id, week: h.week }]
        return choose(h, h.queue[0], i)
      }
      pick('d-lasttrip', 2)
      h.turn = turnOf('고3-11')
      h.week = 3
      if (!storyOf('e-proof').if(h)) throw Error('녹음이 사라졌다')
      h.picks = state === 'none' ? [] : [0, 1]
      pick('e-proof', november)
      h.turn = turnOf('고3-12')
      issueMonth(h)
      if (november !== 1) return h.queue.some((q) => q.id === 'e-sea')
      const day = h.queue.find((q) => q.id === 'e-sea')
      if (!day) throw Error('달력에 여행이 없다')
      h.offers = ['accept', 'decline', 'waiting'].includes(state) ? [0] : []
      if (state === 'junior') h.juniorBid = { year: year(h), state: 'win' }
      h.registered = null
      h.week = 3
      h.queue = [{ kind: 'wait', week: 3 }, day]
      if (state === 'waiting') {
        // 옛 버전은 등록 화면이 열릴 때 여행을 다음 해 1월로 옮겨 버렸다.
        const old = JSON.parse(JSON.stringify(h))
        old.queue.pop()
        old.due.push({ id: day.id, turn: 118, from: day.from, tries: 1 })
        const resume = (state) => mendSave(JSON.parse(JSON.stringify(state)))
        const fixed = resume(resume(old))
        if (fixed.queue.map((q) => q.id || q.kind).join() !== 'wait,e-sea' || fixed.due.some((d) => d.id === day.id))
          throw Error('옛 판의 등록 화면에 여행이 한 번만 돌아와야 한다')
        if (fixed.queue[1].from.say !== day.from.say) throw Error('11월에 한 말을 잊었다')
        const aside = { ...old, flags: { ...old.flags, separate: true } }
        for (const other of [aside, { ...old, turn: 118 }, { ...old, seen: { ...old.seen, 'e-sea': 117 } }])
          if (resume(other).queue.some((q) => q.id === day.id)) throw Error('갈 수 없는 약속이 되살아났다')
      }
      const z = mendSave(JSON.parse(JSON.stringify(h)))
      holdBack(z)
      const still = z.queue.find((q) => q.id === 'e-sea')
      if (!still || z.due.some((d) => d.id === 'e-sea')) throw Error(state + ' · 등록을 고르기도 전에 여행이 사라졌다')
      if (state !== 'waiting') z.queue.shift()
      if (state === 'accept') z.registered = 0
      holdBack(z)
      if (!z.queue.includes(still)) throw Error(state + ' · 등록이 끝난 뒤 여행이 사라졌다')
      const text = openStory(z, still).text
      z.turn++
      return { text, expired: !storyOf('e-sea').if(z) }
    }
    const versions = ['accept', 'decline', 'waiting', 'miss', 'none', 'junior']
    return { others: [0, 2].map((a) => visit(a, 'accept')), ...Object.fromEntries(versions.map((state) => [state, visit(1, state)])) }
  })
  assert.deepEqual(trips.others, [false, false])
  for (const x of [trips.accept, trips.decline, trips.waiting, trips.miss, trips.none, trips.junior]) {
    assert(x.expired)
    assert.match(x.text, /12월 25일/)
  }
  for (const x of [trips.accept, trips.junior]) assert.match(x.text, /합격자 조회/)
  for (const x of [trips.decline, trips.waiting, trips.none]) assert.doesNotMatch(x.text, /붙은 데가 없다|합격자 조회/)
  assert.match(trips.miss.text, /붙은 데가 없다/)
  assert.doesNotMatch(trips.none.text, /발표/)
  console.log('○ 고3 12월 강릉 여행과 등록 순서, 합격·포기·등록 전·미합격·미지원·전문대')
  // 검수 후보는 세 달 합계, 통합판은 큰돈과 평소의 차이를 문장으로 안내한다.
  // 한 빌드의 적자 사례는 모두 같은 방식이어야 한다. 금액 계산은 양쪽이 같다.
  const total = money[0][2].includes('세 달에 ')
  console.log(total ? '가계 · 세 달 합계형' : '가계 · 월 설명형')
  for (const [i, due] of [9, 0, -4, 13].entries()) {
    const [monthly, net, warning] = money[i]
    assert.equal(monthly, due)
    assert.equal(net, Math.round(due - 38 / 3))
    if (net >= 0) {
      assert.doesNotMatch(warning, /세 달에 .*만 원 줄어요|어버이날과 생일/)
    } else if (total) {
      assert.ok(warning.includes('어버이날과 생일 −38만'), warning)
      assert.ok(warning.includes('세 달에 ' + (38 - 3 * due) + '만 원 줄어요'), warning)
    } else {
      const plain = due > 0 ? due + '만 원 남아요' : due ? -due + '만 원' : ''
      assert.ok(warning.includes(plain) && warning.includes('38만 원') && warning.includes(38 - 3 * due + '만 원'), warning)
    }
    console.log('○ 평소', due, '월평균', net, warning)
  }
  assert.deepEqual(fees.map(([net]) => net), [-51, -44, -44, -44, 40, -41, -39, -15])
  assert.deepEqual(fees.map(([, red]) => !!red), [true, false, true, false, true, false, false, false])
  assert.match(fees[4][1], /지금 18만 원.*바로 마이너스/)
  for (const [i, total] of [[5, 122], [6, 116], [7, 44]]) {
    const f = fees[i][2]
    assert(f.short.includes(total + '만 원') && f.detail.includes(total + '만 원'))
    assert.match(f.detail, /어버이날과 생일에 38만 원/)
  }
  console.log('○ 특강비, 한정 카드, 물건을 판 돈, 잔액 0원과 고르는 순간의 마이너스')
  await page.evaluate(() => {
    const h = startFamily({ name: '하람', girl: 1, mom: 0 }, 14)
    fastForward(h, turnOf('고3-9'))
    h.papers = []
    h.flags.forgone = null
    delete h.flags.finalists
    window['원서 시험 집'] = h
    const winter = fastForward(structuredClone(h), turnOf('고3-1'), autoPolicy('balance'))
    if (!winter.sat) throw Error('정시 시험 집에 수능 성적표가 없다')
    window['정시 시험 집'] = winter
  })
  for (const [width, height] of [[1280, 800], [390, 664], [360, 560]]) {
    await page.setViewportSize({ width, height })
    for (const sample of ['면접과 논술', '서류와 논술', '면접만', '면접 탈락', '접수 뒤', '정시']) {
      const value = await page.evaluate((sample) => {
        const pick = (f) => colleges.find(f).id
        const meet = pick(hasInterview), essay = pick((c) => c.kind === '논술')
        const paper = pick((c) => c.kind === '종합' && !hasInterview(c))
        const reg = sample === '정시'
        s = structuredClone(window[reg ? '정시 시험 집' : '원서 시험 집'])
        s.offers = []
        s.junior = null
        s.juniorBid = null
        s.registered = null
        s.picks = sample === '서류와 논술' ? [paper, essay] : sample === '면접만' ? [meet] : [meet, essay]
        if (reg) {
          s.regular = ['가', '나', '다'].map((g) => pick((c) => c.group === g))
          s.flags.forgone = null
          delete s.flags.finalists
        }
        if (sample === '면접 탈락') s.flags.finalists = []
        if (sample === '접수 뒤') s.flags.practiceTurn = s.turn
        s.week = 2
        s.queue = [{ kind: reg ? 'regular' : 'apply', week: 2, step: 'send', mine: true }]
        const before = [s.현금, ...s.picks, ...s.regular]
        view = 'game'
        render()
        const root = document.getElementById('book')
        const line = [...root.querySelectorAll('.ad-small')].find((n) => /겹치면|바꿀 수 없고|접수가 모두/.test(n.textContent))
        return {
          before, after: [s.현금, ...s.picks, ...s.regular],
          text: line?.textContent,
          over: document.documentElement.scrollWidth - innerWidth,
        }
      }, sample)
      const tag = width + ' ' + sample
      assert.deepEqual(value.before, value.after, tag)
      assert.ok(value.over <= 1, tag)
      assert.ok(value.text, tag)
      // 휴대폰에서는 가족의 대사와 접수 단추가 서로 다른 장에 있다.
      // 화면을 나누기 전의 숨은 글을 읽고 통과시키지 않는다.
      if (sample === '면접과 논술' || sample === '정시') {
        const line = page.locator('#book .ad-small').filter({ hasText: value.text }).first()
        await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))))
        const next = page.getByRole('button', { name: '다음', exact: true })
        // 누른 바로 뒤에는 단추가 잠깐 잠기거나 사라진다. 조금 기다렸다가 다시 본다.
        for (let i = 0; i < 12 && !(await line.isVisible()); i++) {
          if (await next.isVisible()) await next.click()
          await page.waitForTimeout(250)
        }
        await line.waitFor({ state: 'visible', timeout: 15000 })
        const visible = await line.evaluate((n) => {
          const b = n.getBoundingClientRect()
          return b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1 &&
            n.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2))
        })
        if (shots) await page.screenshot({ path: join(shots, tag + '.png') })
        assert.ok(visible, tag + ' 안내 가림')
      }
      console.log(tag, value.text, '가로 넘침', value.over)
      if (sample === '면접과 논술') {
        assert.match(value.text, /면접과 논술이 겹치면/)
      } else assert.doesNotMatch(value.text, /겹치면/)
    }
  }
  assert.deepEqual(errors, [])
  console.log('○ 날짜 1묶음, 가계 4개, 원서 18개 확인')
} finally {
  await browser.close()
  server.close()
}
