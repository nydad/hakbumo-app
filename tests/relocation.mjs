// 이삿날을 사이에 두고 같은 선택을 한 집과 비교한다. 이사와 전학은 실제 계약 함수를 쓰고, 저장을 거쳐 글을 읽는다.
// node tests/relocation.mjs
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'
import { flaws } from './kit.mjs'

const resume = (s) => e.moments.mend(e.mendSave(JSON.parse(JSON.stringify(s))))
function home(turn, area = 0, seed = 721) {
  const s = e.makeFamily({ name: '윤재', area, girl: seed % 2 }, seed)
  s.turn = turn
  s.board = e.planBoard(s, 'balance')
  s.현금 = 25000
  return s
}
function play(s, id, pick) {
  const item = { id, kind: 'story', week: s.week }
  s.queue = [item]
  const view = e.openStory(s, item)
  assert.deepEqual(flaws(view.text), [], view.text)
  if (pick == null) return view
  const p = view.picks.find((p) => p.i === pick)
  assert(p && !p.why, id + ' ' + pick + ' ' + p?.why)
  const r = e.choose(s, item, pick)
  assert.equal(r.say, p.say, id)
  assert.deepEqual(flaws(r.then), [], r.then)
  return { ...view, result: r }
}
const worth = (s) => s.현금 + s.보증금 - s.debt
const move = (s, to) => {
  const was = worth(s), q = e.relocation(s, to, false)
  assert(q.eligible && e.relocate(s, to, false))
  assert.equal(s.area, to)
  assert.equal(s.현금, q.after)
  assert.equal(s.보증금, e.towns[to][1])
  assert.equal(worth(s), was - q.cost)
  assert.equal(s.debt, q.draw)
  assert.equal(s.flags.moved, s.turn)
}
let cases = 0
for (const turn of [27, 40, 51, 64]) {
  for (const [from, town] of e.towns.entries()) {
    const base = home(turn, from, 300 + from)
    for (const [to, next] of e.towns.entries()) {
      const s = structuredClone(base), old = e.buddyName(s), neighbor = e.neighborName(s)
      assert.equal(s.area, from)
      if (from === to) {
        assert(!e.relocate(s, to, true))
        assert.deepEqual(s, base)
        continue
      }
      assert.match(e.moveConsequence(s, to), /학교가 바뀌어요/)
      assert.equal(e.relocation(s, to).monthly, next[2] - town[2])
      move(s, to)
      assert.equal(s.flags.newSchool, turn)
      assert.equal(s.commute, e.ruralTown(to) ? 28 : 12)
      assert.notEqual(e.neighborName(s), neighbor)
      assert.notEqual(e.buddyName(s), old)
      assert.equal(e.buddyAt(s, turn - 1), old)
      if (turn >= 48) assert.deepEqual(s.residences.at(-1), { area: to, school: to, turn })
      const after = structuredClone(s)
      assert(!e.relocate(s, from, true))
      assert.deepEqual(s, after, '거절한 계약이 기억이나 돈을 바꿨다')
      cases++
    }
  }
}
console.log('통과 · 초5~중2 이사 ' + cases + '경로의 계약, 보증금, 통학과 친구, 같은 달의 재계약 거절')

// 접시, 칭찬, 영재원 문제. 이사해도 그 사람이어야 하고 바로 옆집인 것처럼 나오면 안 된다.
for (const pick of [0, 1, 2]) for (const to of [null, 5, 9]) {
  const s = home(45), old = e.neighborName(s)
  const first = play(s, 'f-healthy', pick)
  assert(first.text.includes(old))
  s.turn++
  if (to != null) move(s, to)
  const z = resume(s), line = e.afterLine(z)
  assert(line && line.text.includes(old), JSON.stringify(line))
  if (to != null) {
    // 이사한 달만 남아 있는 예전 저장도, 이사 전에 본 줄은 그때의 이웃 이름으로 읽는다.
    const legacy = structuredClone(s)
    delete legacy.flags.neighborsBefore
    for (const row of legacy.after) delete row.beforeMove
    assert.equal(e.afterLine(resume(legacy)).text, line.text)
  }
  assert.equal(line.pick, first.result.say)
  assert.deepEqual(flaws(line.text), [], line.text)
  if (to != null) {
    assert(!line.text.includes(e.neighborName(z)), line.text)
    assert.match(line.text, [/이삿짐/, /새 동네 놀이터/, /문제 사진/][pick])
  } else assert.match(line.text, [/약과/, /감기로/, /거실 바닥/][pick])
  assert(!e.afterLine(z))
}
console.log('통과 · 시루떡 세 선택을 이사하지 않은 집, 남해와 다른 도시로 간 집에서 저장 후 대조')

