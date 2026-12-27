// 웹판을 Firebase 나 깃허브 페이지에 올릴 꼴로 만든다. Firebase 에 올리는 설정은 firebase.json 에 있다.
//   node build/site.mjs          https://jasiknongsa.web.app 에 올릴 것을 build/out/site 에 만든다
//   node build/site.mjs --beta   https://jasiknongsa-beta.web.app 에 올릴 것을 build/out/beta 에 만든다
//   node build/site.mjs --pages  https://nydad.github.io/hakbumo-app 에 올릴 것을 build/out/pages 에 만든다. gh-pages 가지에 넣고, 거기 있는 privacy.html 은 그대로 둔다
// 게임은 build/web.mjs 가 만든 그대로다. 여기서는 그 주소에서만 필요한 것을 붙인다. 저장은 주소마다 따로다.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build, description, direct, home, run, swap, title } from './web.mjs'

const beta = process.argv.includes('--beta'),
  pages = process.argv.includes('--pages'),
  main = 'https://jasiknongsa.web.app',
  site = pages ? 'https://nydad.github.io/hakbumo-app' : beta ? 'https://jasiknongsa-beta.web.app' : main,
  out = join(home, 'build/out', pages ? 'pages' : beta ? 'beta' : 'site')
// 새 판을 올린 뒤에도 옛 첫 페이지를 들고 있는 사람이 있다. 게임을 켜 둔 창은 아직 안 받은 그림을 옛 이름으로 부르고,
// 올린 직후 몇 초는 옛 첫 페이지가 그대로 나가기도 한다. 새 판에서 빠진 파일은 빠진 때부터 하루 동안 같이 올린다.
// 빠진 때는 점으로 시작하는 파일에 적는다. firebase.json 이 그런 파일은 올리지 않는다.
const keptFor = 24 * 60 * 60 * 1000,
  keptList = join(out, '.kept.json')
function oldFiles() {
  if (pages || !existsSync(out)) return []
  const since = existsSync(keptList) ? JSON.parse(readFileSync(keptList, 'utf8')) : {}
  return ['', 'assets/']
    .flatMap((dir) => (existsSync(join(out, dir)) ? readdirSync(join(out, dir)).map((name) => dir + name) : []))
    .filter((name) => /-[a-f0-9]{12}\.(js|css|webp|woff2|jpg)$/.test(name))
    .map((name) => ({ name, at: since[name] ?? Date.now() }))
    .filter(({ at }) => Date.now() - at < keptFor)
    .map((row) => ({ ...row, body: readFileSync(join(out, row.name)) }))
}
function keepOld(old) {
  const gone = old.filter(({ name }) => !existsSync(join(out, name)))
  for (const { name, body } of gone) writeFileSync(join(out, name), body)
  if (!pages) writeFileSync(keptList, JSON.stringify(Object.fromEntries(gone.map(({ name, at }) => [name, at]))))
}
function buildSite() {
  const old = oldFiles()
  // 예전 빌드의 파일은 build 가 확인하고 지운다.
  build({ out })
  // Firebase 는 같은 것을 firebaseapp.com 에서도 연다. 저장이 갈리지 않게 한 주소로 모은다.
  writeFileSync(
    join(out, 'move.js'),
    `if (/\\.firebaseapp\\.com$/.test(location.hostname)) location.replace('${site}' + location.pathname + location.search + location.hash)\n`,
  )
  // 공유 서비스가 이전 표지를 계속 보관하지 않도록 그림이 바뀔 때 주소도 바뀐다.
  // /card.webp 는 이미 공유된 글을 위해 그대로 둔다.
  const image = readFileSync(join(home, 'game/card.jpg')),
    cover = 'assets/cover-' + createHash('sha256').update(image).digest('hex').slice(0, 12) + '.jpg',
    url = site + '/' + cover,
    headline = title + (beta ? ' (베타)' : ''),
    page = join(out, 'index.html'),
    twitter = (name, text) => `    <meta name="twitter:${name}" content="${text}" />\n`,
    tag = (name, text) => `    <meta property="og:${name}" content="${text}" />\n`
  writeFileSync(join(out, cover), image)
  // ‘홈 화면에 붙이기’ 창(keepsafe.js)이 여는 그림
  mkdirSync(join(out, 'icons'), { recursive: true })
  copyFileSync(join(home, 'game/icons/icon-192.png'), join(out, 'icons/icon-192.png'))
  keepOld(old)
  writeFileSync(
    page,
    swap(
      // 열어 둔 옛 화면이 새 판을 알아보는 표(fresh.js). 앱과 한 파일 판에는 없다.
      readFileSync(page, 'utf8').replace(/name="game-version" content="[^"]*"/, (tag) => tag + ' data-live="' + createHash('sha256').update(readFileSync(page)).digest('hex').slice(0, 12) + '"'),
      / *<\/head>/,
      `    <script src="move.js"></script>\n` +
        // 베타는 검색에 나오지 않게 하고, 깃허브 페이지에서 찾은 사람도 본디 주소로 모이게 적는다.
        (beta ? '    <meta name="robots" content="noindex" />\n' : `    <link rel="canonical" href="${main}/" />\n`) +
        tag('type', 'website') + tag('url', site + '/') + tag('title', headline) + tag('description', description) +
        tag('image', url) + tag('image:type', 'image/jpeg') + tag('image:width', '1120') + tag('image:height', '560') + tag('image:alt', headline) +
        twitter('card', 'summary_large_image') + twitter('title', headline) + twitter('description', description) + twitter('image', url) + twitter('image:alt', headline) +
        '  </head>',
    ),
  )
  return out
}
if (direct(import.meta.url)) run(() => console.log(buildSite()))
