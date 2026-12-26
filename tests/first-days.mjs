// node tests/first-days.mjs
// 같은 아이에게 다르게 답한 집, 같은 답을 한 다른 집. 부모가 실제로 고른 말과 아이가 나중에 꺼내는 말을 함께 본다.
import assert from 'node:assert/strict'
import { engine as e } from './engine.mjs'

const opts = { mom: 1, girl: 1, diff: 1, name: '하린', area: 0 }
const children = new Map()
for (let k = 0; k < 256; k++) {
  const seed = 20261226 + 9703 * k
  children.set(e.firstSpring.key(e.makeFamily(opts, seed)), seed)
}
assert.equal(children.size, 8)
const replies = new Set(), echoes = new Set()
for (const [key, seed] of children) {
  for (const [name, mom, girl] of [['하린', 1, 1], ['시우', 0, 0], ['준', 1, 0], ['수아', 0, 1]]) {
    const start = e.startFamily({ ...opts, name, mom, girl }, seed)
    const { hello, dream, picks } = e.firstSpring.form(start)
    assert.equal(e.firstSpring.key(start), key)
    assert(hello && dream && picks.length === 3)
    for (const [word, text] of picks) {
      // 처음엔 고르지 않은 집, 옛날 저장에는 답을 지어내지 않는다.
      const s = structuredClone(start)
      e.firstSpring.sign(s, word)
      assert.equal(s.flags.hope, word)
      assert.equal(s.flags.survey, key)
      assert.equal(e.firstSpring.echo(s), null)
      const log = s.album.at(-1).body
      assert(log.includes(dream) && log.includes(word))
      const line = e.tell(s, text).replace('\n', ' ')
      assert(log.includes(line))
      const old = structuredClone(s)
      delete old.flags.survey
      old.week = 2
      assert.equal(e.firstSpring.echo(old), null)
      // 저장했다 다시 열어도 같은 시간에 딱 한 번, 내가 고른 대사만 돌아온다.
      const at = JSON.parse(JSON.stringify(s))
      at.week = 2
      const result = e.firstSpring.echo(at)
      assert(result.ago && result.pick.includes(word))
      assert(!/[{}]|undefined|NaN|이\/가|은\/는/.test(log + result.text), log)
      assert.equal(e.firstSpring.echo(at), null)
      if (name === '하린') {
        replies.add(line)
        echoes.add(result.text)
        const policy = e.autoPolicy('balance')
        const got = []
        for (let k = 0; k < 60 && s.turn < e.START + 2; k++) {
          const item = e.current(s)
          if (item) e.autoItem(s, item, policy)
          else for (const v of e.weekTick(s)?.lines || []) if (v.back === result.back) got.push(v)
        }
        assert.deepEqual(got.map((x) => x.text), [result.text], key + ' ' + word)
      }
    }
  }
}
assert.equal(replies.size, 24)
assert.equal(echoes.size, 24)
console.log('첫날 여덟 아이 × 부모 대답 셋 × 네 가족, 실제 첫 두 달과 저장 후 대조 통과')

// 그 전 집과 닮은 아이로 돌아가는지도 본다. 같은 아이를 다시 키울 때는 집을 새로 뽑지 않는다.
const last = []
for (let n = 0; n < 90; n++) {
  const seed = e.heir.apart(last[0], 20261226 + n * 15991, last)
  const z = e.makeFamily(opts, seed)
  for (const prior of last) {
    assert.notEqual(z.affinity, prior.affinity)
    assert.notEqual(e.firstSpring.key(z), e.firstSpring.key(prior))
    assert(Object.keys(z.temper).filter((k) => z.temper[k] !== prior.temper[k]).length >= 4)
  }
  last.unshift({ origin: { family: z.family, seed, area: z.area }, temper: z.temper, affinity: z.affinity })
  last.length = Math.min(2, last.length)
}
console.log('새 집 90번, 앞 두 아이와 첫날 모습·성향·좋아하는 과목 대조 통과')
