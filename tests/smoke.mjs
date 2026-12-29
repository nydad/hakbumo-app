// 처음 온 사람처럼 게임을 켜서 몇 달을 살아 본다. 게임 규칙은 모르고, 눈에 보이는 단추만 누른다.
//   node tests/smoke.mjs [달 수=12]
//     --from 고3-6    시작 화면을 건너뛰고 그달부터. 그 앞은 셈으로만 빨리 지나간다. 재수-3 처럼 재수도 된다
//     --only 휴대폰   하나만. 보통은 PC와 휴대폰을 나란히 돌린다
//     --size 낮은PC   PC 와 휴대폰 대신 이 크기로. 낮은PC, 큰PC, 작은휴대폰, 안드로이드휴대폰, 홈화면휴대폰,
//                     폴드가로태블릿, 폴드세로태블릿, 네모폴드태블릿, 네모폴드세로태블릿, 태블릿
//     --seconds 55    이만큼 지나면 간 데까지만 보고 끝낸다
//     --expect 졸업   졸업하지 못하면 실패한다. '진행'은 처음 정한 달 수를 다 채워야 한다
//     --seed 3        다른 집, 다른 손버릇으로. 홀수는 졸업하고 짝수는 재수한다
//     --end 전문대    마지막 가족회의에서 갈 길. 대학, 재수, 전문대, 다른길. '빈손'이면 낸 원서의 점수를 모두 0으로 바꿔
//                     한 군데도 못 붙은 집으로 끝까지 간다. --from 고3-9 와 같이 쓴다
//     --built         빌드한 결과물로. 내용 보안 규칙까지 함께 본다
//     --url 주소      이미 떠 있는 게임으로
//     --shots 폴더    지나가는 화면을 찍어 둔다
//     --steps         수능과 추가 합격 발표에서 처음 도착한 단계와 걸린 시간을 적는다
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from '../build/web.mjs'
import { clockwork, hurry, launch, others, player, serve, watch } from './browser.mjs'
import { countArg, stop } from './kit.mjs'

const has = (flag) => process.argv.includes(flag),
  after = (flag) => (has(flag) ? process.argv[process.argv.indexOf(flag) + 1] || '' : '')
const months = countArg(12),
  from = after('--from'),
  seed = Number(after('--seed')) || 1,
  way = after('--end') || (Number(after('--seed')) % 2 === 0 && has('--seed') ? '재수' : '대학'),
  expect = after('--expect'),
  began = Date.now(),
  limit = (Number(after('--seconds')) || 55) * 1000,
  shots = after('--shots') && resolve(after('--shots'))
if (has('--expect') && !['졸업', '진행'].includes(expect)) stop('--expect 뒤에는 졸업 또는 진행을 적는다.')

// 띄울 폴더를 정한다. 빌드한 것으로 볼 때는 임시 폴더에 만들고 끝나면 지운다.
const temp = join(tmpdir(), 'hakbumo-smoke-' + process.pid)
async function open() {
  if (after('--url')) return { url: after('--url'), blanks: new Set(), close() {} }
  if (!has('--built')) return serve()
  build({ out: temp })
  return serve(temp)
}

// 지금 어디에 서 있는지. 이 시험이 게임 안에서 들여다보는 곳은 여기와 flow 뿐이다.
const stand = (page) =>
  page.evaluate(() => {
    if (!s) return { view, turn: -1 }
    const item = current(s)
    let act = item?.kind === 'exam' ? item.day?.at : null
    if (item?.kind === 'wait') {
      act = item.step || 'notice'
      if (act === 'notice' && item.night) act += '/' + item.night.step
      if (act === 'notice' && item.picked) act += '/picked'
      if (act === 'count') act += '/' + (item.day || 0)
      if (act === 'last') act += '/' + item.n + '/' + item.mode + (item.again ? '/again' : '')
    }
    return {
      view,
      turn: s.turn,
      week: s.week,
      left: s.queue.length,
      kind: item?.kind || '',
      id: item?.id || '',
      act,
      stamp: stamp(s),
      end: !!s.end,
      // 누르기를 기다리며 서 있나
      gate: !!flow.gate,
      line: document.querySelector('.fl-lines')?.textContent || '',
    }
  })
const listOf = async (p) => (await p.buttons()).map((b) => `'${b.text.slice(0, 16)}'`).join(' ') || '없음'

