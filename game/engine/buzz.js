'use strict'
// 아이가 보내는 문자. 날짜를 멈추지 않는다. 언제 무엇이 오고, 답하면 무엇이 움직이고, 답을 안 하면 어떻게 되는지가 여기 있다.
//   buzz.week(s)       한 주에 한 번 course.js 의 weekTick 이 부른다. 새 문자나 재촉이 왔으면 그 칸을 돌려준다
//   buzz.picks(s, r)   지금 보낼 수 있는 답. 없으면 빈 줄
//   buzz.reply(s, r, i) 답장. 움직인 수치는 r.moved 에 남는다
//   buzz.morePicks(s, r), buzz.follow(s, r, i) 같은 자리에서 한마디 더. 수치나 날짜는 움직이지 않는다
//   buzz.line(s)       전에 주고받은 말이나 답이 없던 일을 아이가 다시 꺼내는 저녁
//   buzz.back(s, id)   전에 한 답이 몇 번째였나. 안 했으면 null. 이어지는 문자의 if 에서 쓴다
// 받은 문자는 s.buzz 에 이름을 넣은 글째로 남는다. 나중에 단짝이 바뀌거나 글을 고쳐도 지난 대화는 그대로다.
//   { id, turn, week, at 보낸 때, from 보낸 사람, said [[누가, 글]], back 고른 답, sent 처음에 온 말의 수, late 재촉했나, shut 끝났나, seen 열어 봤나, moved, note }
//   누가: 0 아이, 1 나, 2 사진(장소|설명), 3 읽음 표시, 4 지운 메시지
//
// buzzTalks 의 한 갈래(story/buzzlines.js)
//   id, st [0 초등, 1 중학교, 2 고등학교, 3 재수], if, months
//   when   -1 시험 앞, 0 시험 치는 주, 1 끝난 뒤 한 주        day  'school' 학교 가는 때, 'break' 방학
//   phone  'any' 폴더폰으로도 보낸다, 'none' 폰이 없는 아이만, 'all' 누구나. 안 적으면 스마트폰이 있어야 한다
//   from   폰이 없을 때 누구 폰으로 보냈나                    at   보낸 때
//   low    무거운 일이 있을 때도 온다        warm  나랑 사이가 괜찮을 때만        far  나랑 멀어졌을 때만
//   dorm   기숙사에서 보낸다                 done  수능을 본 뒤에만              work  고3에 회사에 다니는 아이만
//   soon   때가 되면 다른 문자보다 먼저 온다    quick  이번 주에만 답할 수 있다
//   slot   지금 시간표에 이 활동이 있는 아이에게만 첫 이야기가 온다
//   once   같은 상황에서 갈리는 대화들. 이 중 하나만 겪는다
//   crowd  애들과 어울리는 얘기. 따돌림을 겪는 동안에는 안 온다
//   lines  글이면 아이가 한 말, ['나', 글] 은 내가 한 말, ['사진', 장소, 설명, 나온 사람/표정]
//   back   [{ say, then, fx, mark, not: { then, fx }, more: [{ say, then }] }] not 은 그 방식(mark)을 싫어하는 아이의 대답이다
//   late   답이 없을 때 아이가 하는 말. false 면 재촉하지 않는다
const buzz = (() => {
  const listOf = (v) => (v == null ? [] : Array.isArray(v) ? v : [v])
  const talkOf = (id) => buzzTalks.find((t) => t.id === id)
  const wordsOf = (() => {
    const kept = new Map()
    return (t) => kept.get(t) ?? kept.set(t, [t.lines, t.from, t.back].map((v) => JSON.stringify(v, (_, x) => (typeof x === 'function' ? String(x) : x))).join(' ')).get(t)
  })()
  // 폰: 0 없다, 1 폴더폰, 2 스마트폰. 중학교 2학년부터는 어느 집이나 스마트폰이 있는 것으로 친다.
  const phoneOf = (s) => (hasSmart(s) ? 2 : on(s, 'folder') ? 1 : 0)
  // 진로 칸을 두고 다툰 뒤 아이가 먼저 말을 걸지 않는 동안에는 새 톡도, 재촉도 오지 않는다.
  // 이미 받은 문자는 남겨 둔다.
  const silent = (s) => s.turn < s.cruxMute?.until
  // 문자가 올 수 있는 때인가. 폰을 맡아 두었거나, 기숙 학원과 캠프와 연수에 가 있으면 안 온다.
  const canText = (s) =>
    !(silent(s) || on(s, 'nightTook') || on(s, 'phoneHeld') || atCamp(s) || (s.holiday?.kind === 3 && s.holiday.turn === s.turn) || (year(s) === 10 && s.repeatMode === 3 && !s.sat))
  // 학년이 오를수록 자주 온다. 한 판에 서른 번쯤이다.
  const gapOf = (s) => (year(s) >= 9 ? [6, 5] : stage(s) > 1 ? [8, 6] : stage(s) ? [10, 7] : [8, 6])
  // 이만큼 답이 없으면 아이가 재촉하고, 그러고도 네 주가 지나면 그 얘기는 끝난다.
  const lateAfter = (s) => (early(s) ? 6 : 4)
  const byRobot = () => typeof autoOn === 'function' && autoOn()

  function fits(s, t) {
    const phone = phoneOf(s),
      when = examPhase(s),
      words = wordsOf(t),
      field = onField(s)
    // 중2 3월에 폰을 사 줄 때까지는 새 문자가 안 온다. 아직 없는 폰으로 보낸 것처럼 보인다.
    if (year(s) === 5 && !on(s, 'phone') && !on(s, 'folder')) return false
    if (silent(s) || !t.st.includes(stage(s)) || (t.months && !t.months.includes(month(s)))) return false
    if (t.slot && !has(s, t.slot)) return false
    if (t.phone === 'none' ? phone : !t.phone ? phone < 2 : t.phone === 'any' && !phone) return false
    if (t.exam && !t.exam(thisExam(s))) return false
    if (t.when != null ? ![t.when].flat().includes(when) || crux.away(s) : when === 0) return false
    if ((t.day === 'school' && !schoolToday(s)) || (t.day === 'break' && !isVacation(s))) return false
    if (!!t.done !== finished(s) || !!t.work !== field || (dormTerm(s) && !t.dorm)) return false
    if (on(s, 'separate') && /\{(짝|다른부모)\}/.test(words)) return false
    if (palSoreNow(s) && words.includes('{친구')) return false
    // 반에서 혼자 남은 아이는 애들과 몰려다니는 얘기를 하지 않는다.
    if (t.crowd && (shunned(s) || affairFaces[s.affair?.id]?.for === '따돌림')) return false
    if (on(s, 'hired') && collegeTalk.test(words)) return false
    // 새벽까지 폰을 하는 큰일을 겪는 동안에는 밤에 온 문자가 이상하게 읽힌다.
    if ((s.affair || s.omen)?.id === 'night' && /밤|새벽/.test(t.at)) return false
    if ((t.warm && s.신뢰 < 42) || (t.far && s.신뢰 >= 48)) return false
    if (!t.low && affairHeavy(s)) return false
    return !t.if || !!t.if(s)
  }
  // 앞의 아이 때 본 문자는 되도록 뒤로 미룬다. 그 표는 화면이 이야기와 같은 자리에 적는다(flow.js 의 meetStory).
  const metBefore = (s, id) => !!s.flags.met?.includes?.('buzz:' + id)
  // 앞의 아이 때 본 문자는 때가 됐어도 먼저 오지 않는다. 10월의 마중과 옛날 문자가 집마다 똑같이 왔다.
  const dueNow = (s, t) => !!t.soon && !metBefore(s, t.id)
  function pick(s) {
    const mutes = affairMutes(s),
      seen = new Set(s.buzz.map((r) => r.id)),
      once = new Set(buzzTalks.filter((t) => t.once && seen.has(t.id)).map((t) => t.once))
    let best = null
    for (const t of buzzTalks) {
      if (seen.has(t.id) || once.has(t.once) || !fits(s, t) || mutes.some((m) => m.test(wordsOf(t)))) continue
      // 늘 보던 일상 대화도 아이마다 우선순위를 달리한다. 지난 답과 이어지는 대화와 시험 주는 그대로 둔다.
      const rare = !t.soon && t.when == null && roll(s, 'buzz/ours/' + t.id, 0) < 0.4
      const score = roll(s, 'buzz/' + s.week + t.id) + (dueNow(s, t) ? 3 : 0) + (t.when != null ? 0.6 : t.far ? 0.15 : 0) +
        (t.months || t.if || t.slot ? 0.3 : 0) + (t.slot?.startsWith('hobby:') ? 0.4 : 0) - (rare ? 0.65 : 0) - (metBefore(s, t.id) ? 1.5 : 0)
      if (!best || score > best.score) best = { t, score }
    }
    return best?.t
  }
  // 대답을 고르는 사이에 새 학기가 시작되더라도 처음 얘기하던 친구 이름을 쓴다.
  const sayAt = (s, r, text) => tell(s, text, r.pal ? { 친구: r.pal } : null)
  const written = (s, r, lines) =>
    listOf(typeof lines === 'function' ? lines(s) : lines).map((l) => {
      if (typeof l === 'string') return [0, sayAt(s, r, l)]
      if (l[0] === '삭제') return [4, '삭제된 메시지입니다.']
      if (l[0] === '사진') return [2, l[1] + '|' + sayAt(s, r, l[2]) + (l[3] ? '|' + l[3] : '')]
      return [1, sayAt(s, r, l[1])]
    })
  // 내리 두 번 답을 못 받은 아이는 재촉도 잘 안 한다.
  const tired = (s) => s.buzz.length > 2 && s.buzz.slice(-3, -1).every((r) => r.back == null) && roll(s, 'buzz/tired' + s.week) < 0.65
  function week(s) {
    const now = weekNo(s),
      rows = (s.buzz ||= []),
      last = rows.at(-1)
    if (last && last.back == null && !last.shut) {
      const t = talkOf(last.id)
      if (last.late ? now - last.late >= 4 : now - last.week >= (t?.quick ? 1 : lateAfter(s))) {
        // 집에서 보낸 문자를 기숙사에 가서, 기숙사에서 보낸 문자를 집에 와서 재촉하지 않는다.
        const moved = dormTerm(s) !== dormTerm({ ...s, turn: last.turn })
        if (last.late || moved || !t || t.late === false || !!t.done !== finished(s) || byRobot() || !canText(s) || s.hush > 0 || tired(s)) last.shut = true
        else {
          last.late = now
          last.said.push(...written(s, last, t.late ?? nagWords(s, last.seen)))
          last.seen = false
          return last
        }
      }
      return null
    }
    s.buzzAt ??= now + 2 + Math.floor(roll(s, 'buzz/first') * 5)
    if (now < s.buzzAt || s.hush > 0 || !canText(s)) return null
    const t = pick(s)
    if (!t) return null
    const [least, more] = gapOf(s)
    s.buzzAt = now + least + Math.floor(roll(s, 'buzz/gap' + s.week) * more)
    const row = {
      id: t.id,
      turn: s.turn,
      week: now,
      at: t.at,
      from: !phoneOf(s) && t.from ? tell(s, t.from) : s.name,
      ...(wordsOf(t).includes('{친구}') ? { pal: tell(s, '{친구}') } : {}),
      back: null,
    }
    row.said = written(s, row, t.lines)
    row.sent = row.said.length
    rows.push(row)
    return row
  }
  // 늦게라도 하는 답. 무슨 얘기였든 통한다.
  const nagWords = (s, seen) => buzzWords.nags[seen ? 'read' : 'unread'][Math.min(2, stage(s))]
  const optionsOf = (s, r) => (r.back != null || r.shut || !s.buzz?.includes(r) ? [] : r.late ? buzzWords.sorry[Math.min(2, stage(r))] : talkOf(r.id)?.back || [])
  const picks = (s, r) => optionsOf(s, r).map((p) => sayAt(s, r, p.say))
  function reply(s, r, i) {
    const p = optionsOf(s, r)[i]
    if (!p) return null
    const like = p.not ? likes(s, p.mark) : 0,
      won = like < 0 ? p.not : p
    let then = won.then,
      fx = won.fx || ''
    r.back = i
    r.seen = true
    r.said.push([1, sayAt(s, r, p.say)])
    // 사이가 많이 멀어진 아이는 읽기만 하고 답을 안 할 때가 많다. 그래도 답을 한 만큼은 남는다.
    const cold = s.신뢰 < 34 && /신뢰\+/.test(fx) && roll(s, 'buzz/cold' + r.id) < 0.6
    if (cold) {
      then = null
      fx = fx.replace(/신뢰\+[\d.]+/, '신뢰+1')
      r.said.push([3, '읽음'])
    }
    r.said.push(...written(s, r, then))
    if (!cold && !r.late && won.more?.length) r.backAt = weekNo(s)
    r.moved = applyEffects(s, fx)
    for (const [k, n] of readEffects(fx))
      if (k === '신뢰') (s.root ||= {}).신뢰 = limit((s.root.신뢰 || 0) + n * 0.25, -22, 14)
    slideCare(s, r.moved)
    // 아이가 어떤 답을 좋아하는지 보인 문자는 단서가 된다. 다음에 고를 때 떠오른다(nature.js 의 hintOf).
    if (like && !cold) {
      const say = tell(s, buzzWords.clues[p.mark][like > 0 ? 1 : 0]),
        clue = ((s.clues ||= {})[p.mark] ||= { n: 0, turn: s.turn, say })
      Object.assign(clue, { n: clue.n + 1, turn: s.turn, say })
      r.note = say
    }
    if (cold) r.note = tell(s, '{아이}이/가 읽고 답을 안 했다. 그래도 내가 보낸 말은 봤다.')
    return r
  }
  // 창을 닫았다 다시 열어도 같은 주에는 이어 쓸 수 있다. 다음 주로 넘어가면 옛 대화로 남겨 둔다.
  function moreOf(s, r) {
    if (!r || r !== s.buzz?.at(-1) || r.late || r.shut || r.follow != null || r.backAt !== weekNo(s)) return []
    return talkOf(r.id)?.back[r.back]?.more || []
  }
  const morePicks = (s, r) => moreOf(s, r).map((p) => sayAt(s, r, p.say))
  function follow(s, r, i) {
    const p = moreOf(s, r)[i]
    if (!p) return null
    r.follow = i
    r.said.push([1, sayAt(s, r, p.say)], ...written(s, r, p.then))
    return r
  }
  // 초등·중등에 한 번씩만, 몇 주 전에 실제로 주고받은 말이 저녁에 돌아온다.
  // 방금 주고받은 대화나 ‘읽음’으로 끝난 말, 뒤늦은 사과는 약속으로 세지 않는다.
  function remembered(s, rows, told) {
    if (year(s) >= 6 || affairLow(s) || rows.at(-1)?.back == null) return null
    for (let i = rows.length - 1; i >= 0; --i) {
      const r = rows[i], gap = weekNo(s) - r.week
      if (gap > 32) break
      if (gap < 6 || r.back == null || r.late || r.shut || told.includes(r.id) || r.said?.at(-1)?.[0] !== 0) continue
      const echo = buzzWords.recall[r.id]
      // 낯을 가리는 동안에도 무슨 말이 서운했는지 알려 준 날의 사과는 돌려준다.
      if (!echo || (s.신뢰 < 45 && !['unsend', 'doorstep'].includes(r.id))) continue
      const line = echo(s, r)
      if (!line) continue
      told.push(r.id)
      return { place: 'living', who: 'me', face: 'home', run: 'talk', emote: '♪', ...line, act: 'buzz', recall: r.id, text: tell(s, line.t), moved: [] }
    }
    return null
  }
  function line(s) {
    const rows = s.buzz || [], st = stage(s),
      told = (s.buzzTold ||= [])
    if (!rows.length || silent(s) || byRobot() || dormTerm(s) || awayNow(s) || s.hush > 0) return null
    // 한 학교급에 한 번. 옛 저장에는 학교급 표시가 없어 이미 말한 문자로 확인한다.
    const once = '@' + st
    if (told.includes(once) || rows.some((r) => stage(r) === st && told.includes(r.id))) return null
    const answer = remembered(s, rows, told)
    if (answer) {
      told.push(once)
      return answer
    }
    const late = rows.slice(-2)
    if (late.length < 2 || late.some((r) => !r.shut || r.back != null || told.includes(r.id)) || told.filter((id) => id[0] === '#').length >= 3) return null
    // 폰을 빌려 쓰던 시절의 서운함은 한 번만. 새 폰을 산 직후에는 빌려 보낸 문자로 타박하지 않는다.
    if (!phoneOf(s) && told.some((id) => id[0] === '#' && buzzWords.lines[+id.slice(1)]?.none)) return null
    if (phoneOf(s) && late.some((r) => r.from && r.from !== s.name)) return null
    const open = buzzWords.lines.filter((r, i) =>
        r.st.includes(st) && !!r.none === !phoneOf(s) && (!r.if || r.if(s)) && !told.includes('#' + i) &&
        (!r.read || late.every((m) => m.seen)) && (!r.lent || late.every((m) => / 폰$/.test(m.from) && m.from !== '할머니 폰')) && !(on(s, 'separate') && r.t.includes('{다른부모}')) && !(on(s, 'voiceWord') && r.t.includes('‘감자’'))
      ),
      row = pickOne(s, 'buzz/line', unmetRows(s, 'buzz', open))
    if (!row) return null
    told.push(...late.map((r) => r.id), '#' + buzzWords.lines.indexOf(row), once)
    lineRead('buzz', row)
    return { place: 'dinner', who: 'me', face: 'sulky', run: 'rest', emote: '...', ...row, act: 'buzz', text: tell(s, row.t), moved: [] }
  }
  // 뒤늦은 사과는 외박 허락이나 약속으로 세지 않는다.
  const back = (s, id) => (s.buzz || []).find((r) => r.id === id && !r.late)?.back ?? null
  // 아이가 어릴 때 제 폰으로 처음 보낸 문자. 몇 해 뒤에 다시 꺼낸다.
  const first = (s) => (s.buzz || []).find((r) => year(r) < 6 && r.from === s.name && r.said[0][0] === 0)
  // 아직 안 열어 봤거나, 열어 보고 답을 안 한 것
  const waits = (s) => (s.buzz || []).filter((r) => r.back == null && !r.shut)
  const fresh = (s) => (s.buzz || []).filter((r) => !r.seen).length
  return { week, picks, reply, morePicks, follow, line, back, first, waits, fresh, talkOf, fits, phoneOf }
})()
