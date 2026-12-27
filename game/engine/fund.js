'use strict'
// 대학 통장. 초6 봄에 하나 만들어 다달이 붓고, 급할 때는 깰지 말지 고민하고, 졸업하는 날 정리해서 첫 등록금을 낸다.
// 돈은 s.대학통장 에, 넣고 뺀 자취는 s.fund 에 있다. 달을 닫을 때 course.js 가 fundMonth 를 부른다.
const fundSteps = [0, 5, 10, 20, 30, 50]
// 사립대 등록금 어림값. 학교마다 다른 진짜 값은 붙은 뒤에 offerCosts 가 셈한다.
// 이만큼 모이면 흐르는 줄에서 한 번 말한다.
const fundMarks = [100, 300, 500, 1000, 1500, 2000, 3000]
const fundGoals = [
  [410, '한 학기'],
  [820, '한 해'],
  [1640, '두 해'],
  [3280, '네 해'],
]
// 이야기에서 다달이 넣을 돈을 정한다. 통장이 없으면 만든다.
function openFund(s, each) {
  if (s.fund) {
    if (each < s.fund.each) s.fund.cut = s.turn
    return void (s.fund.each = each)
  }
  s.fund = { each, from: s.turn, book: [], missed: 0, told: {} }
  s.대학통장 = 0
  fundBook(s, 0, '통장을 만들었다')
}
function fundBook(s, n, why, kind = '') {
  s.fund.book.push({ turn: s.turn, n: Math.round(n), why, kind })
}
// 이번 달에 넣을 돈. 통장이 비어 있으면 월급날에 못 넘어간다.
const fundSaving = (s) => (s.fund && !s.fund.closed && s.현금 >= 0 ? s.fund.each : 0)
function fundMonth(s, n) {
  const f = s.fund
  if (!f || f.closed) return
  const before = s.대학통장
  if (n) {
    f.missed = 0
    s.대학통장 += n
    fundBook(s, n, '', 'in')
  } else if (f.each) {
    f.missed++
    fundBook(s, 0, '', 'miss')
    // 돈이 모자란 해에는 넣었다 못 넣었다 한다. 그때마다 말하면 같은 줄로 들리니 못 넣은 얘기는 반년에 한 번만 한다.
    const last = Math.max(...Object.entries(f.told).map(([k, turn]) => (k.startsWith('miss') ? turn : -99)), -99)
    if ((f.missed === 1 || f.missed === 3) && s.turn - last > 5) fundSay(s, 'miss' + f.missed)
  }
  // 설날이 든 1월을 닫을 때 넣는다. 말은 설을 쇠고 난 2월에 나온다.
  if (month(s) === 1) {
    s.대학통장 += 10
    fundBook(s, 10, '세뱃돈', 'gift')
    if (!f.say) fundSay(s, 'gift')
  }
  // 이자는 한 해 3%쯤. 한 해에 한 번 붙는다.
  if (month(s) === 12) {
    const extra = Math.round(s.대학통장 * 0.026)
    s.대학통장 += extra
    if (extra) fundBook(s, extra, '이자', 'rate')
  }
  const step = fundMarks.findLast((v) => before < v && s.대학통장 >= v)
  if (step) fundSay(s, 'at' + step)
}
// 흐르는 줄에서 할 말과 그 일이 있던 달. 다른 줄에 밀려 몇 달 뒤에 나올 수도 있다.
const fundSay = (s, key) => void Object.assign(s.fund, { say: key, sayAt: s.turn })
// 통장에 넣거나 뺀 돈이 이야기에서 나오면 자취를 남긴다. applyEffects 뒤에 부른다.
function fundMoved(s, moved, why) {
  const n = moved.find(([k]) => k === '대학통장')?.[1]
  if (n && s.fund) fundBook(s, n, why, n < 0 ? 'out' : 'back')
}
const fundLines = {
  at100: [
    'bank',
    'couple',
    (s) =>
      s.fund?.each === 0
        ? '다달이 넣지도 못하는데 세뱃돈하고 이자가 쌓여서 대학 통장이 100만 원을 넘었다. {짝}이/가 화면을 찍어서 나한테 보냈다.'
        : '대학 통장이 100만 원을 넘었다. {짝}이/가 화면을 찍어서 나한테 보냈다. 모으면 모이기는 하는구나 싶다.',
  ],
  at300: [
    'kitchenNight',
    'me',
    '{짝}이/가 은행 앱을 열어서 보여 줬다. 대학 통장에 300만 원이 모였다. 한 학기 등록금이 400만 원쯤이라니 아직 그것도 안 되지만 그래도 뿌듯했다.',
  ],
  at500: [
    'dinner',
    'family',
    '대학 통장이 500만 원을 넘었다. {아이}이/가 이거 지금 쓰면 안 되는 거냐고 은근히 물었다. 사고 싶은 게 있는 눈치인데 안 된다고 잘라 말했다.',
  ],
  at1000: [
    'kitchenNight',
    'couple',
    '{짝}이/가 케이크를 사 왔다. 대학 통장이 천만 원을 넘었다고 한다. 케이크 살 돈도 통장에 넣지 싶었지만 오늘은 그냥 좋아하기로 했다.',
  ],
  at1500: [
    'kitchenNight',
    'couple',
    '{아이}이/가 잠든 뒤에 {짝}과/와 맥주를 한 캔씩 마셨다. 대학 통장이 1,500만 원을 넘어서 둘이 축하하기로 했다.',
  ],
  at2000: [
    'kitchenNight',
    'couple',
    '은행 앱 비밀번호를 바꿨다. 대학 통장에 2천만 원이 넘게 모였는데, 여태 비밀번호가 {아이} 생일이라 {아이}도 알고 있었다.',
  ],
  at3000: [
    'playground',
    'couple',
    '대학 통장이 3천만 원을 넘었다. {짝}이/가 차 한 대 값이라고 했다. 아무리 급해도 이 돈은 없는 셈 치기로 했다.',
  ],
  miss1: [
    'kitchenNight',
    'meOnly',
    '월급날인데 대학 통장으로 갈 돈이 모자라서 이체가 안 됐다고 문자가 왔다. 이런 문자는 받을 때마다 기운이 빠진다.',
  ],
  miss1b: [
    'living',
    'couple',
    '이번 달도 대학 통장에 돈을 못 넣었다. {짝}이/가 다음 달에 두 배로 넣자고 하는데, 지난번에도 똑같은 말을 해서 못 믿겠다.',
  ],
  miss1c: [
    'kitchenNight',
    'meOnly',
    '대학 통장에 또 한 달을 못 넣었다. 월급이 들어오자마자 카드값이랑 학원비로 다 나갔다. 다음 달부터는 월급날 바로 떼어 놓아야겠다.',
  ],
  miss3: [
    'kitchenNight',
    'meOnly',
    '대학 통장에 세 달째 돈을 못 넣었다. 급한 데부터 막다 보니 자꾸 밀린다. {아이}한테는 아직 말 안 했다.',
  ],
  miss3b: [
    'kitchenNight',
    'couple',
    '{짝}과/와 식탁에 앉아 카드 명세서를 한 줄씩 봤다. 대학 통장에 또 몇 달을 못 넣어서 줄일 데를 찾는데, 뺄 만한 게 없어서 답답했다.',
  ],
  miss3c: [
    'kitchenNight',
    'meOnly',
    '이번 달에는 은행 앱을 한 번도 안 열었다. 대학 통장에 돈을 못 넣은 지 몇 달 돼서, 들여다봐야 속만 상한다.',
  ],
  gift: [
    'living',
    'child',
    '{아이}이/가 모아 둔 세뱃돈에서 10만 원을 떼어 대학 통장에 넣으라고 줬다. 나머지는 쓸 데가 있다고 한다. 달라고도 안 했는데 먼저 내놓아서 좀 놀랐다.',
  ],
  lump: [
    'kitchenNight',
    'couple',
    '남은 돈을 대학 통장으로 옮겼다. {짝}도 사고 싶은 게 있었던 것 같은데 잘했다고 했다. 다음 달에는 {짝} 것도 하나 사야겠다.',
  ],
  dip: [
    'kitchenNight',
    'meOnly',
    '대학 통장에서 100만 원을 꺼냈다. 앱이 ‘정말 꺼내시겠어요?’ 하고 또 물어서 잠깐 망설였다. 형편이 풀리면 꼭 다시 채워 놓을 생각이다.',
  ],
}
// 사이가 틀어진 부부는 케이크를 사거나 맥주를 같이 마시지 않는다. 금액마다 다른 말을 한다.
const fundCold = (s, full) => {
  const head = `대학 통장이 ${{ 1000: '천만 원', 1500: '1,500만 원' }[full] || full / 1000 + '천만 원'}을 넘었다. `
  if (full === 1000) return head + '{짝}한테 보여 줄까 하다가 요즘 서로 말도 잘 안 해서 그냥 앱을 닫았다.'
  if (on(s, 'separate')) return head + '화면을 찍어서 {짝}한테 보냈다. 이튿날 ‘고생했네’ 하고 답이 왔다.'
  return (
    head +
    {
      1500: '화면을 찍어서 {짝}한테 보냈다. 읽었다는 표시만 뜨고 답이 없다. 저녁에 냉장고를 여니 맥주가 두 캔 들어 있었다.',
      2000: '가계부에 숫자만 적어 놨더니 이튿날 그 옆에 {짝} 글씨로 동그라미가 쳐져 있었다.',
      3000: '{짝}도 봤을 텐데 둘 다 그 얘기를 안 했다. 밤에 가계부를 펴 보니 {짝}이/가 먼저 적어 놨다.',
    }[full]
  )
}
// 넘은 지 몇 달 지나서야 하는 말. 지금 든 돈을 그대로 적어서 통장 화면과 어긋나지 않게 한다.
const fundLate = {
  100: '모으면 모이기는 하는구나 싶다.',
  300: (n) => (n < 410 ? '아직 한 학기 등록금도 안 되는데 뿌듯했다.' : '첫 학기 등록금은 낼 수 있겠다.'),
  500: (n) => (n < 820 ? '한 학기 등록금은 되겠다 싶어' : '한 해 등록금은 되겠다 싶어') + ' 마음이 좀 놓였다.',
  1000: '한 해 등록금은 넘는데 네 해를 생각하면 아직 멀었다.',
  1500: '다달이 빠져나갈 때는 아까웠는데 그래도 넣길 잘했다.',
  2000: '{아이}한테는 얼마 있는지 말 안 했다. 알면 노트북부터 바꿔 달라고 할 거다.',
  3000: '아무리 급해도 이 돈은 없는 셈 치기로 했다.',
}
// 흐르는 화면에 섞이는 한 줄. ruleLine 과 같은 모양이다.
function fundLine(s) {
  if (s.hush > 0 || !fundLines[s.fund?.say]) return null
  const said = s.fund.say,
    full = said.startsWith('at') ? +said.slice(2) : 0
  // 넘었다고 말하기 전에 그 돈을 꺼냈거나, 말이 밀리는 동안 다음 금액까지 넘었으면 말하지 않는다. 얼마 전에 넣는 돈을 줄이기로 한 집에는 못 넣었다는 말도 하지 않는다.
  if ((full && (s.대학통장 < full || s.대학통장 >= (fundMarks.find((v) => v > full) ?? 1e9))) || (said.startsWith('miss') && s.turn - (s.fund.cut ?? -9) < 4)) return void (s.fund.say = '') || null
  // sayAt 이 없는 옛 저장은 언제 일인지 몰라서 늦은 말로 한다. 돈을 못 넣은 달이나 세뱃돈 얘기는 철이 지나면 안 한다.
  const late = s.turn - (s.fund.sayAt ?? -99) > 1
  if (!full && late) return void (s.fund.say = '') || null
  // 그 뒤에 통장에 든 돈을 말하는 이야기를 겪었으면 같은 말을 또 하지 않는다.
  if (full && ['u-short', 'u-count'].some((id) => s.seen?.[id] >= s.fund.sayAt)) return void (s.fund.say = '') || null
  const cold = full >= 1000 && (s.부부 < 32 || on(s, 'separate')),
    // 같은 일이 또 생기면 다른 말로 한다. 준비한 말을 다 했으면 말하지 않는다.
    // 따로 사는 동안에는 {짝}이 옆에 앉아 있는 말(miss1b, miss3b, at300)을 하지 않는다.
    key = [said, said + 'b', said + 'c'].find((k) => fundLines[k] && s.fund.told[k] == null && !(/^miss\db$/.test(k) && on(s, 'separate')))
  s.fund.say = ''
  if (!key) return null
  s.fund.told[key] = s.turn
  const [place, who, text] = late || (full === 300 && on(s, 'separate'))
    ? ['kitchenNight', 'meOnly', `은행 앱을 열어 보니 대학 통장에 ${fundMan(s.대학통장)} 원이 있다. ${typeof fundLate[full] === 'function' ? fundLate[full](s.대학통장) : fundLate[full]}`]
    : cold
    ? ['kitchenNight', 'meOnly', fundCold(s, full)]
    : fundLines[key]
  return {
    act: 'fund',
    text: tell(s, text),
    out: null,
    day: null,
    key: '',
    place,
    who,
    face: /^miss|dip/.test(key) ? 'uneasy' : 'home',
    run: 'walk',
    emote: '',
    light: '',
    moved: [],
  }
}
// 통장에 찍힌 줄. 다달이 넣은 것은 한 해씩 묶는다.
function fundRows(s) {
  const rows = []
  let have = 0
  const years = [...new Set(s.fund.book.map((r) => Math.floor(r.turn / 12)))]
  for (const y of years) {
    const list = s.fund.book.filter((r) => Math.floor(r.turn / 12) === y),
      put = list.filter((r) => r.kind === 'in'),
      miss = list.filter((r) => r.kind === 'miss').length,
      by = (r) => ({ when: stamp({ turn: r.turn }), why: r.why, n: r.n, kind: r.kind })
    const add = (row) => {
      have += row.n
      rows.push({ ...row, have })
    }
    for (const r of list.filter((r) => r.turn === s.fund.from && !r.kind)) add(by(r))
    if (put.length)
      add({ when: grades[y], why: `돈을 ${put.length}번 넣음`, n: sum(put.map((r) => r.n)), kind: 'in' })
    if (miss) add({ when: grades[y], why: `돈을 못 넣은 달이 ${monthsWord(miss)}`, n: 0, kind: 'miss' })
    for (const r of list.filter((r) => ['out', 'back', 'gift', 'rate', 'pay'].includes(r.kind))) add(by(r))
  }
  return rows
}
const fundReach = (have) => fundGoals.findLast(([v]) => have >= v)
// 졸업하고 남은 돈이 몇 학기 등록금인지. 아이가 실제로 내는 한 학기 값으로 센다. 예전 저장에는 그 값이 없어 평균으로 센다.
function fundLeft(paid) {
  if (!(paid.term > 0)) return (fundReach(paid.left)?.[1] || '') && fundReach(paid.left)[1] + ' 치'
  const n = Math.floor(paid.left / paid.term)
  return n >= paid.rest ? '졸업할 때까지 낼' : n >= 8 ? '네 해 치' : n >= 6 ? '세 해 치' : n >= 4 ? '두 해 치' : n >= 2 ? '한 해 치' : n ? '한 학기 치' : ''
}
const fundMan = (n) => Math.round(n).toLocaleString('ko-KR') + '만'
// 졸업하는 날. 봄에 갈 학교에 낼 돈을 대학 통장, 살림 통장, 학자금 대출 차례로 낸다. endings.js 의 enroll 이 부른다.
function settleTuition(s, cost) {
  const need = cost?.need || 0,
    had = s.대학통장 || 0,
    from = Math.min(had, need),
    cash = Math.min(need - from, Math.max(0, s.현금)),
    loan = need - from - cash
  // 통장을 만든 적이 없는 집에도 큰일에서 받은 돈은 있다. 그런 집에는 적을 장부가 없다.
  if (from && s.fund) fundBook(s, -from, (cost.free ? '첫 학기에 쓸 돈' : '첫 등록금') + (cost.deposit ? '과 자취방 보증금' : ''), 'pay')
  s.대학통장 = had - from
  s.현금 -= cash
  const paid = { turn: s.turn, need, had, from, cash, loan, left: s.대학통장, ...(cost?.free && { free: true }) }
  if (need && !cost.free) Object.assign(paid, { term: cost.fee - cost.aid, rest: (cost.terms || 8) - 1 })
  if (s.fund) s.fund.closed = paid
  return paid
}
// 결말의 돈 이야기에 붙는 한 줄
function fundEnding(s) {
  const f = s.fund?.closed
  if (!f || !f.had) return ''
  if (!f.need)
    return f.had >= 100
      ? `대학 통장에는 ${fundMan(f.had)} 원이 그대로 있다. 어디에 쓸지는 {아이}이/가 정하기로 했다.`
      : ''
  if (f.free)
    return f.loan
      ? '대학 통장을 다 털고도 첫 학기에 쓸 돈이 모자랐다.'
      : f.cash
        ? '등록금은 0원이었지만 대학 통장을 다 털고도 살림 통장에서 더 보탰다.'
        : `등록금이 0원이라 첫 학기에 쓸 돈을 내고도 대학 통장에 ${fundMan(f.left)} 원이 남았다.`
  if (f.loan) return '대학 통장을 다 털고도 첫 등록금이 모자랐다.'
  const reach = fundLeft(f)
  return reach
    ? `첫 등록금을 내고도 대학 통장에 ${reach} 등록금이 더 남았다.`
    : f.cash
      ? '대학 통장을 다 털고, 모자란 등록금은 살림 통장에서 보탰다.'
      : `첫 등록금은 ${stamp({ turn: s.fund.from })}부터 부은 대학 통장에서 냈다.`
}
// 한 번이라도 돈을 넣은 집만 은행에 간다.
const fundWaits = (s) => !!s.fund?.closed && !s.fund.closed.seen && s.fund.book.some((r) => r.n > 0)