// 시작 화면에서 이름을 짓고 첫날까지 간다.
async function begin(w, p) {
  const { page } = w
  await w.inspect()
  await w.shoot('시작')
  const start = page.getByRole('button', { name: /처음부터|새로 시작|새 가족/ }).first()
  if (!(await start.isVisible().catch(() => false))) return w.wrong('시작 화면에 새로 시작하는 단추가 없다. 보이는 단추: ' + (await listOf(p)))
  await start.click()
  // 화면이 덮였다가 걷히고 나서야 이름 칸이 나온다. 기다리지 않으면 빈 이름으로 넘어가 버린다.
  const box = page.getByRole('textbox').first()
  await box.waitFor({ state: 'visible', timeout: 6000 }).catch(() => {})
  let named = false
  for (let i = 1; i <= 40; i++) {
    const at = await stand(page)
    if (at.turn >= 0 && at.view !== 'start') {
      const child = await page.evaluate(() => s.name)
      if (!named) w.wrong('아이 이름을 짓는 자리가 없었다')
      else if (child !== '하람') w.wrong(`이름 칸에 '하람'을 썼는데 아이 이름이 '${child}' 이다`)
      return
    }
    w.at('우리 집 만들기')
    await page.waitForTimeout(350)
    await w.inspect()
    if (!named && (await box.isVisible().catch(() => false))) {
      await box.fill('하람')
      named = true
    }
    await w.shoot('만들기-' + i)
    await p.press(/할게요|다음|시작|좋아|이대로|계속|들어|정했어/)
    await page.waitForTimeout(150)
  }
  w.wrong('시작 화면에서 게임으로 들어가지 못했다. 보이는 단추: ' + (await listOf(p)))
}
// waitForFunction 은 페이지 안에서 eval 을 써서 웹 빌드의 보안 정책에 걸린다. 밖에서 거듭 물어본다.
async function until(page, ready, limit) {
  for (const end = Date.now() + limit; Date.now() < end; await page.waitForTimeout(100)) {
    if (await page.evaluate(ready).catch(() => false)) return true
  }
  return false
}
// 한 달치 소식은 앞줄 밑에 다음 줄이 붙고 마지막에 정산 쪽지가 뜬다. 넉 줄이면 20초도 넘는다.
// 이미 읽던 글이 사라지지 않았는지 확인하고, 다 뜬 때부터 손을 떼고 기다려 본다.
async function readingPage(w) {
  const { page } = w
  await until(page, () => view !== 'flow' || !!flow.gate || !!flow.scene, 15000)
  const start = await page.evaluate(() => view === 'flow' && flow.scene && {
    turn: s.turn, week: s.week, text: flow.lines.at(-1)?.text,
  })
  if (start) {
    await until(page, () => view !== 'flow' || !!flow.gate || !flow.scene, 45000)
    const kept = await page.evaluate(({ turn, week, text }) =>
      view === 'flow' && turn === s.turn && week === s.week && flow.lines.some((l) => l.text === text), start)
    if (!kept) w.wrong('같은 장에 다음 줄이 붙는 동안 먼저 나온 글이 사라졌다')
  }
  return stand(page)
}
// 흐르는 날의 단추가 제 일을 하는지. 안 누르면 서 있고 누르면 넘어가는지, 아주 빠르게로 바꿔도 글에서는 서 있는지,
// 수첩과 저녁표를 열었다 닫을 수 있는지 본다.
// 누르려는 사이에 일이 먼저 찾아왔으면 false 를 돌려주고 다음 기회를 기다린다.
async function controls(w, p) {
  const { page } = w,
    pop = page.getByRole('dialog'),
    opened = () => pop.isVisible().catch(() => false)
  // 펼쳐 둔 가족 판이 멈춤 단추를 덮고 있을 수 있다. 먼저 접는다.
  if (await p.tapOn('', '.fp-strip[aria-expanded="true"]')) await page.waitForTimeout(350)
  // 처음에는 눌러야 넘어간다. 글이 있는 주에서는 가만히 두면 그대로 서 있고, 글이나 그림이나 단추를 누르면 다음으로 간다.
  if (!w.skipped) {
    w.at('눌러서 넘기기')
    const from = await readingPage(w)
    if (from.view !== 'flow') return false
    // 계절 화면의 표시가 남으면 휴대폰에서 큰일 이름과 도장이 그 계절 내내 안 보인다.
    if (await page.evaluate(() => 'sn' in document.getElementById('book').dataset)) w.wrong('흐르는 화면에 계절 화면의 표시가 남아 있다')
    if (!from.gate) return w.wrong('글이 있는 주에서 멈춰 서지 않는다') || true
    await page.waitForTimeout(1500)
    const still = await stand(page)
    if (still.line !== from.line || still.turn !== from.turn || still.week !== from.week || !still.gate) w.wrong('누르지 않았는데 글이 넘어간다')
    await w.inspect()
    await w.shoot('눌러서-넘기기')
    const ways = [
      () => page.locator('#caption').click({ timeout: 1000, position: { x: 30, y: 20 } }),
      () => p.tapOn('', '.fl-go'),
      () => page.locator('#stage').click({ timeout: 1000 }),
      () => page.keyboard.press('Enter'),
    ]
    for (let i = 0; i < 12 && (await stand(page)).view === 'flow'; i++) {
      await ways[i % ways.length]().catch(() => {})
      await page.waitForTimeout(350)
    }
    const to = await stand(page)
    w.skipped = true
    if (to.view === 'flow' && to.turn === from.turn && to.week === from.week) w.wrong('글을 눌러도 다음 주로 넘어가지 않는다')
    if (to.view !== 'flow') return false
  }
  // 가장 빠르게 해도 글이 있으면 누를 때까지 서 있어야 한다.
  w.at('날짜 빠르기')
  for (let i = 0; i < 4 && (await page.evaluate(() => flow.speed)) !== 3; i++) await p.tapOn('', '.fl-bar button[class*="speed"]')
  const one = await readingPage(w)
  if (one.view !== 'flow') return false
  if (!one.gate) return w.wrong('아주 빠르게에서 글을 다 보여 주고도 누르기를 기다리지 않는다') || true
  await page.waitForTimeout(3500)
  const two = await stand(page)
  if (!two.gate || one.line !== two.line || one.turn !== two.turn || one.week !== two.week) w.wrong('아주 빠르게로 바꾸니 누르지 않았는데 글이 넘어간다')
  await w.inspect()
  await w.shoot('흐르는-날')
  for (const name of ['수첩', '시간표 바꾸기']) {
    w.at(name)
    // 기숙 학원에 있는 해처럼 바꿀 수 없는 때에는 단추가 꺼져 있다.
    const hit = await p.tapOn(name)
    if (hit === false) w.wrong(`'${name}' 단추가 없다`)
    if (!hit) continue
    await page.waitForTimeout(350)
    if (!(await opened())) {
      w.wrong(`'${name}' 을 눌러도 아무것도 열리지 않는다`)
      continue
    }
    await w.inspect()
    await w.shoot(name)
    // 갈피가 있으면 하나씩 넘겨 본다.
    for (let i = 1; name === '수첩' && i < 5 && (await p.tapOn('', 'dialog[open] :is([role=tab], [aria-pressed])', i)); i++) {
      await page.waitForTimeout(300)
      await w.inspect()
      await w.shoot(`${name}-${i + 1}`)
    }
    await page.keyboard.press('Escape')
    await page.waitForTimeout(100)
    if (await opened()) w.wrong(`'${name}' 이 닫히지 않는다`)
  }
  // 남은 날은 처음 빠르기로 산다.
  for (let i = 0; i < 4 && (await page.evaluate(() => flow.speed)) !== 1; i++) await p.tapOn('', '.fl-bar button[class*="speed"]')
  return true
}
// 마지막 가족회의에서 누를 단추. 못 붙은 집에는 대학에 가는 단추가 없으니 남은 길로 간다.
const roads = {
  대학: /대에 간다|가지 않는다|입학한다|다른 길로 간다/,
  재수: /다른 길도 이야기|한 해 더|재수를 시작한다/,
  전문대: /다른 길도 이야기|전문대|년 과정|이 학과로 정한다|입학한다/,
  다른길: /다른 길도 이야기|가지 않는다|다른 길로 간다/,
  빈손: /다른 길도 이야기|가지 않는다|다른 길로 간다/,
}
if (!roads[way]) stop(`--end 뒤에는 ${Object.keys(roads).join(', ')} 가운데 하나를 적는다.`)
// 날짜가 흐르게 두고, 멈추면 고른다. 목표한 달이나 졸업까지 간다. 갇히면 false 를 돌려준다.
async function live(w, p, until, share, stops) {
  const { page } = w,
    acts = new Set(),
    shown = new Map()
  let last = '',
    step = 0,
    moved = Date.now()
  await hurry(page)
  for (;;) {
    if (way === '빈손')
      await page.evaluate(() => {
        for (const book of [s.scoreFreeze, s.winterFreeze]) for (const id of Object.keys(book || {})) book[id] = 0
      })
    const at = await stand(page)
    if (at.end || at.turn >= until || Date.now() - began > limit * share) return true
    const sign = [at.turn, at.week, at.left, at.kind, at.id].join()
    if (sign !== last) {
      if (at.kind) stops[at.kind] = (stops[at.kind] || 0) + 1
      last = sign
      step = 0
      moved = Date.now()
      acts.clear()
      p.forget()
    }
    // 수능 날은 도시락부터 귀갓길까지, 추가 합격은 예비 번호 확인부터 마지막 전화까지 한 사건이다.
    // 날짜와 통화 단계가 처음 바뀔 때만 시간을 다시 잰다. 시계가 움직이거나 같은 막을 맴돌면 여전히 걸린다.
    if (at.act && !acts.has(at.act)) {
      if (has('--steps')) console.log(w.name, at.stamp, at.kind, at.act, Date.now() - moved, 'ms')
      acts.add(at.act)
      moved = Date.now()
    }
    const label = at.kind || (at.view === 'flow' ? '흐르는 날' : at.view)
    w.at(`${at.stamp} ${label}${at.id ? ' ' + at.id : ''}`)
    if (Date.now() - moved > (at.kind === 'exam' ? 50000 : step > 90 ? 15000 : 25000)) {
      const why = at.view === 'flow' && (await page.evaluate(() => `기다리는 일 ${flow.jobs.length}개${flow.gate ? ', 누르기를 기다림' : ''}${flow.held ? ', 멈춰 있음' : ''}${document.querySelector('.fp-strip[aria-expanded="true"]') ? ', 가족 판이 펼쳐짐' : ''}. `))
      w.wrong(`'${label}${at.act ? ' ' + at.act : ''}' 화면에서 빠져나오지 못했다. ${why || ''}보이는 단추: ` + (await listOf(p)))
      await w.shoot('갇힌-곳')
      return false
    }
    if (at.view === 'flow') {
      // 이야기 끝에 창을 열어 둔 채 날짜로 돌아왔으면, 사람처럼 닫고 간다. 창이 떠 있는 동안 날짜는 멈춰 있다.
      if (await page.getByRole('dialog').isVisible().catch(() => false)) {
        if (!(await p.tapOn('닫기'))) await page.keyboard.press('Escape')
        await page.waitForTimeout(150)
        if (await page.getByRole('dialog').isVisible().catch(() => false)) await page.keyboard.press('Escape')
      }
      // ‘계속’을 누르려는 참에 화면이 넘어가 가족 판을 펼쳤을 때도 접고 간다. 여덟 배로 빠른 시계에서는 자주 있는 일이다.
      await p.tapOn('', '.fp-strip[aria-expanded="true"]')
      // 처음 흐르는 화면에서는 시계를 제대로 돌려 두고 단추부터 살펴본다.
      if (!w.checked) {
        await hurry(page, 1)
        w.checked = await controls(w, p)
        if (w.checked) await hurry(page)
      }
      // 눌러서 넘기는 화면이면 ‘다음’을 누른다. 저절로 넘어가는 화면에는 이 단추가 없다.
      await p.tapOn('', '.fl-go')
      await page.waitForTimeout(50)
      continue
    }
    const list = await p.choices()
    // 누를 것이 없으면 글이 나오는 중이거나 저절로 넘어가는 중이다. 성급한 사람처럼 글을 눌러 본다.
    if (!list.length && !(await p.buttons()).some((b) => b.inside)) {
      await p.hurry()
      continue
    }
    if (step < 3 || step % 6 === 0) await w.inspect()
    const far = Math.max(...list.map((b) => b.below))
    if (step === 0 && far > 4) w.hint(`${label}: 누를 단추가 화면 아래로 넘친다`, ` ${far}px`)
    // 같은 갈래의 화면은 처음 세 걸음만 찍는다.
    const count = shown.get(label) || 0
    if (shots && count < 3 && count === step) {
      shown.set(label, count + 1)
      await page.waitForTimeout(500)
      await w.shoot(label + (step ? '-' + (step + 1) : ''))
    }
    await p.press(at.kind === 'end' ? roads[way] : null)
    step++
    // 계절 카드를 고르는 중과 이야기를 읽고 난 뒤에 한 번씩 접었다 펴 본다. 손으로 들고 하는 기기에서만 한다.
    if (w.folds?.[at.view] && !--w.folds[at.view]) {
      await page.waitForTimeout(900)
      await fold(w, label)
    }
    await page.waitForTimeout(40)
  }
}
// 하던 도중에 폴드를 펴고 돌리고 접어 본다. 어느 폭에서도 넘치지 않고, 저절로 넘어가지 않고, 처음 크기로 돌아오면 고르던 것과 읽던 데가 그대로여야 한다.
const folds = { '펴서 눕힌 폴드': { width: 816, height: 536 }, '펴서 세운 폴드': { width: 536, height: 780 }, '접은 폴드': { width: 344, height: 780 } }
async function fold(w, label) {
  const { page } = w,
    // 결과의 마지막 낱말이 나오기 전에는 ‘오늘 바뀐 것’ 단추가 숨겨져 있다.
    // 재수 수능 전날처럼 긴 대사도 다 나온 뒤의 단추를 양쪽에서 똑같이 견준다.
    // 접힌 가족 줄은 방금 바뀐 값을 5초 보여 주고 원래 값으로 돌아간다. 그것도 끝난 뒤에 견준다.
    // 계절 선택 직후 이미 첫 주가 열렸다면 과목과 가족 수치가 뒤늦게 올라온다.
    // 표시할 차례가 아직 오지 않은 경우에도 busy가 비어 있으므로 주간 표시부터 기다린다.
    ready = () => until(page, () =>
      (view !== 'flow' || (flow.gate && !flow.jobs.some((j) => j.quiet))) &&
      !document.querySelector('#under .fl-result.hold') &&
      ![...document.querySelectorAll('.fp-mini')].some((el) => el.busy), 15000),
    // 막대와 숫자는 돌리는 사이에도 차오르므로 글과 단추만 견준다.
    // 계절 카드의 덜 급한 줄(season.js 의 data-drop)은 자리에 따라 접었다 편다. 카드를 누를 때는 접기만 하고 크기가 바뀌면 다시 재므로 빼고 견준다.
    seen = () => page.evaluate(() => {
      const spare = [...document.querySelectorAll('[data-drop]')].filter((n) => !n.hidden)
      spare.forEach((n) => (n.hidden = true))
      const text = [document.getElementById('caption'), ...document.querySelectorAll('#under button, #paper button')].map((n) => n.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ')
      spare.forEach((n) => (n.hidden = false))
      return text
    }),
    spot = ({ view, turn, week, left, kind, id }) => [view, turn, week, left, kind, id].join()
  if ((await stand(page)).view === 'flow') await readingPage(w)
  if (!(await ready())) return w.wrong('접기 전에 결과가 끝까지 나오지 않았다')
  const from = spot(await stand(page))
  const before = await seen()
  for (const [name, size] of Object.entries({ ...folds, '처음 크기': w.size })) {
    await page.setViewportSize(size)
    await page.waitForTimeout(500)
    w.at(`${label} 하다가 ${name}`)
    await w.inspect()
    if (shots) await w.shoot(`${label}-${name}`)
    const at = spot(await stand(page))
    if (at !== from) return w.wrong(`폭만 바꿨는데 다른 데로 넘어갔다. ${from} 에서 ${at}`)
  }
  if (!(await ready())) return w.wrong('원래 크기로 돌아온 뒤 결과가 끝까지 나오지 않았다')
  if (spot(await stand(page)) !== from) return w.wrong('결과를 기다리는 동안 다른 데로 넘어갔다')
  const after = await seen()
  // 읽던 글이 그대로이고 자리가 생겨 보기까지 한 번에 다 보이는 것은 괜찮다.
  const opened = before.includes('어떻게 할지 고르기') && after.startsWith(before.split('어떻게 할지 고르기')[0])
  if (after !== before && !opened) {
    let i = 0
    while (before[i] === after[i]) i++
    const part = (text) => text.slice(Math.max(0, i - 36), i + 64)
    w.wrong(`접었다 펴고 돌아오니 하던 데가 달라졌다. 앞: ${part(before)} 뒤: ${part(after)}`)
  }
}
// 이어하기를 누르면 화면이 덮였다가 걷히는 사이에 집이 열린다. 여섯 초가 지나도 안 열리면 단추가 듣지 않는 것이다.
async function enter(page, button) {
  await button.click()
  return until(page, () => !!s, 6000)
}
// 창을 닫았다가 다시 연다. 저장된 자리에서 그대로 이어져야 한다.
async function reopen(w) {
  const { page } = w
  w.at('다시 열기')
  // 날짜가 흐르는 중에 닫을 수도 있다. 창이 닫히는 순간의 저장을 옆에 적어 두고 견준다.
  await page.evaluate(() => {
    save()
    addEventListener('pagehide', () => sessionStorage.setItem('닫을 때', localStorage.getItem(slot)))
  })
  await page.reload()
  await page.waitForTimeout(600)
  await w.inspect()
  await w.shoot('다시-연-첫-화면')
  const [before, stored] = await page.evaluate(() => [sessionStorage.getItem('닫을 때'), localStorage.getItem(slot)])
  if (!before) return w.wrong('닫을 때 저장된 것이 없다')
  if (stored !== before) w.wrong('다시 열기만 했는데 저장한 내용이 달라졌다')
  const resume = page.getByRole('button', { name: /이어하기|이어서/ }).first()
  if (!(await resume.isVisible().catch(() => false))) return w.wrong('다시 열었는데 이어하기 단추가 없다')
  if (!(await enter(page, resume))) return w.wrong('이어하기를 눌렀는데 집이 열리지 않는다')
  // 이어 하자마자 날짜가 흐르기 시작하므로, 같은 집인지와 때가 이어지는지만 본다.
  const now = await page.evaluate(() => s && { name: s.name, seed: s.seed, week: s.turn * 4 + s.week }),
    old = JSON.parse(before),
    gap = now ? now.week - (old.turn * 4 + old.week) : -1
  if (now?.name !== old.name || now?.seed !== old.seed) w.wrong('이어하기를 눌렀더니 다른 집이 나왔다')
  else if (gap < 0 || gap > 2) w.wrong(`이어하기를 눌렀더니 때가 ${gap}주 달라졌다`)
}
// 졸업한 뒤의 화면들도 몇 번 넘겨 본다.
async function finale(w, p) {
  const { page } = w
  p.forget()
  // 휴대폰에서는 졸업한 뒤의 여덟 장이 한 화면씩 서른 번쯤 넘어간다.
  for (let i = 1, most = page.viewportSize().width > 810 ? 14 : 44; i <= most; i++) {
    w.at('졸업 ' + i + '번째 화면')
    await page.waitForTimeout(500)
    await w.inspect()
    await w.shoot('졸업-' + i)
    if (!(await p.press())) await p.hurry()
    const at = await stand(page)
    if (!at.end || at.view === 'start') return
  }
}

const told = (stops) => {
  const list = Object.entries(stops).map(([k, n]) => `${k} ${n}`)
  return list.length ? ' · 멈춘 일 ' + list.join(', ') : ''
}

// 새 가족으로 몇 달을 산다.
async function play(w, p, url) {
  const { page } = w,
    stops = {}
  if (/(휴대폰|태블릿)$/.test(w.name)) w.folds = { season: 2, story: 1 }
  await page.goto(url)
  await page.waitForTimeout(700)
  w.at('시작 화면')
  // 이 게임만 따로 파는 판이라 여러 게임의 목록으로 나가는 링크가 없어야 한다.
  if (await page.getByRole('link', { name: /play land/i }).count()) w.wrong('첫 화면에 다른 게임 목록으로 나가는 링크가 남아 있다')
  if (from)
    await page.evaluate(
      ([text, n, empty]) => {
        const turn = /^\d+$/.test(text) ? +text : turnOf(text)
        s = startFamily({ name: '하람', girl: n % 2, mom: 1 }, 20260301 + n)
        fastForward(s, Math.min(turn, 119))
        if (turn > 119) {
          startRetake(s, n % 4)
          issueMonth(s)
          fastForward(s, turn)
        }
        for (const k of empty ? skills : []) s[k] = 3
        view = 'game'
        render()
      },
      [from, seed, way === '빈손'],
    )
  else await begin(w, p)
  const first = await stand(page),
    goal = first.turn + months
  if (first.turn < 0) {
    w.wrong('가족을 만들지 못해 진행할 수 없다')
    return '시작하지 못했다'
  }
  let going = await live(w, p, first.turn + Math.ceil(months / 2), 0.6, stops)
  if (going && !(await stand(page)).end) {
    await reopen(w)
    going = (await stand(page)).turn >= 0 && (await live(w, p, goal, 1, stops))
  }
  const at = await stand(page)
  if (expect === '졸업' && !at.end) w.wrong('마지막 가족회의를 마치지 못했다')
  if (expect === '진행' && at.turn < goal) w.wrong(`목표한 ${months}달 중 ${goal - at.turn}달을 남겼다`)
  const road = at.end && await page.evaluate(() => !s.end.made ? '다른 길' : s.junior ? '전문대' : '대학')
  const target = { 빈손: '다른 길', 다른길: '다른 길', 전문대: '전문대' }[way]
  if (expect === '졸업' && road && target && road !== target) w.wrong(`목표한 길은 ${target}인데 실제 졸업 결과는 ${road}`)
  if (going && at.end) await finale(w, p)
  const short = going && !at.end && at.turn < goal ? ` (시간이 다 됐다. ${goal - at.turn}달을 남겼다)` : ''
  return `${first.stamp}부터 ${at.stamp || '?'}까지${short}${road ? ' · 졸업 ' + road : ''}${told(stops)}`
}
// 창 하나를 열어 맡긴 일을 하고 닫는다. 도중에 시험이 넘어져도 거기까지 본 것은 남긴다.
async function visit(browser, url, name) {
  const [kind, work] = plays[name],
    w = await watch(browser, name, { shots, kind })
  let line
  try {
    await w.page.addInitScript(clockwork, seed)
    line = await work(w, player(w, seed * 1000 + name.length), url)
  } catch (error) {
    line = '도중에 넘어졌다'
    w.wrong('시험이 넘어졌다: ' + String(error.message).split('\n').slice(0, 2).join(' '))
    await w.shoot('넘어진-곳').catch(() => {})
  }
  await w.context.close()
  return { ...w, line }
}

const plays = has('--size') ? { [after('--size')]: [after('--size'), play] } : { PC: ['PC', play], 휴대폰: ['휴대폰', play] }
if (has('--size') && !others[after('--size')]) stop(`--size 뒤에는 ${Object.keys(others).join(', ')} 가운데 하나를 적는다.`)
const names = Object.keys(plays).filter((n) => (has('--only') ? n.startsWith(after('--only')) : !from || plays[n][1] === play))
if (!names.length) stop(`--only 뒤에는 ${Object.keys(plays).join(', ')} 가운데 하나를 적는다.`)
mkdirSync(temp, { recursive: true })
let browser, server
try {
  server = await open()
  browser = await launch()
  let broken = 0
  for (const { name, size, line, faults, hints } of await Promise.all(names.map((name) => visit(browser, server.url, name)))) {
    console.log(`${name} ${size.width}x${size.height}: ${line}`)
    if (faults.size) {
      broken += faults.size
      console.log(`  고칠 것 ${faults.size}가지`)
      faults.print(30)
    }
    if (hints.size) {
      console.log(`  눈으로 확인할 것 ${hints.size}가지`)
      hints.print(15, '?')
    }
  }
  if (server.blanks.size) console.log('! 아직 없어서 빈 파일로 대신한 것: ' + [...server.blanks].join(', '))
  if (shots) console.log('화면을 찍어 둔 곳: ' + shots)
  console.log(`${((Date.now() - began) / 1000).toFixed(0)}초 · ` + (broken ? `고칠 것 ${broken}가지` : '끝까지 탈 없이 지나갔다.'))
  if (broken) process.exitCode = 1
} finally {
  await browser?.close()
  server?.close()
  rmSync(temp, { recursive: true, force: true })
}