// 배정 직전과 직후가 같은 달이어도 순서를 뒤집지 않는다.
for (const pick of [0, 1]) for (const timing of ['stay', 'before', 'after', 'later', 'back']) {
  const s = home(46)
  if (timing === 'before') move(s, 5)
  play(s, 'a-assign', pick)
  if (['after', 'back'].includes(timing)) move(s, 5)
  s.turn = 47
  if (timing === 'later') move(s, 9)
  if (timing === 'back') move(s, 0)
  const z = resume(s)
  z.turn = 48
  const { title, text } = play(z, 'a-bus')
  if (timing === 'stay' || timing === 'before') assert.match(text, [/벨/, /교육청/][pick])
  else {
    assert.match(text, /이사 오고 나서/, timing + ' ' + text)
    assert.doesNotMatch(title + text, /네 정거장|먼저 눌렀잖아|교육청/)
  }
}
console.log('통과 · 초6 배정 전후, 같은 달 이사, 다음 달 전학, 원래 동네로 돌아온 집과 중1 첫 등교')


// 전학을 다시 하면 방금 사귄 친구가 옛 기록 속 친구를 덮어쓰지는 않는가.
// 첫 이삿날 불렀던 아이가 반찬통을 들고 오기 전에 두 번째 이사를 한다.
for (let seed = 720; seed < 744; seed++) {
  const s = home(36, 0, seed)
  const order = [e.buddyName(s)], neighbors = [e.neighborName(s)]
  move(s, 5)
  order.push(e.buddyName(s))
  neighbors.push(e.neighborName(s))
  s.turn++
  const invite = play(s, 'z-moved', 0)
  assert(invite.result.say.includes(order[0]), invite.result.say)
  assert(s.due.some((d) => d.id === 'z-moved-friend'))
  s.turn++
  move(s, 2)
  order.push(e.buddyName(s))
  neighbors.push(e.neighborName(s))
  const again = resume(s)
  again.turn++
  const invited = play(again, 'z-moved', 0)
  assert(invited.result.say.includes(order[1]))
  assert.equal(again.due.filter((d) => d.id === 'z-moved-friend').length, 1)
  again.turn++
  const call = play(again, 'z-moved-friend', seed % 3)
  assert(call.title.includes(order[0]) && call.text.includes('반찬통'), call.title + call.text)
  assert(call.lines[0][0].includes(order[0]), JSON.stringify(call.lines))
  assert(!JSON.stringify(call.lines).includes(order[1]))
  const handed = e.handedRow(e.storyOf('z-moved-friend'))
  assert(e.tell(again, handed.what).includes(order[0]))
  move(again, 1)
  order.push(e.buddyName(again))
  neighbors.push(e.neighborName(again))
  const end = resume(again)
  assert.equal(new Set(neighbors).size, 4)
  assert.equal(new Set(order).size, 4)
  assert.deepEqual([35, 36, 38, 40].map(t => e.buddyAt(end, t)), order)
  assert.equal(e.tell(end, '{옛친구}'), e.calledName(order[2]))
}
console.log('통과 · 24집에서 세 번 전학한 뒤의 단짝·이웃과 첫 이사 때 초대한 친구의 전화')

// 사진을 보고 따라온 옛 이웃은 딱 그 동네에서만 다시 옆집 사람이 된다.
for (const met of [false, true]) {
  const s = home(42)
  const old = e.neighborName(s)
  move(s, 5)
  s.turn++
  play(s, 'z-moved', 2)
  assert(s.due.some((d) => d.id === 'z-moved-neighbor'))
  if (met) {
    s.turn += 3
    const visit = play(s, 'z-moved-neighbor', 0)
    assert(visit.text.includes(old))
    assert.equal(e.neighborName(s), old)
    assert.equal(e.sideDoor(s), '앞집')
  }
  s.turn++
  move(s, 9)
  assert(!s.due.some((d) => d.id === 'z-moved-neighbor'))
  assert.notEqual(e.neighborName(s), old)
  s.turn++
  move(s, 5)
  assert.equal(e.sideDoor(s), '옆집')
}
console.log('통과 · 옛 이웃이 따라오기 전과 후에 다시 옮긴 집')

// 이사가 싫다고 했을 때 예전 친구에게 새 버스 노선을 알려 주는 뒷이야기.
{
  const s = home(38)
  const old = e.buddyName(s)
  play(s, 'z-child-no', 2)
  s.turn++
  move(s, 2)
  const line = e.afterLine(resume(s))
  assert(line.text.includes(old) && !line.text.includes(e.buddyName(s)), line.text)
  assert.match(line.text, /새 동네까지/)
}
// 수요일 저녁 약속은 예전 친구의 이름으로 끝난다. 새 학교 친구를 불러 밥을 먹이지 않는다.
{
  const s = home(33)
  const old = e.buddyName(s)
  s.rules = [{ id: 'a-snack-tab', pick: 2, until: 40 }]
  s.ruleEnd = s.rules[0]
  assert(e.rulesOf(s)[0].say.includes(old))
  move(s, 5)
  assert(!e.rulesOf(s).length && !s.ruleEnd)
  assert(s.papers.some((p) => p.text?.includes(old) && p.text.includes('수요일')))
}
// 이사 뒤 학원에서 걸려 온 전화. 등록한 집만 실제로 하루 늘어야 한다.
for (const pick of [0, 1]) {
  const s = home(34)
  move(s, 5)
  s.turn += 2
  s.board = Array(7).fill('rest')
  const z = resume(s)
  play(z, 'z-moved-choi', pick)
  assert.equal(resume(z).board.filter((a) => a.startsWith('academy:')).length, pick === 0 ? 1 : 0)
}
console.log('통과 · 단짝에게 알려 준 버스, 수요일 약속 해지와 최 실장 전화 뒤 시간표')