// 다달이 넣을 돈을 고르는 자리라서 지금 한 달에 얼마가 남는지부터 알아야 한다.
const leftNow = (s) => {
  const n = typeof monthMoney === 'function' ? Math.round(monthMoney(s, true).net) : 0
  return n > 0 ? ` 요즘 우리 집은 한 달에 ${n}만 원이 남는다.` : n < 0 ? ` 요즘 우리 집은 한 달에 ${-n}만 원이 모자란다.` : ''
}
// 통장을 연 날은 신청만 한다. 월말 정산 전에는 한 푼도 옮기지 않는다.
// 첫날 적은 장래 희망을 읽은 집에서만 그날 한 말을 다시 꺼낸다.
// 통장을 {짝}이/가 혼자 만들어 온 집(home)에서는 {아이}이/가 은행에 간 적이 없다. 은행이나 오는 길 얘기를 하지 않는다.
function newFundTalk(s, home) {
  if (s.flags.survey && s.flags.hope === '의사') return '“의대 가는 돈이야?” {아이}이/가 물었다. “아니, 네가 고른 학교.” 통장에 자기 이름이 맞는지 다시 본다.'
  if (s.flags.survey && s.flags.hope === '건강하게만') return '“건강하게만 자라면 된다며?” {아이}이/가 묻는다. “그렇지.” “그럼 나 오늘 일찍 잘게. 숙제는 내일 해도 되지?”'
  return ({
    coach: '“여기서 축구화 사도 돼?” “대학 가서.” {아이}이/가 내 발 옆에 제 발을 대 본다. “그땐 몇 신을까?”',
    shop: '“이거 모아서 문방구 열면 안 돼?” 나는 안 된다고 하려다 문방구 하나 내려면 얼마나 드는지부터 찾아봤다.',
    radio: '“청취자 여러분, 방금 제 통장이 생겼습니다.” ' + (home ? '{아이}이/가 숟가락에 대고 말했다. 첫 사연은 {짝}이/가 보낸 걸로 하잔다.' : '{아이}이/가 은행에서 뽑아 온 번호표에 사인을 해 줬다. 첫 방송 기념이란다.'),
    diner: '“대학 가면 밥도 이걸로 사 먹어?” “넌 뭐 먹을 건데?” ' + (home ? '저녁을 방금 먹고도 일주일 치 메뉴를 읊는다.' : '가는 내내 일주일 치 메뉴를 들었다.') + ' 수요일만 빼고 다 떡볶이다.',
    record: '“대학까지 며칠 남았어?” {아이}이/가 계산기를 두드렸다. “윤년까지 쳐야 되는데.” 나는 이번 달만 생각하기로 했다.',
    beetle: '“곤충 연구하러 산에 가는 차비도 여기서 줘?” {아이}이/가 통장에 장수풍뎅이 스티커를 하나 붙였다. “내 건지 알아보려고.”',
    comic: '통장 비닐에 {아이}이/가 작은 용 한 마리를 그렸다. 돈을 지키는 중이란다. 입에서 불이 나오는데 지폐는 괜찮겠지.',
    rich: '“내 이름인데 나는 못 써?” 고개를 끄덕였더니 이번엔 {아이}이/가 통장을 안고 묻는다. “그럼 {나}도 못 쓰는 거지?”',
  })[firstSpring.key(s)]
}
// 월말 전에 수첩에서 금액을 바꾸거나 입금을 건너뛴 집도 있다. 세뱃돈을 월 납입액으로 세지 않는다.
function firstFundLine(s) {
  const money = s.대학통장 || 0
  if (!s.fund) return '“대학 가려면 얼마나 모아야 해?” {아이}이/가 물었다. 은행에서 들은 숫자를 말하려다 일단 내 옆에 앉혀 봤다.'
  const saved = s.fund.book?.findLast((r) => r.kind === 'in' && r.n > 0)
  if (!money) {
    if (s.fund.missed) return '이번 달엔 잔액이 모자라 대학 통장에 돈이 안 넘어갔다. {아이}이/가 통장 첫 줄의 0을 손으로 가렸다. “다음 달부터 세자.”'
    if (s.fund.each) return '“아직 비어 있는데?” {아이}이/가 대학 통장을 들이민다. 달력에 다음에 돈 넣을 날을 같이 표시했다.'
    return '빈 대학 통장을 들여다보던 {아이}이/가 “0도 숫자긴 하지” 했다. 그러고는 비닐 안에 동전 하나를 밀어 넣었다.'
  }
  const amount = money.toLocaleString('ko-KR') + '만 원'
  if (!saved && s.fund.book?.some((r) => r.kind === 'gift' && r.n === money)) return '세뱃돈이 들어와 대학 통장 잔액이 ' + amount + '이 됐다. {아이}이/가 “그럼 내가 나 대학 보내는 거네?” 하며 어깨를 폈다.'
  const gifted = s.fund.book?.find((r) => r.kind === 'gift' && r.n > 0)
  if (saved && gifted && saved.n + gifted.n === money)
    return '우리가 넣은 ' + saved.n + '만 원에 세뱃돈 ' + gifted.n + '만 원까지, 대학 통장에 ' + amount + '이 모였다. {아이}이/가 두 줄 사이에 손가락을 올렸다. “여기부터는 내가 낸 거야.”'
  const start = '대학 통장에 ' + amount + '이 찍혔다. '
  if (s.현금 < 0) return start + '내 통장에는 마이너스가 붙었다. {아이}이/가 두 통장을 포개 보더니 “이러면 얼마야?” 한다.'
  if (saved && !s.fund.each) return start + '“다음 달도 똑같아?” 잠깐 쉬기로 했다고 하니 {아이}이/가 통장에도 방학이 있냐고 물었다.'
  if (saved && saved.n !== s.fund.each) return start + '“다음 달도 똑같아?” 다음 달에는 ' + s.fund.each + '만 원이라고 했더니 {아이}이/가 달력에 작은 글씨로 적어 뒀다.'
  if (saved?.n === 30) return start + (s.temper.order
    ? '달력을 보니 다음 달에도 30만 원이라고 적혀 있다. 맨 밑에서 {아이} 글씨를 찾았다. ‘비밀번호는 내가 정함.’'
    : '“나 내일부터 대학 갈래.” 어제까지는 방학이 길었으면 좋겠다더니, 통장을 보고 마음이 바뀌었다.')
  return start + '“내 거면 지금 찾아도 돼?” {아이}이/가 물었다. {짝}이/가 대학 통장을 장롱 위로 올렸다.'
}
const storiesFund = [
  {
    id: 'u-open',
    // u-raise 는 중1 5월부터 온다. 그 전에 어느 집이나 통장을 만든다.
    from: '초5-9',
    to: '중1-3',
    week: 2,
    if: (s) => !s.fund,
    must: true,
    topic: '돈',
    place: 'bank',
    who: 'couple',
    tone: 'listen',
    alarm: 'pay',
    // 대학 등록금 종이를 받은 자리가 집마다 다르다(base.js 의 faceStory). 둘째를 키우는 집에는 처음 꼴만 온다.
    faces: [
      {
        if: (s) => !elderKid(s),
        who: 'child', face: 'proud',
        title: '돼지 저금통을 안고 간 은행',
        text: (s) => '{아이}이/가 돼지 저금통을 안고 은행에 따라왔다. 동전을 세던 직원이 대학 통장도 만들라며 종이를 내민다. 대학 4년 등록금이 3,280만 원이란다. 저금통에서는 4만 1,350원이 나왔다. “조금 모자라네.” {아이}이/가 말했다.' + leftNow(s),
        pick: [
          { say: '다달이 10만 원씩 넣어 보기로 한다', then: (s) => '매달 10만 원씩 보내기로 했다. 저금통 돈은 {아이}이/가 지폐로 바꿔서 도로 안고 왔다. ' + newFundTalk(s) },
          { say: '큰맘 먹고 다달이 30만 원씩 넣는다', then: (s) => '매달 30만 원씩 보내기로 했다. 이름을 적는데 손이 잠깐 멈췄다. {아이}은/는 저금통보다 통장이 가볍다고 했다. ' + newFundTalk(s) },
          { say: '통장만 만들고 돈은 형편을 봐서 넣는다', then: (s) => '통장 첫 줄에 0원이 찍혔다. 저금통 돈이라도 넣을까 했더니 {아이}이/가 돼지를 꽉 안았다. ' + newFundTalk(s) },
        ],
        again: true,
      },
      {
        if: (s) => !elderKid(s),
        place: 'kitchenNight', who: 'partner', face: 'home',
        title: '{짝}이/가 혼자 만들어 온 통장',
        text: (s) => '저녁을 다 먹었는데 {짝}이/가 통장을 하나 꺼냈다. 겉에 {아이} 이름이 찍혀 있다. 직원이 보여 준 종이에 대학 4년 등록금이 3,280만 원이라 그냥 나올 수가 없었단다. 아직 0원이다. 얼마씩 넣을지는 나랑 정하려고 기다렸단다.' + leftNow(s),
        pick: [
          { say: '“한 달에 10만 원으로 시작하자”', then: (s) => '달력 25일마다 ‘10’이라고 적었다. {짝}은/는 그럼 다 모으는 데 몇 년이냐고 물었다가 대답을 안 들었다. ' + newFundTalk(s, true), place: 'kitchenNight' },
          { say: '“이왕 하는 거 30만 원씩 넣자”', then: (s) => '{짝}이/가 나를 한 번 더 쳐다봤다. 매달 30만 원씩 보내기로 했다. 둘 다 커피를 반으로 줄이기로 했다. ' + newFundTalk(s, true), place: 'kitchenNight' },
          { say: '“통장은 두고 돈은 나중에 넣자”', then: (s) => '{짝}이/가 고개를 끄덕이고 통장을 식탁에 내려놨다. ' + (s.현금 < 0 ? '마이너스부터 메우고 천천히 넣기로 했다. ' : '언제부터 넣을지는 나중에 정하기로 했다. ') + newFundTalk(s, true), place: 'kitchenNight' },
        ],
        again: { then: '이체 날짜부터 안 정하면 첫 달부터 잊는다. 겪어 봐서 안다. 월급날 바로 다음 날로 정했다. {짝}은/는 월급이 하루 만에 20만 원 줄어든 것 같다고 했다. 쓰던 카드를 하나 없애기로 했는데 누구 카드를 없앨지는 아직 못 정했다.' },
      },
    ],
    title: '{아이} 대학 통장 만들기',
    // 둘째를 키우는 집은 {첫째} 앞으로 이 통장을 한 번 만들어 봤다.
    text: (s) =>
      elderKid(s)
        ? '은행에 갔더니 직원이 {아이} 앞으로 대학 통장을 만들라며 ‘대학 4년 등록금 3,280만 원’이라고 적힌 종이를 보여 줬다. {첫째} 때도 본 종이다. ' +
          (s.elder.college ? '그때는 설마 했다. {짝}이/가 작게 말했다. “저거 진짜더라.”' : '{첫째}은/는 대학에 안 가서 그때 모은 돈은 방 보증금이 됐다. {아이}은/는 아직 모른다.')
        : '은행에 갔더니 직원이 {아이} 앞으로 대학 통장을 하나 만들라고 권했다. 보여 준 종이에 ‘대학 4년 등록금 3,280만 원’이라고 나와 있었다. 많이 드는 ' +
          '줄은 알았지만 숫자로 보니 {짝}도 나도 놀랐다.' + leftNow(s),
    pick: [
      {
        say: '한 달에 10만 원씩 넣는다',
        thought: '열두 번 넣으면 120만 원',
        mark: '아끼기',
        fx: '부부+3 짜증+3',
        fund: 10,
        tip: '이제 다달이 대학 통장으로 10만 원이 가요. 수첩의 ‘우리 집’에서 바꿀 수 있어요.',
        then: (s) =>
          elderKid(s)
            ? '{첫째} 통장하고 헷갈리지 않게 겉에 {이름} 이름을 크게 적었다. 10만 원씩 넣어서는 모자란다는 걸 이제 안다. 그래도 하나도 없는 것보다는 낫다. {아이}한테 보여 줬더니 “{형}은/는 얼마 모았어?”부터 물었다.'
            : '통장에 ‘{아이} 대학 등록금’이라고 적었다. 매달 10만 원씩 보내기로 했다. ' + newFundTalk(s),
      },
      {
        say: '한 달에 30만 원씩 넣는다',
        thought: '열두 번 넣으면 360만 원',
        mark: '돈',
        fx: '부부+5 짜증+6',
        fund: 30,
        tip: '이제 다달이 대학 통장으로 30만 원이 가요. 수첩의 ‘우리 집’에서 바꿀 수 있어요.',
        then: (s) => '매달 30만 원씩 보내기로 했다. 아직 첫 입금도 안 했는데 {아이}이/가 통장을 가져갔다. ' + newFundTalk(s),
      },
      {
        say: '통장만 만들고 돈은 나중에 넣는다',
        thought: '수첩에서 나중에 바꿔요',
        mark: '기다리기',
        fx: '짜증-3 부부-3',
        fund: 0,
        tip: '형편이 될 때 수첩의 ‘우리 집’에서 넣기 시작할 수 있어요.',
        then: (s) => '통장 첫 줄에 0원이 찍혔다. ' + (s.현금 < 0 ? '마이너스부터 메우고 천천히 넣기로 했다. ' : '언제부터 넣을지는 나중에 정하기로 했다. ') + newFundTalk(s),
      },
    ],
  },
  {
    id: 'u-raise',
    from: '중1-5',
    to: '고2-2',
    if: (s) => s.fund && s.fund.each <= 10 && s.현금 > 1300,
    weight: 4,
    topic: '돈',
    place: 'living',
    who: 'family',
    face: 'home',
    alarm: 'pay',
    title: '대학 통장에 더 넣을까?',
    text: '통장 두 개를 나란히 펴 놨다. 하나는 {아이} 대학 통장이다. {짝}이랑/랑 저녁 내내 얼마를 옮길지 얘기했는데, {아이}이/가 옆에서 식탁을 톡톡 두드린다. “우리 오늘 고기 먹는 거 아니었어?”',
    pick: [
      {
        say: '이제 대학 통장에 30만 원씩 넣는다',
        mark: '아끼기', only: -1,
        fx: '부부+3 짜증+4',
        fund: 30,
        then: '자동이체를 30만 원으로 바꿨다. 저녁은 고기 대신 달걀말이를 했더니 {아이}이/가 제일 큰 조각을 집으며 물었다. “대학 가면 맨날 고기 먹어도 돼?”',
        face: 'giggle',
      },
      {
        say: '대학 통장에 500만 원을 한꺼번에 넣는다',
        mark: '돈',
        fx: '현금-500 대학통장+500 부부+4 짜증+4',
        memo: '남은 돈을 한꺼번에 넣음',
        who: 'couple',
        then: '막상 500만 원을 보내려니 손이 떨려서 {짝}이랑/랑 같이 눌렀다. 남은 돈이 확 줄었으니 이번 주는 냉장고에 있는 걸로 먹기로 했다.',
      },
      {
        say: '셋이 고기를 먹으러 간다',
        mark: '함께',
        fx: '현금-18 신뢰+5 의욕+4 부부+2',
        place: 'snack',
        tag: '동네 고깃집',
        face: 'cheer',
        then: '고깃집에서 {아이}이/가 자기가 굽겠다고 집게를 안 내놓았다. 제일 잘 구운 건 우리 접시에 한 점씩 놓더니 세 번째부터는 전부 자기 입으로 가져갔다.',
      },
    ],
  },
  {
    id: 'u-cut',
    from: '초6-8',
    to: '고3-8',
    if: (s) => s.fund?.each > 0 && s.fund.missed >= 3,
    weight: 5,
    topic: '돈',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'tired',
    alarm: 'chat',
    title: '대학 통장에 돈이 안 들어갔다',
    text: '대학 통장 자동이체가 세 달 연속으로 안 됐다. 월급날마다 잔액이 부족하다는 문자가 온다. {짝}은/는 그 문자만 와도 가슴이 철렁한다고 한다. 이대로 둘 수는 ' +
      '없을 것 같다.',
    pick: [
      {
        say: '한 달에 넣는 돈을 5만 원으로 줄인다',
        mark: '아끼기',
        fx: '부부+4 짜증-2 체력-4',
        fund: 5,
        no: (s) => s.fund?.each <= 5 && '벌써 한 달에 5만 원이에요.',
        then: '{짝}이랑/랑 밤 한 시까지 카드값을 줄줄이 적어 놓고 5만 원을 남겼다. {짝}은/는 적어도 안 끊긴 게 어디냐고 한다. 한 해에 60만 원이다. {아이}한테는 따로 말을 안 했다.',
        tone: 'smile',
      },
      {
        say: '형편이 나아질 때까지 돈을 안 넣는다',
        mark: '쉬게',
        fx: '현금+25 짜증-6 부부-6',
        fund: 0,
        then: '자동이체를 껐다. 부엌 서랍에 모아 둔 25만 원까지 털어서 카드값을 안 밀리고 냈다. {짝}은/는 한번 끊으면 다시 못 넣는다고 한다. 대학 통장 잔액은 그날부터 그대로다.',
      },
      {
        say: '배달 음식을 끊고 넣던 만큼 넣는다',
        mark: '아끼기',
        fx: '현금+30 체력-5 신뢰-2',
        who: 'family',
        place: 'dinner',
        face: 'uneasy',
        then: (s) => '배달 앱을 지웠다. ' + (highs[highKind(s)].dorm ? '두 주 만에 집에 온 {아이}이/가 왜 또' : '4일째 저녁에 {아이}이/가 왜 계속') + ' 카레냐고 물었다. 돈을 좀 아껴야 한다고 했더니 그럼 내일은 다른 걸로 해 달란다. 날마다 해 ' +
          '먹이는 게 생각보다 보통 일이 아니다.',
      },
    ],
  },
  {
    id: 'u-mine', keepAnswer: true,
    from: '중1-10',
    to: '중3-12',
    if: (s) => s.대학통장 >= 120,
    weight: 3,
    topic: '돈',
    place: 'kitchenNight',
    who: 'child',
    face: 'proud',
    alarm: 'talk',
    title: '“대학 통장, 내 돈이잖아”',
    text: (s) => '{아이}이/가 자기 노트북을 사 달라고 한다. 89만 원이다. ' +
      (s.현금 >= 89 ? '대학 갈 때 사자고 했더니' : '지금은 돈이 모자란다고 했더니') +
      ' 대학 통장을 들고 왔다. “어차피 나 대학 갈 때 쓸 돈이잖아. 조금만 미리 쓰면 안 돼?”',
    pick: [
      {
        say: '대학 통장에서 꺼내 사 준다',
        mark: '돈',
        fx: '대학통장-89 의욕+6 집중-4',
        memo: '{아이} 노트북',
        then: '노트북을 사 줬다. {아이}이/가 대학 가서 살 걸 미리 산 거니까 그때는 안 사 줘도 된다고 약속했다. 인강 보는 데 쓴다더니 저녁마다 방에서 게임 소리가 난다.',
        face: 'cheer',
      },
      {
        say: '“안 돼. 스무 살 때 쓸 돈이야”',
        mark: '규칙', plain: true,
        fx: '신뢰-4 꾸준+3',
        then: '그 돈은 네가 스무 살 때 쓸 돈이라고 했더니 {아이}이/가 지금도 자기 돈 아니냐고 우겼다. 하도 그럴듯하게 말해서 거의 넘어갈 뻔했다. 결국 안 사 ' +
          '줬더니 며칠을 졸졸 따라다니면서 그 얘기를 했다.',
        who: 'family',
        face: 'giggle',
      },
      {
        say: '통장을 며칠 {아이}에게 맡겨 본다',
        mark: '맡기기',
        need: '신뢰>=60',
        fx: '스스로+7 신뢰+3 짜증+4',
        then: '{아이}이/가 통장을 3일 들고 다니더니 도로 가져왔다. 숫자를 보니까 아까워서 못 쓰겠다고 한다. 노트북은 나중에 사도 된단다. 언제 이렇게 컸나 싶었다.',
        face: 'quiet',
      },
    ],
  },
  {
    id: 'u-uncle',
    from: '중3-5',
    to: '고2-7',
    months: [5, 6, 7],
    if: (s) => s.대학통장 >= 450 && !on(s, 'separate'),
    weight: 4,
    topic: '가족',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'listen',
    alarm: 'phone',
    title: '{짝} 동생이 돈을 빌려 달란다',
    text: (s) => '{짝} 동생한테서 전화가 왔다. 가게 보증금이 모자라서 추석까지만 400만 원을 빌려 달라고 한다. {짝}은/는 전화를 끊고도 휴대폰을 내려놓지 못했다. ' +
      (s.현금 >= 400 ? '“생활비는 그대로 두고, {아이} 대학 통장에서 잠깐만 빌리면 안 될까?”'
        : '살림 통장으로는 모자란다. {짝}이/가 {아이} 대학 통장을 꺼내 왔다.'),
    pick: [
      {
        say: '대학 통장에서 400만 원을 보낸다',
        mark: '함께',
        fx: '대학통장-400 부부+8',
        memo: '{짝} 동생한테 빌려줌',
        next: 'u-uncle-back:5',
        then: '저녁에 문자가 왔다. ‘정말 고맙습니다. 추석 전에 꼭 갚을게요.’ {짝}이/가 나한테도 고맙다고 했다. 믿고 보내기는 했는데 솔직히 좀 걱정이다.',
      },
      {
        say: '빌려주지 않고 100만 원만 그냥 준다',
        mark: '돈',
        fx: '현금-100 부부+3 짜증+4',
        then: '빌려주고 속 끓이느니 조금 주는 게 낫다고 들었다. 100만 원을 그냥 보태 줬더니 동생네에서 곶감을 한 상자 보냈다. 가게는 ' +
          '조금 더 작은 데로 얻었다고 한다.',
        place: 'kitchen',
        who: 'family',
      },
      {
        say: '“이 돈은 안 돼. {아이} 거야”',
        mark: '규칙',
        fx: '부부-8 짜증+3',
        then: '{짝}은/는 알았다고 하고 베란다에 나가서 전화를 했다. 유리문 너머로 고개를 여러 번 숙이는 게 보였다. 들어와서는 먼저 잔다고 하고 불을 껐다.',
        who: 'partner',
        tone: 'tired',
      },
    ],
  },
  {
    id: 'u-uncle-back',
    chain: true,
    topic: '가족',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'awkward',
    alarm: 'talk',
    title: '빌려준 돈이 안 들어온다',
    text: '추석은 벌써 지났다. {짝} 동생네 가게는 문을 열었는데, 추석 전에 갚겠다던 400만 원은 안 들어왔다. “오늘도 전화를 안 받네.” {짝}이/가 말했다. 그러면서 그 가게가 몇 시까지 하는지 찾아보고 있다.',
    pick: [
      {
        say: '셋이 동생네 가게에 저녁을 먹으러 간다',
        mark: '함께',
        fx: '대학통장+250 현금-6 부부+4',
        memo: '{짝} 동생이 갚음',
        place: 'snack',
        tag: '동생네 고깃집',
        who: 'family',
        then: '가게가 잘되는지 자리가 거의 찼다. 나올 때 {짝} 동생이 봉투를 내밀었다. 250만 원이었다. 나머지는 설까지 주겠다고 하는데 {짝}이/가 됐다고 했다. ' +
          '다 못 받은 건 아깝지만 {짝}이/가 내 눈치를 보며 고맙다고 해서 더 말하지 않았다.',
        risk: {
          word: '동생네 가게가 문을 닫았으면',
          p: 0.35,
          fx: '부부-4 짜증+6 현금-3',
          place: 'street',
          tag: '동생네 가게 앞',
          who: 'family',
          tone: 'tired',
          then: '동생네 가게 유리문에 ‘임대’라고 붙어 있었다. {아이}이/가 배고프다고 해서 옆 가게에서 국수를 먹고 왔다. 돈도 돈이지만 {짝} 얼굴이 말이 아니라서, ' +
            '빌려준 돈 얘기는 그냥 접기로 했다.',
        },
      },
      {
        say: '내가 돈을 갚아 달라고 문자를 보낸다',
        mark: '나서기',
        fx: '대학통장+400 부부-7',
        memo: '{짝} 동생이 갚음',
        who: 'partner',
        tone: 'tired',
        then: '{아이} 대학 갈 돈이라고, 그 한 줄을 쓰는 데 3일이 걸렸다. 다음 날 400만 원이 다 들어왔다. {짝}은/는 잘됐다고 하면서도 동생한테 미안한지 ' +
          '표정이 어두웠다. 동생이 나한테 많이 서운해한다고 했다.',
      },
      {
        say: '못 받는 돈으로 친다',
        mark: '쉬게',
        fx: '부부+6 짜증+5',
        tone: 'smile',
        then: '{짝}이/가 미안하다면서 자기 용돈에서 한 달에 2만 원씩 채워 넣겠다고 했다. 세어 보니 200달이 걸린다. 그럼 커피를 끊고 4만 원씩 내겠단다. 그래도 ' +
          '한참이지만 미안해하는 게 보여서 그러라고 했다.',
      },
    ],
  },
  {
    id: 'u-count',
    from: '고2-10',
    to: '고3-7',
    // 진로 칸 싸움에 져서 말을 안 하는 세 달(senior.js 의 cruxMute)에는 아이가 먼저 묻지 않는다.
    if: (s) => !s.cruxMute && s.fund && !s.fund.closed && s.대학통장 >= 1200,
    weight: 4,
    topic: '돈',
    place: 'dinner',
    who: 'family',
    face: 'home',
    alarm: 'talk',
    title: '“내 대학 통장에 얼마 있어?”',
    text: (s) =>
      `{아이}이/가 밥을 푸다가 대학 통장에 얼마가 있냐고 물었다. 지금 ${fundMan(s.대학통장)} 원이 있다. ${grades[Math.floor((s.fund?.book.find((r) => r.n > 0)?.turn ?? 36) / 12)]} 때부터 부은 돈이다. 들으면 힘이 날지, 어깨가 무거워질지 모르겠다.`,
    pick: [
      {
        say: '통장을 펴서 보여 준다',
        mark: '정보',
        fx: '의욕+7 스트레스+6',
        face: 'quiet',
        then: '{아이}이/가 통장을 앞에서부터 넘겨 봤다. 여태 모은 걸 보고는 고맙다고 하더니, 그날은 밤늦게까지 책상에 앉아 있었다. 다음 달에는 얼마를 넣느냐고 묻기까지 했다.',
      },
      {
        say: '“넌 신경 쓰지 마. 충분해”',
        mark: '기다리기',
        fx: '스트레스-4 신뢰-2',
        face: 'giggle',
        then: '걱정 안 해도 될 만큼은 있다고 했더니 {아이}이/가 그게 얼마냐고 또 물었다. 나는 많다고 하고 {짝}은/는 적당하다고 해서 말이 안 맞았다. 그래도 ' +
          '{아이}은/는 웃고 넘어갔다.',
      },
    ],
  },
  {
    id: 'u-short',
    from: '고2-10',
    to: '고3-7',
    if: (s) => !s.cruxMute && s.fund && !s.fund.closed && s.대학통장 >= 20 && s.대학통장 < 1200,
    weight: 4,
    topic: '돈',
    place: 'dinner',
    who: 'family',
    face: 'home',
    alarm: 'talk',
    title: '“내 대학 통장에 얼마 있어?”',
    text: (s) =>
      `{아이}이/가 밥을 푸다가 대학 통장에 얼마가 있냐고 물었다. 지금 ${fundMan(s.대학통장)} 원이 있다. 들으면 걱정부터 할 것 같아서 {짝}도 나도 얼른 대답을 못 했다.`,
    pick: [
      {
        say: '통장을 펴서 보여 준다',
        mark: '묻기',
        fx: '신뢰+5 스스로+4 스트레스+5',
        face: 'focus',
        then: '{아이}이/가 휴대폰으로 등록금을 한참 찾아보더니 국립대는 반값이라면서 거기도 알아보겠다고 했다. 기특하면서도 벌써 그런 걱정을 하게 한 게 미안했다.',
      },
      {
        say: '“돈은 우리가 알아서 할게”',
        mark: '기다리기', plain: true,
        fx: '스트레스-3 체력-4',
        who: 'couple',
        tone: 'tired',
        then: '{아이}이/가 자러 간 뒤에 {짝}과/와 통장을 다시 폈다. 몇 번을 더해 봐도 모자란다. 큰소리는 쳐 놨는데 어디서 더 줄여야 할지 막막하다.',
      },
      {
        say: '이번 달부터 술과 배달을 끊고 더 넣는다',
        mark: '아끼기',
        fx: '대학통장+60 부부+3 체력-5',
        memo: '아낀 돈을 더 넣음',
        who: 'couple',
        tone: 'smile',
        then: '술도 배달도 끊기로 했다. 열흘째 밤에 {짝}이/가 치킨집 앞에서 한참 서 있다가 그냥 왔다고 했다. 짠해서 주말에 한 마리만 시키자고 할 뻔했는데 참았다.',
      },
    ],
  },
  {
    id: 'u-again',
    at: '재수-3',
    week: 2,
    if: (s) => s.대학통장 >= 250 && s.repeatFee > 0,
    must: true,
    topic: '돈',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'tired',
    alarm: 'pay',
    title: '재수 학원비는 어디서 내나',
    // 살림 통장에 이번 달 낼 돈이 있는 집에 ‘돈이 없다’고 하면 화면의 숫자와 어긋난다
    text: (s) =>
      (s.현금 >= s.repeatFee
        ? `재수 학원비가 11월까지 달마다 ${s.repeatFee}만 원씩 나간다. 다 더해 본 {짝}이/가 대학 통장을 꺼내 왔다. `
        : '재수 학원비 낼 날이 3일 남았는데 돈이 없다. {짝}이/가 대학 통장을 꺼내 왔다. ') +
      '대학 가려고 쓰는 거니까 써도 되지 않냐는데, 말은 맞아도 둘 다 선뜻 손이 안 간다.',
    pick: [
      {
        say: '대학 통장에서 250만 원을 꺼낸다',
        mark: '돈',
        fx: '대학통장-250 현금+250 부부+2',
        memo: '재수 학원비',
        then: (s) => {
          // 통장에는 방금 뺀 250만 원도 이미 적혀 있다. 예전 내역만 돌아본다.
          const past = s.fund?.book?.filter((r) => r.n < 0 && r.turn < s.turn) || []
          const laptop = pastChoice(s, 'u-mine')
          const memory = laptop === 0 && past.some((r) => r.turn === s.seen['u-mine'] && r.n === -89)
            ? '통장을 넘기다가 중학생 때 사 준 노트북 값 89만 원에서 손이 멈췄다. '
            : laptop === 1 ? '노트북 사 달라던 {아이}한테 스무 살 때 쓸 돈이라고 했었다. 그 스무 살이 벌써 왔다. '
            : laptop === 2 ? '노트북을 사겠다더니 아까워서 못 쓰겠다고 3일 만에 통장을 돌려주던 {아이} 생각이 났다. '
            : past.length ? '전에 돈을 꺼낸 줄마다 손가락을 짚어 봤다. ' : ''
          return memory + '대학 통장에서 250만 원을 꺼냈다. {아이}이/가 알면 미안해할 것 같아서 우리 둘만 알고 있기로 했다.'
        },
      },
      {
        say: '대학 통장은 두고 월급에서 낸다',
        mark: '아끼기',
        fx: '짜증+5 체력-4 신뢰+2',
        who: 'couple',
        place: 'kitchen',
        face: 'home',
        then: (s) => '냉장고에 붙은 배달 전단을 다 뗐다. ' + (s.repeatMode === 3
          ? '기숙 학원에서 전화가 왔다. “나 없다고 둘이 맨날 라면만 먹으면 안 돼.” {짝}이/가 뜯던 라면 봉지를 소리 안 나게 식탁에 내려놨다.'
          : s.repeatMode === 2
            ? '밤 열 시가 넘어 집에 온 {아이}이/가 빈 도시락 두 개를 씻고 내일 먹을 쌀까지 씻어 놨다. “아침에 나도 같이 쌀게. 하나씩 하면 되잖아.”'
            : '독서실에 가던 {아이}이/가 돌아와서 쌀을 씻어 놨다. “나 오는 시간에 맞춰서 예약해 놨어. 같이 먹자.” 덕분에 저녁에 또 한 번 얼굴을 봤다.'),
      },
    ],
  },
]

