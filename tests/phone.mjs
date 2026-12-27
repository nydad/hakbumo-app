// 앱에 들어가는 파일을 휴대폰 크기 크로미움에서 열고 안드로이드와 아이폰을 흉내 낸다. tests/app.mjs, tools/store_shots.mjs 가 함께 쓴다.
// 게임과 플러그인 사이의 길(native-bridge.js)은 Capacitor 의 진짜 파일을 쓴다. 흉내 내는 것은 플러그인의 대답뿐이다.
// 진짜 휴대폰에서 한 번 더 봐야 하는 것은 store/정할것.md 에 적어 두었다.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { www } from '../build/app.mjs'
import { home } from '../build/web.mjs'
import { chromeOnly, launch, serve } from './browser.mjs'

const at = process.argv.indexOf('--shots'),
  shots = at > 0 && resolve(process.argv[at + 1])
if (shots) mkdirSync(shots, { recursive: true })
let failed = 0
export const check = (name, ok, more = '') => {
  console.log(`${ok ? '○' : '✕'} ${name}${more !== '' ? ' · ' + more : ''}`)
  if (!ok) failed++
}

// 페이지 안에서 게임보다 먼저 돈다. 파일은 sessionStorage 가 아니라 window.name 으로 새로고침을 건너 남긴다.
function fake({ platform, sdk }) {
  const disk = new Map(JSON.parse(window.name || '[]')),
    keep = () => (window.name = JSON.stringify([...disk])),
    calls = [],
    ears = {},
    where = ({ path, directory }) => directory + '/' + path
  const fire = (name, data = { canGoBack: true }) => (ears[name] || []).forEach((f) => f(data))
  window.phone = { disk, calls, fire, keep, shareResults: [] }
  const log = (name, work, ms = 1) => async (o) => {
    calls.push([name, o && JSON.parse(JSON.stringify(o, (k, v) => (k === 'data' && String(v).length > 60 ? `(${v.length}자)` : v)))])
    await new Promise((r) => setTimeout(r, ms))
    return work(o)
  }
  const Filesystem = {
    readFile: log('readFile', (o) => {
      if (!disk.has(where(o))) throw Error('File does not exist.')
      return { data: disk.get(where(o)) }
    }),
    writeFile: log('writeFile', (o) => {
      if (window.phone.full) throw Error('No space left on device')
      disk.set(where(o), o.data)
      keep()
      return { uri: 'file:///data/user/0/app/' + encodeURI(where(o)) }
    }),
    deleteFile: log('deleteFile', (o) => (disk.delete(where(o)), keep(), undefined)),
    rmdir: log('rmdir', (o) => {
      for (const k of [...disk.keys()]) if (k.startsWith(where(o) + '/')) disk.delete(k)
    }),
    readdir: log('readdir', (o) => ({ files: [...disk.keys()].filter((k) => k.startsWith(where(o) + '/')).map((k) => ({ name: k.slice(where(o).length + 1) })) })),
  }
  const plugins = {
    Filesystem,
    App: { exitApp: log('exitApp', () => {}) },
    Haptics: { impact: log('impact', () => {}), vibrate: log('vibrate', () => {}) },
    Share: {
      share: log('share', () => {
        window.phone.shareResults.push(window.phone.cancel ? 'cancel' : 'sent')
        if (window.phone.cancel) throw Error('Share canceled')
        return { activityType: 'com.kakao.talk' }
      }),
    },
    ...(platform === 'android' && {
      Gallery: {
        save: log('gallery', () => {
          if (sdk < 29) throw Error('안드로이드 10 부터 된다')
        }),
      },
    }),
  }
  // 게임이 보낸 말은 Capacitor 의 진짜 native-bridge.js 를 거쳐 여기로 온다. 대답도 같은 길로 돌려보낸다.
  async function hear({ pluginId, methodName, callbackId, options }) {
    const answer = (more) => {
      const v = { callbackId, pluginId, methodName, save: methodName === 'addListener', ...more }
      if (platform === 'android') window.androidBridge.onmessage({ data: JSON.stringify(v) })
      else window.Capacitor.fromNative(v)
    }
    if (pluginId === 'Console') return
    if (methodName === 'addListener') return void (ears[options.eventName] ||= []).push((data) => answer({ success: true, data }))
    const work = plugins[pluginId]?.[methodName]
    if (!work) return answer({ success: false, error: { message: `${pluginId}.${methodName} 이 없다`, code: 'UNIMPLEMENTED' } })
    try {
      answer({ success: true, data: await work(options) })
    } catch (e) {
      answer({ success: false, error: { message: e.message, code: e.code } })
    }
  }
  if (platform === 'android') window.androidBridge = { postMessage: (text) => hear(JSON.parse(text)) }
  else window.webkit = { messageHandlers: { bridge: { postMessage: (data) => hear(JSON.parse(JSON.stringify(data))) } } }
  window.Capacitor = { DEBUG: false, isLoggingEnabled: false, Plugins: {} }
  window.phonePlugins = Object.fromEntries(Object.entries(plugins).map(([id, v]) => [id, Object.keys(v)]))
}
// Capacitor 가 플러그인마다 넣어 주는 글(JSExport.java, JSExport.swift)과 같은 모양.
function exportPlugins() {
  for (const [id, methods] of Object.entries(phonePlugins)) {
    const t = (Capacitor.Plugins[id] = {})
    t.addListener = (eventName, callback) => Capacitor.addListener(id, eventName, callback)
    for (const name of methods) t[name] = (options) => Capacitor.nativePromise(id, name, options)
  }
}
const bridgeOf = (path) => {
  // 저장소를 다른 폴더에 복사해 둔 곳(git worktree)에서는 위쪽 폴더의 node_modules 를 쓴다.
  let at = home
  while (!existsSync(join(at, 'node_modules/@capacitor')) && dirname(at) !== at) at = dirname(at)
  const file = join(at, 'node_modules/@capacitor', path)
  if (!existsSync(file)) throw Error('npm install 을 먼저 한다. ' + file + ' 이 없다.')
  return readFileSync(file, 'utf8')
}
const bridge = {
  android: bridgeOf('android/capacitor/src/main/assets/native-bridge.js'),
  ios: bridgeOf('ios/Sources/Capacitor/assets/native-bridge.js'),
}

