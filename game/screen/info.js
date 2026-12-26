'use strict'
// 앱 정보. 만든 사람, 처리방침, 오픈소스 고지, 의견 보내기를 한곳에 둔다. 웹에는 이 단추가 없다.
//   appInfo.button()   첫 화면과 메뉴에 놓는 단추. 웹이면 빈 글이다
//   appInfo.open()     앱 정보 창
// 만든 사람을 채우면 앱 정보와 처리방침(build/app.mjs)에 들어간다. 빈 칸은 화면에 안 나온다.
const maker = {
  name: 'nydad',
  mail: 'ringo.cozy@gmail.com',
}
const appInfo = (() => {
  const button = () => (nativeApp.on ? btn('앱 정보', () => open()) : '')
  function open() {
    const { name, mail } = maker,
      lines = [
        ['만든 사람', name],
        ['이메일', mail && `<a href="mailto:${mail}">${mail}</a>`],
      ].filter(([, v]) => v),
      build = document.querySelector('meta[name="app-build"]')?.content
    modal(
      '앱 정보',
      `<div class="info"><p>자식농사 1회차 ${gameVersion}${build ? ` (${build})` : ''}</p>` +
        (lines.length ? `<dl>${lines.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : '') +
        `<div class="info-row">${btn('개인정보 처리방침', () => paper('개인정보 처리방침', 'privacy.html'))}${btn('오픈소스', () => paper('오픈소스', 'notices.txt'))}</div>` +
        btn('의견 보내기', () => tellMaker(), 'wide') +
        btn('닫기', () => setClose(), 'text wide') +
        '</div>',
    )
  }
  // 앱 안에 함께 들어 있는 글. 인터넷이 없어도 열린다.
  async function paper(title, file) {
    let body = '<p>글을 열지 못했어요. 앱을 껐다가 다시 켜 주세요.</p>'
    try {
      const text = await (await fetch(file)).text()
      const main = file.endsWith('.html') && new DOMParser().parseFromString(text, 'text/html').querySelector('main')
      // 제목은 창 위에 벌써 있다.
      if (main) main.querySelector('h1')?.remove()
      body = main ? main.innerHTML : `<pre>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`
    } catch {}
    modal(title, `<div class="info info-paper">${body}${btn('뒤로', open, 'gold wide')}</div>`)
  }
  return { button, open }
})()
