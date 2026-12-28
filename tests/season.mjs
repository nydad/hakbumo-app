// 계절 화면. 새 집의 첫 계절이 폴드 가로와 휴대폰에서 고장 없이 열리고, 다섯 장이 한눈에 들어오고, 끝까지 정할 수 있는지 본다.
//   node tests/season.mjs
import { launch, serve, watch } from './browser.mjs'
const site = await serve(),
  browser = await launch()
let bad = 0
for (const [kind, round] of [['폴드가로태블릿', 1], ['폴드가로태블릿', 2], ['휴대폰', 1], ['휴대폰', 2], ['작은휴대폰', 1]]) {
  const w = await watch(browser, kind, { kind }),
    { page } = w,
    name = `${kind} ${round}회차`,
    phone = /휴대폰/.test(kind),
    press = async (q) => (await page.locator(q).first().click(), await page.waitForTimeout(700))
  const check = (ok, what) => ok || (bad++, console.log(`✕ ${name}: ${what}`))
  w.at(name)
  try {
    await page.goto(site.url)
    await page.waitForTimeout(700)
    await page.evaluate((round) => {
      s = startFamily({ name: '민준' }, 3)
      s.round = round
      s.flags.vowed = []
      while (current(s)?.kind !== 'season') current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
      view = 'game'
      render()
    }, round)
    await page.waitForTimeout(900)
    await w.inspect()
    const seen = () => page.evaluate(() => {
      const floor = document.querySelector('#under .sn-acts')?.offsetWidth ? document.querySelector('#under').getBoundingClientRect().top : innerHeight
      return { view, broke: !!document.querySelector('[class*="oops"]'), cards: [...document.querySelectorAll('[data-sn="dir"]')].map((n) => n.getBoundingClientRect()).filter((r) => r.width && r.top >= 0 && r.bottom <= floor + 1 && r.right <= innerWidth).length, free: /크게 잃는 건/.test(document.body.innerText) }
    })
    // 2회차 집은 카드가 이미 붙어 있어서 한 번 눌러 정한다.
    if (round > 1) {
      check(await page.locator('.sn-main:visible').first().isEnabled(), '2회차인데 바로 정할 수 없다')
      if (phone) check((await page.locator('.sm-pick').count()) === 2, '확인 화면에 고른 카드 두 장이 없다')
    } else {
      const at = await seen()
      check(at.view === 'season', `계절 화면이 아니라 ${at.view}`)
      check(at.cards === 5, `다섯 장 가운데 ${at.cards}장만 한눈에 보인다`)
      check(!at.free, '잃는 것이 없다고 적은 카드가 있다')
      await press('[data-sn="dir"][data-key="balance"]')
      if (phone) await press('#under .sn-main')
      await press('[data-sn="role"][data-key="near"]')
      if (phone) await press('#under .sn-main')
      await w.inspect()
    }
    await press('.sn-main:visible')
    check(await page.evaluate(() => s.seasonAt === s.turn), '정했는데 계절이 시작되지 않는다')
  } catch (error) {
    check(false, String(error).split('\n')[0])
  }
  // 고3 여름, 한정 카드가 ‘골고루 한다’ 자리에 들어간 집이다. 고민에서 고른
  // 일주일을 직접 고칠 때도, 그 자리에서 저장을 다시 열 때도 두 카드를 모두 고를 수 있어야 한다.
  if (round === 1) {
    w.at(`${name} 고3 6월 시간표 직접 고치기`)
    try {
      await page.goto(site.url)
      const chosen = await page.evaluate(() => {
        localStorage.clear()
        s = startFamily({ name: '하람', girl: 1, mom: 0 }, 1)
        s.round = 1
        s.flags.vowed = []
        fastForward(s, 111)
        for (let i = 0; i < 28 && s.turn === 111 && current(s)?.kind !== 'season'; i++)
          current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
        const { dirs } = openSeason(s)
        const fork = forks.now(s, dirs.filter((c) => c.only))
        const pos = fork.picks.findIndex((p) => !p.only && !dirs.some((c) => c.key === p.dir))
        if (pos < 0) throw Error('한정 카드에 자리를 내준 방향이 없다')
        const { dir, role } = fork.picks[pos]
        view = 'game'
        render()
        return { pos, dir, role }
      })
      await page.waitForTimeout(750)
      await page.locator('.sf-pick').nth(chosen.pos).click()
      await page.waitForTimeout(750)
      if (!(await page.locator('[data-sn=hand]:visible').count())) await press('.sm-glance summary')
      await press('[data-sn=hand]:visible')
      if (phone) {
        const same = await page.evaluate(({ dir, role }) => {
          const pick = current(s).pick
          if (pick?.dir !== dir || pick.role !== role || pick.board?.length !== 7) return false
          s = mendSave(JSON.parse(JSON.stringify(s)))
          view = 'game'
          render()
          return current(s).pick.board.join() === pick.board.join()
        }, chosen)
        if (!same) throw Error('직접 고치기에서 고른 방향이나 일주일을 잃었다')
        await page.waitForTimeout(700)
        await press('[data-sn=turn][data-key=dir]')
      }
      check(await page.locator(`[data-sn=dir][data-key="${chosen.dir}"][aria-pressed=true]`).count() === 1, '고민에서 고른 방향이 없다')
      check(await page.locator('[data-sn=dir][data-key=once]').count() === 1, '한정 카드가 사라졌다')
      if (phone) {
        await press('#under .sn-main')
        if (await page.locator('.sm-card[data-sn=role]').count()) await press('#under .sn-main')
        const plan = await page.evaluate(() => current(s).pick.board)
        await press('#under .sn-main')
        check(await page.evaluate(({ dir, role, plan }) => s.seasonAt === 111 && s.dir === dir && s.role === role && s.board.join() === plan.join(), { ...chosen, plan }), '정한 시간표가 달라졌다')
      }
    } catch (error) {
      check(false, String(error).split('\n')[0])
    }
  }
  // 두 번째 계절부터는 고민 하나가 첫 화면이다. 고르고 시작하는 두 번으로 끝나고, ‘지난번처럼’은 한 번이다.
  for (const way of round > 1 ? [] : ['고민', '지난번']) {
    w.at(`${name} ${way}`)
    try {
      await page.goto(site.url)
      await page.waitForTimeout(600)
      await page.evaluate(() => {
        s = startFamily({ name: '민준' }, 11)
        s.flags.vowed = []
        while (!(current(s)?.kind === 'season' && s.turn >= 27)) current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
        view = 'game'
        render()
      })
      await page.waitForTimeout(800)
      await w.inspect()
      const seen = await page.evaluate(() => {
        const floor = innerWidth <= 810 ? document.querySelector('#under').getBoundingClientRect().top : innerHeight
        return [...document.querySelectorAll('.sf-pick')].map((n) => n.getBoundingClientRect().bottom <= floor + 1)
      })
      check(seen.length >= 2 && seen.length <= 3, `고민의 보기가 ${seen.length}개다`)
      if (kind !== '작은휴대폰') check(seen.every(Boolean), '단추에 가린 보기가 있다')
      if (way === '지난번') await press('[data-sn="same"]:visible')
      else {
        await press('.sf-pick')
        check(!(await page.locator('.sf-week').isVisible()), '선택하자마자 시간표를 또 보여 준다')
        await press('.sm-glance > summary')
        check(await page.locator('.sf-week').isVisible() && await page.locator('.sf-week .sm-days > *').count() === 7, '확인할 때 일주일 시간표가 없다')
        await press('.sm-glance > summary')
        await w.inspect()
        await press('.sn-main:visible')
      }
      check(await page.evaluate(() => s.seasonAt === s.turn), `${way}: 계절이 시작되지 않는다`)
    } catch (error) {
      check(false, String(error).split('\n')[0])
    }
  }
  // 큰일에 도움이 되는 카드가 보기에 없으면 붉은 줄(작은 휴대폰은 아래 단추)이 그 카드를 골라 놓은 시간표를 연다.
  if (round === 1) {
    // 첫 이야기를 나눈 새 가족은 아이의 제안대로 한 번에 시작하거나 한 장만 바꿀 수 있다.
    w.at(`${name} 첫봄 제안`)
    try {
      await page.goto(site.url)
      await page.waitForTimeout(600)
      const idea = await page.evaluate(() => {
        s = firstSpring.openDay(startFamily({ name: '유진', girl: 1, mom: 1, diff: 1, area: 3 }, 3))
        s.round = 1
        firstSpring.sign(s, '하고 싶은 거')
        s.flags.vowed = []
        while (current(s)?.kind !== 'season') current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
        view = 'game'
        render()
        const { ask, reply } = gifts.idea(s, s.wish)
        return { ask, reply, hobby: s.wish, will: s.열정, trust: s.신뢰 }
      })
      await page.waitForTimeout(800)
      await w.inspect()
      const giftLine = await page.locator('.sn-giftsay:visible').first().innerText()
      check(giftLine.includes(idea.ask), '아이의 제안이 안 보인다')
      check(!/의욕이?\s*[+0-9]/.test(giftLine), '취미 설명에 의욕이 한 번 더 적혔다')
      check(await page.evaluate(() => !s.flags.springIdea && s.seasonAt !== s.turn), '눌러 보기도 전에 정해졌다')
      const preview = async () => (await page.locator('.sm-warn[data-kind="yes"]:visible').innerText()).replace(/\s/g, '')
      const before = phone && await preview()
      if (phone) check(await page.locator('.sm-warn[data-kind="budget"]').isVisible(), '아이의 마음을 적으면서 첫봄 지출이 빠졌다')
      if (kind === '휴대폰') {
        check(!await page.locator('.sm-ahead').isVisible(), '첫봄에 예상 수치부터 펼쳐 놓았다')
        await press('.sm-glance > summary')
        check(await page.locator('.sm-ahead').isVisible() && await page.locator('.sm-ahead li').count() === 3, '세 달 뒤 예상이 안 보인다')
        await press('.sm-glance > summary')
        await press('[data-sn=turn][data-key=role]')
        await press('[data-sn=role][data-key=work]')
        await press('#under .sn-main')
        await press('[data-sn=hobby][data-key="4"]')
        check(await preview() !== before, '다른 취미를 골라도 바라던 취미의 의욕이 남았다')
        await press('[data-sn=hobby][data-key="' + idea.hobby + '"]')
        check((await page.locator('.sn-giftsay:visible').first().innerText()).includes(idea.ask), '둘러보니 다른 제안으로 바뀌었다')
        check(await preview() === before, '취미를 되돌리니 미리 본 수치가 달라졌다')
        check(!/제자리예요|학원을 하루쯤 더/.test(await page.locator('body').innerText()), '아이와 약속하면서 공부를 더 시키라고 한다')
      }
      await press('.sn-main:visible')
      if (before) {
        const after = await page.evaluate(({ will, trust }) => [Math.round(s.열정 - will), Math.round(s.신뢰 - trust)], idea)
        check(before.includes(`의욕+${after[0]},사이+${after[1]}`), `정하기 전과 후의 마음이 다르다 ${before} → ${after}`)
      }
      check(await page.evaluate(({ ask, role }) => s.flags.springIdea === ask && s.role === role && s.dir === s.wishDir && s.board.includes('hobby:' + s.wish),
        { ask: idea.ask, role: kind === '휴대폰' ? 'work' : 'near' }), '확인한 제안과 실제 첫봄이 다르다')
      check((await page.locator('body').innerText()).includes(idea.reply), '제안한 취미와 아이 대답이 다르다')
    } catch (error) {
      check(false, String(error).split('\n')[0])
    }

    // 아이가 반기는 한정 보기도 구별한다. 맞는 보기가 하나도 없던 집에서는 직접 고치는 것과
    // 같은 시간표를 미리 보고 나왔다가 고른다. 다른 답의 값이나 뒷이야기가 따라오면 안 된다.
    if (kind === '휴대폰') for (const seed of [3, 12]) {
      w.at(`${name} 여름 부탁 ${seed}`)
      try {
        await page.goto(site.url)
        await page.waitForTimeout(600)
        const before = await page.evaluate((seed) => {
          // 두 경우는 서로 다른 첫 판이다. 앞에서 읽은 한정 카드가 다음 집의 추첨에 섞이지 않게 한다.
          localStorage.clear()
          s = startFamily({ name: '유진', girl: 1, mom: 1, diff: 1, area: 3 }, seed)
          s.round = 1
          s.flags.vowed = []
          firstSpring.openDay(s)
          firstSpring.sign(s, '하고 싶은 거')
          while (!(current(s)?.kind === 'season' && s.turn === 27)) current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
          view = 'game'
          render()
          return { cash: s.현금, dir: s.wishDir, id: current(s).fork }
        }, seed)
        await page.waitForTimeout(650)
        const request = '[data-sn=hand][data-key=wish]'
        if (seed === 3) {
          const badge = page.locator('.sf-pick [data-wish]').first()
          check(await badge.isVisible() && (await badge.innerText()).includes('여름'), '반기는 한정 카드가 표시되지 않는다')
          await press('.sf-pick:has([data-wish])')
          await press('.sn-main:visible')
          check(await page.evaluate(() => s.since?.turn === 27 && !s.passedWish), '한정 카드를 골랐는데 또 서운해한다')
        } else {
          check(!await page.locator('.sf-pick [data-wish]').count(), '세 보기 중에 맞는 답이 이미 있다')
          if (!await page.locator(request).isVisible()) throw Error('아이 뜻대로 볼 길이 없다 ' + JSON.stringify(before))
          await press(request)
          await press('[data-sn=unfork]')
          check(await page.evaluate(() => s.seasonAt !== 27 && !s.forks?.pool5), '둘러보기만 했는데 골랐다')
          await press(request)
          await press('.sn-main:visible')
          check(await page.evaluate(({ dir, cash, id }) => s.seasonAt === 27 && s.dir === dir && s.since?.heard &&
            s.현금 === cash && s.forks[id]?.i === -1 && !s.after.some((x) => x.id === 'only-fork-' + id), before), '아이 부탁 대신 다른 보기를 정했다')
        }
      } catch (error) {
        check(false, String(error).split('\n')[0])
      }
    }

    // 첫날 고른 장래 희망이 겨울의 선택지보다 위에 보이고, 누르면 표를 내리지 않아도 읽힌다.
    w.at(`${name} 첫 겨울`)
    try {
      await page.goto(site.url)
      await page.waitForTimeout(600)
      const memory = await page.evaluate(() => {
        s = firstSpring.openDay(startFamily({ name: '하린', girl: 1, mom: 1, diff: 1, area: 0 }, 20261226))
        firstSpring.sign(s, '하고 싶은 거')
        s.flags.vowed = []
        const policy = autoPolicy('balance')
        for (let n = 0; n < 300 && s.turn <= 33; n++) {
          const item = current(s)
          if (s.turn === 33 && item?.kind === 'season') break
          item ? autoItem(s, item, policy) : weekTick(s)
        }
        view = 'game'
        render()
        return backThen.row(s)?.text
      })
      await page.waitForTimeout(800)
      await w.inspect()
      const line = '첫 손님은 좋은 거 줘야 돼.'
      check(memory?.includes(line), '첫날에 주고받은 말이 돌아오지 않았다')
      const visible = await page.evaluate((line) => {
        const shown = [...document.querySelectorAll('.sf-echo, .sm-note[data-memory]')].filter((n) => n.offsetHeight && n.innerText.includes(line))
        const r = shown[0]?.getBoundingClientRect()
        return shown.length === 1 && r.top >= 0 && r.bottom <= innerHeight && shown[0].scrollWidth <= shown[0].clientWidth + 1
      }, line)
      check(visible, '회상이 접혔거나 두 번 보인다')
      await press('.sf-past')
      check(await page.evaluate((memory) => {
        const pop = document.querySelector('#pop[open]')
        const first = pop?.querySelector('.sm-sheet > .sn-told:first-child')
        return first?.innerText.includes(memory) && first.getBoundingClientRect().bottom <= innerHeight && pop.innerText.split(memory).length === 2
      }, memory), '자세히에서 회상이 맨 앞에 한 번만 나오지 않는다')
      await press('#pop .space .icon')
      await press('.sf-pick:last-child')
      await press('.sn-main:visible')
      check(await page.evaluate(() => s.seasonAt === 33), '회상을 읽은 뒤 맨 아래 보기를 고를 수 없다')
    } catch (error) {
      check(false, String(error).split('\n')[0])
    }

    w.at(`${name} 큰일`)
    try {
      await page.goto(site.url)
      await page.waitForTimeout(600)
      const aid = await page.evaluate(() => {
        for (let seed = 1; seed < 20; seed++) {
          s = startFamily({ name: '지우' }, seed)
          s.flags.vowed = []
          while (s.turn < 80) {
            const c = current(s)
            if (c?.kind === 'season' && s.since && s.affair) {
              view = 'game'
              render()
              const n = document.querySelector('.sf-aid')
              if (n) return n.dataset.key
            }
            c ? autoItem(s, c, autoPolicy('balance')) : weekTick(s)
          }
        }
      })
      check(aid, '큰일이 있는데 시간표를 여는 단추가 한 번도 안 나온다')
      await page.waitForTimeout(800)
      await w.inspect()
      check((await page.locator('.sf-pick').count()) >= 2, '붉은 단추가 나오면서 보기가 없어졌다')
      await press(`[data-sn="hand"][data-key="${aid}"]:visible`)
      const [what, card] = aid.split(':')
      if (phone) check(await page.evaluate(([what, card]) => s.queue[0].pick?.[what] === card && s.queue[0].pick.at !== 'dir', [what, card]), '시간표에 도움이 되는 카드가 안 골라져 있다')
      else check(await page.locator(`[data-sn="${what}"][data-key="${card}"][aria-pressed="true"]`).count(), '시간표에 도움이 되는 카드가 안 골라져 있다')
      // 바뀌는 것이 있는 보기에는 늘 한마디가 붙고, ‘자세히’는 손가락으로 누를 만하고, 문자 알림은 제자리에 두 줄까지만 뜬다.
      const story = await page.evaluate(() => {
        s = startFamily({ name: '지우' }, 1)
        s.flags.vowed = []
        let bare = 0
        const seen = new Set()
        while (s.turn < 30) {
          const c = current(s)
          if (c?.kind === 'story' && !affairByOpen(c.id)) {
            const kept = JSON.stringify(s)
            render()
            document.querySelectorAll('#under .fl-pick:not(.dare):not(:disabled)').forEach((n, i) => (bare += !!flow.shown?.[i]?.chips?.length && !n.querySelector('.fl-marks')?.textContent.trim()))
            const more = document.querySelector('.fl-detail')
            if (more) seen.add(Math.round(more.offsetHeight))
            s = JSON.parse(kept)
          }
          current(s) ? autoItem(s, current(s), autoPolicy('balance')) : weekTick(s)
        }
        render()
        buzzbox.arrive({ id: 'x', from: s.name, sent: 0, said: [[0, '나 오늘 학원 끝나고 친구들이랑 떡볶이 먹고 가도 돼?'], [0, '돈은 있어. 할머니가 주신 거 아직 남았어']], turn: s.turn, week: 1, at: '4:10' })
        const note = document.querySelector('#buzz-note button'),
          words = note.querySelector('span')
        // 가족 줄의 별 붙인 부탁은 한 해 내내 짧은 꼴이다. 다른 말과 달마다 번갈아 와서 몇 달을 돌려 본다.
        const now = s.turn
        s.asks = { y: year(s), star: 0, from: {}, list: [{ who: 'child', key: 'table', need: 84, lv: 3 }] }
        const stars = Array.from({ length: 6 }, (_, k) => ((s.turn = now + k), wayWord(s).replace(/<[^>]+>/g, ''))).filter((t) => t.includes('★'))
        s.turn = now
        return { stars, bare, low: Math.min(...seen), out: note.offsetHeight > document.querySelector('#road').clientHeight + 1 || words.scrollHeight > words.clientHeight + 2 }
      })
      check(story.stars.length && story.stars.every((t) => t.length < 22), `별 붙인 부탁이 길다: ${story.stars[0]}`)
      check(!story.bare, `바뀌는 것이 있는데 아무 말도 없는 보기 ${story.bare}개`)
      check(story.low >= 44, `‘자세히’의 높이가 ${story.low}px`)
      check(!story.out, '문자 알림이 제자리나 두 줄을 넘친다')
    } catch (error) {
      check(false, String(error).split('\n')[0])
    }
  }
  if (w.faults.size) (bad++, w.faults.print())
  await page.close()
}
await browser.close()
console.log(bad ? `틀린 것 ${bad}가지` : '○ 계절 화면')
process.exit(bad ? 1 : 0)