// ── 화면
const fundTable = (rows, cls = '') =>
  `<ol class="fd-rows ${cls}">` +
  rows
    .map(
      (r) =>
        `<li class="${r.kind}"><i>${r.when}</i><span>${r.why}</span>` +
        `<b>${r.n ? (r.n > 0 ? '+' : '−') + fundMan(Math.abs(r.n)) : '–'}</b><em>${fundMan(r.have)}</em></li>`,
    )
    .join('') +
  '</ol>'
function fundBar(have) {
  const top = fundGoals.at(-1)[0],
    at = (v) => Math.sqrt(Math.min(1, v / top)) * 100
  return (
    `<div class="fd-bar" role="img" aria-label="등록금 ${fundReach(have)?.[1] || '첫 학기'} 치${fundReach(have) ? '가 모였다' : '가 아직 덜 모였다'}">` +
    `<i style="width:${at(have)}%"></i>` +
    fundGoals
      .map(
        ([v, name]) => `<span class="${have >= v ? 'on' : ''}" style="left:${at(v)}%"><b>${name}</b></span>`,
      )
      .join('') +
    '</div>'
  )
}
// 수첩의 ‘우리 집’과 계절 화면에서 여는 통장. 넣는 돈을 바꾸고, 남는 돈을 더 넣거나 급하면 꺼낸다.
function fundSheet() {
  if (!s) return
  if (!s.fund) openFund(s, 0)
  const f = s.fund,
    rows = fundRows(s),
    left = monthMoney(s, true).net
  const change = (work) => () => {
    work()
    save()
    if (typeof panelRefresh === 'function') panelRefresh()
    if (view === 'season' && typeof seasonMoney === 'function') seasonMoney()
    fundSheet()
  }
  const move = (n, why, say) => () => {
    s.대학통장 += n
    adjust(s, '현금', -n)
    fundBook(s, n, why, n < 0 ? 'out' : 'back')
    fundSay(s, say)
    f.told[say] = -99
    sfx(n > 0 ? 'coin' : 'bad')
  }
  modal(
    tell(s, '{아이} 대학 통장'),
    `<div class="fd-book"><p class="fd-have"><span>지금까지 모은 돈</span><b>${fundMan(s.대학통장)} 원</b></p>` +
      fundBar(s.대학통장) +
      (rows.length > 1 ? fundTable(rows) : '') +
      '</div>' +
      (f.closed
        ? ''
        : '<h3 class="fd-ask">다달이 넣는 돈</h3><div class="fd-steps" role="group" aria-label="다달이 넣는 돈">' +
          fundSteps
            .map((n) =>
              btn(
                n ? n + '만' : '안 넣기',
                change(() => {
                  f.each = n
                  sfx('tick')
                }),
                f.each === n ? 'on' : '',
              ),
            )
            .join('') +
          `</div><p class="fd-soft">${
            left < 0
              ? `지금 살림이면 한 달에 ${fundMan(-left)} 원씩 모자라요. 살림 통장이 마이너스인 달에는 대학 통장에 돈이 안 들어가요.`
              : `이만큼 넣고도 한 달에 살림 돈이 ${fundMan(left)} 원쯤 남아요.`
          }</p>` +
          (s.현금 < 150 ? '<p class="fd-soft">살림 통장에 150만 원이 있어야 100만 원을 더 넣을 수 있어요.</p>' : '') +
          '<div class="row">' +
          btn('100만 원 더 넣기', change(move(100, '남은 돈을 더 넣음', 'lump')), '', s.현금 < 150) +
          btn('100만 원 꺼내기', change(move(-100, '급해서 꺼냄', 'dip')), 'quiet', s.대학통장 < 100) +
          '</div>'),
  )
}
// 졸업한 뒤 결말 앞에서 한 번. 한 줄씩 찍히는 통장을 보고, 첫 등록금을 낸다.
function fundView() {
  const paid = s.fund.closed,
    all = fundRows(s),
    c = paid.need ? s.junior || colleges[s.registered] : null
  resetView('story')
  navBar()
  setScene(s, { place: 'bank', who: 'couple', tone: 'listen', tag: '은행 통장정리기 앞' })
  $('time').textContent = stamp(s)
  $('week').innerHTML = ''
  $('stamp').innerHTML = ''
  write(typeof familyPanel === 'function' ? familyPanel(s) : '')
  $('caption').innerHTML =
    `<div class="capHead">통장 정리</div><p class="fl-text">${tell(s, `은행 기계에 {아이} 대학 통장을 밀어 넣었다. 드르륵 소리가 나더니 ${stamp({ turn: s.fund.from })}부터 넣고 뺀 돈이 한 줄씩 찍혀 나온다.`)}</p>` +
    `<div class="fd-book fd-live">${fundTable(all, 'live')}</div>`
  const list = [...$('caption').querySelectorAll('li')],
    box = $('caption').querySelector('.fd-rows')
  let at = 0
  const finish = () => {
    flowClear()
    showAll()
    sfx(paid.loan ? 'bad' : 'stamp')
    const text = tell(s, fundLast(s, c, paid))
    $('caption').querySelector('.fl-text').textContent = text
    setScene(s, {
      place: 'bank',
      who: 'family',
      face: paid.loan ? 'quiet' : 'home',
      tone: paid.loan ? 'awkward' : 'smile',
      text,
    })
    note(s, '통장 정리', text, 'bank', true)
    paid.seen = true
    save()
    $('under').innerHTML = btn('통장을 가방에 넣는다', render, 'gold wide fl-next still')
  }
  // 마지막 줄까지 찍히면 멈춰 선다. 글은 다 읽고 눌러야 바뀐다.
  function showAll() {
    list.forEach((n) => n.classList.add('in'))
    box.scrollTop = box.scrollHeight
  }
  const stop = () => {
    flowClear()
    showAll()
    $('under').innerHTML = btn('마지막 줄 보기', finish, 'gold wide fl-next still')
  }
  const print = () => {
    const n = list[at++]
    if (!n) return stop()
    n.classList.add('in')
    box.scrollTop = n.offsetTop - box.clientHeight + n.offsetHeight + 8
    sfx('type')
    flowWait(at === list.length ? 900 : Math.max(240, 5200 / list.length), print)
  }
  $('under').innerHTML = btn('한꺼번에 보기', stop, 'wide')
  flowClear()
  if (calm()) return stop()
  flowWait(700, print)
}
function fundLast(s, c, paid) {
  if (!c)
    return paid.had >= 100
      ? `마지막 줄에 ${fundMan(paid.had)} 원이 찍혔다. 아직 쓸 데가 정해지지 않은 돈이다. {짝}이/가 통장을 {아이}에게 줬다. 뭘 하든 이걸로 시작하라고 했다.`
      : `마지막 줄에 ${fundMan(paid.had)} 원이 찍혔다. {짝}이/가 말했다. “이걸로 고기나 먹자.” {아이}이/가 제일 먼저 일어났다.`
  // 등록금이 0원인 국립대는 기숙사비나 방값만 낸다
  const place = `${c.school} ${c.free ? '첫 학기에 쓸 돈' : '첫 등록금'}`
  if (paid.loan && !paid.had)
    return `${place}이 ${fundMan(paid.need)} 원이다. 대학 통장은 비어 있고 살림 통장도 모자라서 학자금 대출을 ${fundMan(paid.loan)} 원 받았다. {아이}이/가 서류에 자기 이름을 직접 썼다. 시작부터 빚을 지게 한 것 같아 미안했다.`
  if (paid.loan)
    return `${place} ${fundMan(paid.need)} 원에 통장에 든 돈을 다 넣었다. 그래도 모자라서 학자금 대출을 ${fundMan(paid.loan)} 원 받았다. {아이}이/가 서류에 자기 이름을 쓰면서 이건 자기가 갚겠다고 했다.`
  if (paid.cash)
    return `${place}을 내고 나니 대학 통장에 0원이 찍혔다. 모자란 ${fundMan(paid.cash)} 원은 살림 통장에서 보탰다. 0원에서 시작해서 다시 0원이 됐지만, 그동안 모아 두길 정말 잘했다.`
  const reach = fundLeft(paid),
    asked = s.fund.book.some((r) => r.kind === 'miss')
      ? '“이때는 왜 몇 달 동안 돈을 안 넣었어?” 그때 우리 집에 돈이 없었다고 말해 줬다.'
      : '“매달 하루도 안 늦고 넣었네?” 자동이체라서 그렇다고 {짝}이/가 바로 말했다.'
  return reach
    ? `${place}을 내고도 ${fundMan(paid.left)} 원이 남았다. ${c.free ? '' : `${reach} 등록금이 더 있는 셈이다. `}{아이}이/가 통장을 받아 들고 물었다. ${asked}`
    : `${place}을 대학 통장에서 냈다. ${fundMan(paid.left)} 원이 남았다. 다달이 넣을 때는 힘들었는데, 막상 이럴 때 쓰니까 모아 두길 잘했다 싶다.`
}
