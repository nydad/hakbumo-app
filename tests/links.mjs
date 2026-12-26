// 글과 규칙이 묻는 이야기와 톡이 정말 있는지 본다. 이름을 잘못 적으면 오류 없이 그 조건만 늘 거짓이 된다.
// node tests/links.mjs
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { root } from '../build/web.mjs'
import { engine as e } from './engine.mjs'

const lines = ['engine', 'story', 'screen'].flatMap((dir) =>
  readdirSync(resolve(root, dir))
    .filter((f) => f.endsWith('.js'))
    .flatMap((f) =>
      readFileSync(resolve(root, dir, f), 'utf8')
        .split('\n')
        .map((text, i) => ({ at: `game/${dir}/${f}:${i + 1}`, text }))
        .filter((l) => !/^\s*\/\//.test(l.text)),
    ),
)
function asked(pattern) {
  return lines.flatMap(({ at, text }) => [...text.matchAll(pattern)].map((m) => ({ at, id: m[1] })))
}
const stories = asked(/\bseen(?:\?\.)?\[['"]([\w-]+-[\w-]+)['"]\]/g),
  talks = asked(/\bbuzz\.back\(\w+, ['"](\w+)['"]/g),
  talkIds = new Set(e.buzzTalks.map((t) => t.id)),
  lost = [...stories.filter((r) => !e.storyOf(r.id)), ...talks.filter((r) => !talkIds.has(r.id))]
assert(stories.length > 100 && talks.length, '묻는 곳을 찾지 못했다')
assert.deepEqual(lost.map((r) => `${r.id} ${r.at}`), [], '없는 이야기나 톡을 묻는다')
console.log(`묻는 이야기 ${stories.length}곳과 톡 ${talks.length}곳이 모두 있다`)
