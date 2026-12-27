// node tests/play-links.mjs
// 놀이의 앞뒤가 이어지는지 본다. 같은 날 찍은 사진의 이름, 건너뛴 여행의 도착 글, 윷놀이하는 달의 하루 글.
import assert from 'node:assert/strict'
import { engine as e, familyOf } from './engine.mjs'
const homeAt = (n, turn) => {
  const { options, seed } = familyOf(n),
    s = e.startFamily(options, seed + 900 + n)
  return Object.assign(s, { turn, week: 1 })
}
// 초6과 중2 여름에 얌전한 사진만 찍은 집이 졸업식에서도 얌전하게 찍는다. 석 장의 이름이 겹치면 냉장고 표시가 두 장에 붙는다.
let twins = 0
for (let n = 0; n < 40; n++) {
  const s = homeAt(n, 41)
  for (const [turn, id] of [[41, 'summer'], [65, 'summer'], [83, 'grad']]) {
    s.turn = turn
    const { rec } = e.playDays.keep(s, { id, place: 'gate', title: '사진', shots: [0, 1, 2].map(() => ({ k: 'calm', m: 'home', x: 0, y: 0 })) })
    twins += new Set(rec.shots.map((v) => v.name)).size < 3
  }
}
assert.equal(twins, 0, `이름이 겹친 날 ${twins}번`)
// 여행을 건너뛰어도 두고 온 물건을 말한 다음에 그 뒷얘기가 나온다.
let blank = 0
for (let n = 0; n < 40; n++)
  for (const turn of [41, 65]) {
    const { body } = e.tripPlay.auto(homeAt(n, turn))
    blank += !/두고 와서/.test(body) && /몽이|이어폰이 없어서|찾아온/.test(body)
  }
assert.equal(blank, 0, `까닭 없이 나온 물건 ${blank}집`)
// 윷놀이를 하는 달에는 설거지를 내가 했다는 하루 글이 끼어들지 않는다.
let clash = 0
for (let n = 0; n < 60; n++) {
  const s = homeAt(n, 46)
  s.turn = [46, 70, 94].find((turn) => e.playDays.yutOn(turn, { ...s, turn }))
  if (!s.turn) continue
  const rows = e.feedLines.filter((r) => r.act === 'grandma' && /윷/.test(r.t) && (!r.months || r.months.includes(1)) && r.st.includes(e.stage(s)))
  clash += rows.some((r) => !r.if || r.if(s))
}
assert.equal(clash, 0, `윷놀이 결과와 엇갈릴 수 있는 집 ${clash}집`)
console.log('놀이의 앞뒤가 이어진다.')
