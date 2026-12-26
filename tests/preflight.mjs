// 제출 전 검사가 정말로 멈추는지 임시 폴더에서 확인한다. 서명 키는 쓰지 않는다.
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { home, seatOf } from '../build/web.mjs'

const dir = mkdtempSync(join(tmpdir(), 'hakbumo-preflight-'))
const info = join('game', seatOf('info.js'))
let count = 0
function check(label, args, ok, match) {
  const result = spawnSync(process.execPath, ['build/app.mjs', ...args], { cwd: dir, encoding: 'utf8' })
  assert.equal(result.status, ok ? 0 : 1, label + '\n' + result.stderr)
  assert.match(result.stdout + result.stderr, match, label)
  console.log('○ ' + label)
  count++
}

try {
  for (const path of ['package.json', 'build/web.mjs', 'build/app.mjs', 'game/index.html', info]) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    copyFileSync(join(home, path), join(dir, path))
  }
  const src = readFileSync(join(dir, info), 'utf8')
  const maker = (name, mail) => writeFileSync(join(dir, info), src.replace(/const maker = \{[\s\S]*?\n\}/, `const maker = ${JSON.stringify({ name, mail }, null, 2)}`))
  check('산출물 폴더 없음', ['check'], false, /검사할 APK/)
  mkdirSync(join(dir, 'build/out/review'), { recursive: true })
  check('그림 폴더만 있는 상태', ['check'], false, /검사할 APK/)
  writeFileSync(join(dir, 'empty.apk'), '')
  check('비어 있는 APK', ['check', 'empty.apk'], false, /APK 또는 AAB 파일/)
  writeFileSync(join(dir, 'fake.aab'), 'this is not a bundle')
  check('번들 형식이 아닌 파일', ['check', 'fake.aab'], false, /BundleConfig/)
  maker('', '')
  check('만든 사람이 빈칸', ['preflight'], false, /만든 사람/)
  maker('시험', '메일이 아님')
  check('메일 꼴이 틀림', ['preflight', 'android'], false, /만든 사람/)
  maker('시험', 'maker@example.com')
  check('다 채움', ['preflight', 'android'], true, /소스 설정만/)
  check('지원하지 않는 대상', ['preflight', 'web'], false, /android 또는 ios/)
  console.log('출시 전 검사 도구 ' + count + '개 통과')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
