'use strict'
// 자라는 단계. 하루하루와 고른 일이 경험치로 쌓이고, 다 차면 단계가 오르며 셋 가운데 하나를 고른다. 화면(DOM)은 모른다.
//   grow.week(s, 한 주)        그 주의 저녁과 시험에서 쌓인 몫. 다 찼으면 고를 일을 줄 맨 앞에 세운다(course.js 의 weekTick)
//   grow.deed(s, 수치, 누가)   고른 일에서 쌓인 몫. 잘 풀린 일이 이어지면 더 쌓인다(calendar.js 의 choose)
//   grow.now(s)                지금 모습 { lv, xp, need, run, no, name, next, left }. no 는 화분 그림의 차례다
//   grow.open(s, 일)           고르는 화면에 놓을 것 { lv, up, was, now, cards }
//   grow.take(s, 일, n)        고른 것을 받는다. grow.auto(s, 일) 은 제일 급한 것을 고른다
//   grow.push(s, 수치)         오래가는 카드가 이대로 가면 닿는 곳을 얼마나 옮기나(course.js 의 pressure)
//   grow.learn(s, 과목)        오래가는 카드가 저녁 공부를 몇 배로 만드나(course.js 의 passWeek)
// 저장은 s.grow { lv, xp, run, kept } 하나다. 없던 저장은 지금 달까지 살았으면 닿았을 단계에서 시작한다.
{
  // 화분의 모습이 바뀌는 단계. 첫 번째는 첫 달 안에 온다.
  const forms = [
      [1, '씨앗'],
      [2, '새싹'],
      [5, '어린잎'],
      [10, '줄기'],
      [17, '꽃봉오리'],
      [26, '꽃'],
      [37, '열매'],
      [50, '풍년'],
    ],
    need = (lv) => Math.min(112, 22 + lv * 7),
    formOf = (lv) => forms.findLastIndex(([at]) => lv >= at),
    fresh = () => ({ lv: 1, xp: 0, run: 0, kept: {} }),
    most = 3
  const of = (s) => (s.grow ||= fresh()),
    kept = (s, id) => s.grow?.kept?.[id] || 0

  // ── 고를 것 ──
  // 바로 좋아지는 것. fx 는 이야기의 보기와 같은 글이라 높은 수치에서는 덜 오른다.
  const lesson = (k, name) => ({ id: 'up' + k, icon: 'self:' + k, name, fx: skills[k] + '+2', lack: (s) => (normOf(s) + 8 - s[skills[k]]) / 30 }),
    soon = [
      lesson(0, '책 한 권 다 읽기'),
      lesson(1, '수학 문제집 끝내기'),
      lesson(2, '영어 단어 백 개'),
      lesson(3, '사회 지도 그리기'),
      lesson(4, '과학 공책 채우기'),
      { id: 'rest', icon: 'rest', name: '늦잠 푹 자기', fx: '피로-7', lack: (s) => (s.피로 - 42) / 30 },
      { id: 'laugh', icon: 'hobby:1', name: '실컷 웃고 놀기', fx: '스트레스-6', lack: (s) => (s.스트레스 - 42) / 30 },
      { id: 'drive', icon: 'hobby:5', name: '“나 이거 해 볼래”', fx: '열정+5', lack: (s) => (62 - s.열정) / 30 },
      { id: 'talk', icon: 'family', name: '밤늦게까지 수다', fx: '신뢰+5', lack: (s) => (66 - s.신뢰) / 30 },
      { id: 'pal', icon: 'hobby:1', name: '친구들 집에 부르기', fx: '친구+6', lack: (s) => (52 - s.친구) / 30 },
      { id: 'self', icon: 'hobby:4', name: '알아서 숙제하기', fx: '자율+4', lack: (s) => (52 - s.자율) / 40 },
      { id: 'steady', icon: 'rest', name: '아침마다 이불 개기', fx: '성실+4', lack: (s) => (52 - s.성실) / 40 },
      { id: 'me', icon: 'rest', name: '나도 하루 쉬기', fx: '체력+8 예민-5', lack: (s) => (52 - s.체력) / 25 },
      { id: 'two', icon: 'family', name: '둘이 커피 한잔', fx: '부부+5', lack: (s) => (58 - s.부부) / 25, if: (s) => !on(s, 'separate') },
      { id: 'cash', icon: 'coin', name: '코트 주머니의 비상금', fx: '현금+40', lack: (s) => (300 - s.현금) / 400 },
    ]
  // 졸업할 때까지 가는 것. 같은 것을 세 번까지 겹쳐 고를 수 있다.
  const flair = (k, name) => ({ id: 'flair' + k, icon: 'self:' + k, name, gain: `저녁 ${skills[k]} 공부가 4% 더 잘돼요`, lack: (s) => (normOf(s) + 10 - s[skills[k]]) / 30 + 0.12 }),
    long = [
      flair(0, '글이 술술 읽힌다'),
      flair(1, '수학 감을 잡는다'),
      flair(2, '영어가 들린다'),
      flair(3, '뉴스가 재미있다'),
      flair(4, '왜 그런지 궁금하다'),
      { id: 'sleep', icon: 'rest', name: '머리만 대면 잔다', gain: '피곤함이 늘 2 덜 쌓여요', push: ['피로', -2], lack: (s) => (s.피로 - 38) / 30 },
      { id: 'shake', icon: 'hobby:3', name: '금방 털고 일어난다', gain: '스트레스가 늘 2 덜 쌓여요', push: ['스트레스', -2], lack: (s) => (s.스트레스 - 38) / 30 },
      { id: 'spark', icon: 'hobby:2', name: '하고 싶은 게 많다', gain: '의욕이 늘 2 높아요', push: ['열정', 2], lack: (s) => (66 - s.열정) / 30 },
      { id: 'warm', icon: 'hobby:1', name: '친구가 잘 따른다', gain: '친구 사이가 늘 3 좋아요', push: ['친구', 3], lack: (s) => (56 - s.친구) / 30 },
      { id: 'still', icon: 'hobby:4', name: '한번 앉으면 안 일어난다', gain: '집중력이 늘 3 높아요', push: ['집중', 3], lack: (s) => (62 - s.집중) / 35 },
      { id: 'fast', icon: 'hobby:4', name: '하나를 알려 주면 둘을 안다', gain: '경험치가 10% 더 쌓여요', lack: () => 0.3 },
    ],
    // 화분의 모습이 바뀌는 날에만 나온다.
    big = [
      { id: 'brain', icon: 'hobby:4', name: '공부 머리가 트인다', fx: '국어+1.5 수학+1.5 영어+1.5 사회+1.5 과학+1.5', lack: (s) => (normOf(s) + 12 - mean(skills.slice(0, 5).map((k) => s[k]))) / 25 + 0.3 },
      { id: 'house', icon: 'family', name: '식구들이 똘똘 뭉친다', fx: '신뢰+5 다른신뢰+5 부부+5', lack: (s) => (64 - Math.min(s.신뢰, s.다른신뢰, s.부부)) / 25 },
      { id: 'body', icon: 'hobby:3', name: '몸도 마음도 튼튼해진다', fx: '피로-12 스트레스-9 열정+6', lack: (s) => (Math.max(s.피로, s.스트레스) - 40) / 22 },
      { id: 'own', icon: 'hobby:5', name: '스스로 하는 아이가 된다', fx: '자율+6 성실+5 집중+5', lack: (s) => (56 - Math.min(s.자율, s.성실, s.집중)) / 25 },
      { id: 'purse', icon: 'coin', name: '붓던 적금을 탄다', fx: '현금+150', lack: (s) => (350 - s.현금) / 350 },
    ],
    book = Object.fromEntries([...soon.map((c) => ({ ...c, rank: 1 })), ...long.map((c) => ({ ...c, rank: 2 })), ...big.map((c) => ({ ...c, rank: 3 }))].map((c) => [c.id, c]))

  // ── 셈 ──
  const push = (s, key) => sum(long.filter((c) => c.push?.[0] === key).map((c) => c.push[1] * kept(s, c.id))),
    learn = (s, sub) => 1 + kept(s, 'flair' + sub) * 0.04
  function add(s, n) {
    const g = of(s),
      got = Math.max(1, Math.round(n * (1 + kept(s, 'fast') * 0.1)))
    g.xp += got
    return got
  }
  // 막힌 저녁에도 배운 것이 있다. 땡땡이친 저녁에는 없다.
  const nightWorth = (n) => (n.out === -1 ? 0 : n.out === 2 ? 3 : n.out != null ? 2 : n.type === 'rest' ? 0.5 : 1)
  function week(s, beat) {
    if (s.turn > lastTurn(s)) return 0
    const tests = beat.slips.filter((x) => ['exam', 'report'].includes(x.kind)).length
    const got = add(s, sum(beat.nights.map(nightWorth)) + tests * 12)
    call(s)
    return got
  }
  const worth = (moved) => sum(moved.filter(([k]) => !moneyKeys.includes(k)).map(([k, n]) => (badWhenHigh.includes(k) ? -n : n)))
  function deed(s, moved, by = '') {
    const g = of(s),
      n = worth(moved)
    // 저절로 지나간 일은 이어진 셈에 넣지 않는다.
    if (!by) g.run = n > 0 ? g.run + 1 : 0
    return add(s, (6 + limit(n, 0, 14)) * (by ? 0.5 : 1 + Math.min(4, Math.max(0, g.run - 1)) * 0.15))
  }
  const full = (s) => of(s).xp >= need(of(s).lv)
  // 시험을 보는 주, 아무 일도 없어야 하는 주, 고비가 온 주에는 다음 주로 미룬다. 쌓인 것은 그대로 남는다.
  const quiet = (s) => s.end || s.hush > 0 || examPhase(s) === 0 || s.queue.some((q) => q.crisis || q.kind === 'end' || (q.kind !== 'story' && (q.week ?? 0) <= s.week && !['season', 'notice'].includes(q.kind)))
  function call(s) {
    if (!full(s) || quiet(s) || s.queue.some((q) => q.kind === 'grow')) return
    s.queue.unshift({ kind: 'grow', week: s.week })
  }
  function now(s) {
    const { lv, xp, run } = of(s),
      no = formOf(lv),
      next = forms[no + 1]
    return { lv, xp, need: need(lv), run, no, name: forms[no][1], next: next?.[1] || '', left: next ? next[0] - lv : 0 }
  }
  // 같은 단계에서는 언제 열어도 같은 셋이 나온다. 껐다 켜서 다시 뽑을 수 없다.
  function deal(s) {
    const up = of(s).lv + 1,
      luck = (tag) => roll(s, 'grow/' + tag, up),
      open = (list) => list.filter((c) => (!c.if || c.if(s)) && kept(s, c.id) < (book[c.id].rank === 2 ? most : Infinity)),
      out = [],
      take = (list, tag) => {
        const rest = open(list).filter((c) => !out.includes(c.id))
        if (rest.length) out.push(rest[Math.floor(luck(tag) * rest.length)].id)
      }
    if (formOf(up) > formOf(up - 1)) for (const n of [0, 1, 2]) take(big, 'big' + n)
    else {
      // 하나는 지금 제일 아쉬운 것 셋 가운데서, 하나는 절반쯤 오래가는 것으로 나온다.
      take(open(soon).toSorted((a, b) => b.lack(s) - a.lack(s)).slice(0, 3), 'need')
      take(luck('long') < 0.55 ? long : soon, 'mid')
      take(luck('more') < 0.2 ? long : soon, 'any')
    }
    return out
  }
  const cardOf = (s, id) => {
    const { rank, icon, name, gain = '', fx = '' } = book[id]
    return { id, rank, icon, name, gain, fx, chips: fx ? effectChips(s, fx) : [], n: kept(s, id) + 1, most: rank === 2 ? most : 0 }
  }
  function open(s, item) {
    item.cards ||= deal(s)
    const { lv } = of(s)
    return {
      lv,
      up: lv + 1,
      was: formOf(lv),
      now: formOf(lv + 1),
      name: forms[formOf(lv + 1)][1],
      grown: formOf(lv + 1) > formOf(lv),
      // 셋 가운데 하나는 아이가 고르고 싶은 것이다. 그걸 골라 주면 조금 더 좋아한다.
      wish: Math.floor(roll(s, 'grow/wish', lv + 1) * item.cards.length),
      cards: item.cards.map((id) => cardOf(s, id)),
    }
  }
  function take(s, item, n) {
    const g = of(s),
      v = open(s, item),
      c = v.cards[n]
    if (!c) return null
    const moved = joinMoved(c.fx ? applyEffects(s, c.fx) : [], n === v.wish ? applyEffects(s, '열정+1 신뢰+1') : [])
    g.xp = Math.max(0, g.xp - need(g.lv))
    g.lv++
    if (c.rank > 1) g.kept[c.id] = kept(s, c.id) + 1
    s.queue = s.queue.filter((q) => q !== item)
    if (v.grown) note(s, `${s.name} ${g.lv}단계, ${v.name}`, `화분이 ‘${v.name}’${particle(v.name, '이/가')} 됐다. 이날 고른 것은 ‘${c.name.replace(/[“”]/g, '')}’였다.`, 'living')
    return { ...v, card: c, moved, wished: n === v.wish }
  }
  // 자동 부모는 제일 급한 것을 고르고, 비슷하면 아이가 바라는 것을 고른다.
  function best(s, item) {
    const v = open(s, item),
      score = v.cards.map((c, n) => book[c.id].lack(s) + (n === v.wish ? 0.1 : 0))
    return score.indexOf(Math.max(...score))
  }
  const auto = (s, item) => take(s, item, best(s, item))
  // 골라 둔 카드. 수첩에 놓는다.
  const shelf = (s) => Object.entries(of(s).kept).filter(([id]) => book[id]).map(([id, n]) => ({ ...cardOf(s, id), n }))
  // 이 칸이 없던 저장. 지금까지 산 달만큼 자란 것으로 친다. 받은 적 없는 카드는 주지 않는다.
  function adopt(z) {
    const g = fresh()
    let left = Math.max(0, z.turn - START) * 68
    while (left >= need(g.lv)) left -= need(g.lv++)
    g.xp = Math.floor(left / 2)
    z.grow = g
  }
  globalThis.grow = { week, deed, now, open, take, auto, best, push, learn, shelf, adopt, call, need, forms, book }
}