// 재계약으로 붙은 월 5만 원은 그 집에서만 낸다. 이사 직후의 글과 청구액을 함께 확인한다.
for (const to of e.towns.keys()) {
  const s = home(65)
  play(s, 'h-big-deposit', 1)
  const old = e.monthMoney(s, true).housing
  assert.equal(old, e.towns[0][2] + 5)
  s.turn++
  if (to !== 0) {
    assert.equal(e.relocation(s, to).monthly, e.towns[to][2] - old)
    move(s, to)
  }
  const z = resume(s), line = e.afterLine(z)
  assert.equal(e.monthMoney(z, true).housing, to === 0 ? old : e.towns[to][2])
  assert.match(line.text, to === 0 ? /스물세 번/ : /옛날 집/)
  if (to !== 0) assert.doesNotMatch(line.text, /처음 빠져나갔다/)
  assert.deepEqual(flaws(line.text), [])
}
for (const id of ['z-owner-son', 'z-far-talk']) {
  const s = home(53)
  s.정보 = 65
  play(s, id, 0)
  s.turn++
  assert(e.afterLine(resume(s)), id)
  move(s, 5)
  assert(!e.afterLine(resume(s)), id + ' 이사 뒤에도 전 집의 뒷이야기가 남음')
}
console.log('통과 · 월세를 올린 집과 10곳으로 이사한 집의 다음 달 납부액, 전 집주인과 집 보러 다니던 이야기')

// 이사하면 옛집에서 고치던 방문은 두고 오고, 이사한 달에 새 집에서 고친 방문은 뒷이야기까지 온다.
{
  const s = home(54)
  play(s, 'b-door', 0)
  const waits = (z) => [...z.queue, ...z.due].some((d) => d.id === 'b-hinge')
  assert(waits(s), '고친 방문의 다음 이야기가 안 잡혔다')
  move(s, 5)
  assert(!waits(s), '옛집 방문이 새 집까지 따라왔다')
  s.seen['b-door'] = undefined
  s.count['b-door'] = 0
  play(s, 'b-door', 0)
  assert(waits(s), '새 집에서 고친 방문의 다음 이야기가 안 잡혔다')
  s.turn++
  assert(e.fits(s, e.storyOf('b-hinge')), '새 집 방문의 다음 이야기가 막혔다')
}
console.log('통과 · 옛집에서 고치던 방문은 두고 오고, 새 집에서 고친 방문은 뒷이야기가 온다')

// 이사는 닫아 두었다. 집을 알아보자고 하는 이야기를 골라도 동네를 고르는 화면은 안 열리고, 어느 집도 동네가 안 바뀐다.
{
  assert.equal(e.movingOpen, false)
  let n = 0
  for (const id of ['z-far-talk', 'z-child-no', 'z-child-go', 'z-rent-bill', 'z-owner-son']) {
    const i = e.storyOf(id).pick.findIndex((p) => p.mini === 'move')
    assert(i >= 0, id)
    const s = home(54)
    s.정보 = 65
    const at = s.area
    play(s, id, i)
    assert(!s.queue.some((q) => q.kind === 'move'), id)
    assert.equal(s.area, at)
    n++
  }
  // 돈이 바닥난 집: 처음에는 같은 동네 작은 집, 그다음에는 보증금, 다 써도 고를 것은 하나 남는다.
  for (const id of ['h-broke-again', 'h-evict']) {
    const s = home(54)
    s.현금 = -4000
    const at = s.area, rent = e.monthMoney(s, true).housing, deposit = s.보증금
    play(s, id, 0)
    assert(s.flags.small && s.area === at, id)
    e.closeMonth(s)
    s.turn++
    assert(e.monthMoney(s, true).housing < rent, id + ' 월세가 안 줄었다')
    assert.equal(s.보증금, Math.max(0, deposit - 600))
    let left = s.보증금
    for (let k = 0; k < 8 && left >= 600; k++) {
      play(s, id, 0)
      assert.equal(s.보증금, left - 600)
      left = s.보증금
    }
    s.flags.granny = true
    s.count[id] = 5
    const item = { id, kind: 'story', week: 0 }
    s.queue = [item]
    const view = e.openStory(s, item)
    assert(view.picks.some((p) => !p.why), id + ' 고를 것이 하나도 없다')
    assert.match(view.picks.find((p) => p.i === 0).why, /보증금/)
    n++
  }
  // 보증금이 500만 원인 남해 집에서 600만 원을 빼 주지 않는다.
  const sea = home(54, 5)
  sea.현금 = -4000
  assert(sea.보증금 < 600)
  assert.match(play(sea, 'h-broke-again').picks.find((p) => p.i === 0).why, /보증금이 적어서/)
  console.log('통과 · 이사를 닫아도 집 얘기 ' + n + '가지가 끝까지 이어지고 돈이 바닥난 집은 같은 동네에서 줄인다')
}