// 앱에 넣는 것과 같은 파일을 임시 폴더에 만든다.
const folder = mkdtempSync(join(tmpdir(), 'hakbumo-app-')),
  server = await serve(www(folder)),
  browser = await launch()
export async function phone(name, { app = true, inset = 0, size = { width: 412, height: 868 }, scale = 2, fix, boot, ...how } = {}) {
  const { platform = 'android', sdk = 36 } = how,
    context = await browser.newContext({ viewport: size, deviceScaleFactor: scale, hasTouch: true, isMobile: size.width < 811 }),
    page = await context.newPage(),
    errors = []
  page.on('pageerror', (e) => errors.push(String(e.stack).split('\n').slice(0, 2).join(' ')))
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text()))
  if (fix) await context.route(/\/game-[^/]*\.js$/, async (route) => {
    const response = await route.fetch()
    return route.fulfill({ response, body: fix(await response.text()) })
  })
  if (inset) await (await chromeOnly(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: inset, bottomMax: inset } })
  if (app) await page.addInitScript({ content: `(${fake})(${JSON.stringify({ ...how, platform, sdk })});\n${bridge[platform]};\n(${exportPlugins})()` })
  await page.goto(server.url, { timeout: boot || 30000 })
  await page.waitForFunction('typeof view !== "undefined" && view === "start"', null, { timeout: boot || 15000 }).catch((e) => {
    throw Error(`${name}: 첫 화면이 안 떴다. ${errors.join(' | ')}`, { cause: e })
  })
  await page.waitForTimeout(600)
  const shoot = (what) => shots && page.screenshot({ path: join(shots, `${name}-${what}.png`) })
  return { page, context, errors, shoot }
}
export const calls = (page, name) => page.evaluate((name) => window.phone.calls.filter(([n]) => n === name).map(([, o]) => o), name)
export async function done(quiet) {
  await browser.close()
  server.close()
  rmSync(folder, { recursive: true, force: true })
  if (!quiet) console.log(failed ? `\n${failed}가지가 어긋났다.` : '\n모두 통과')
  process.exitCode = failed ? 1 : 0
}
