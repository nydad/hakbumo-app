'use strict'
// 살림이 넉넉한 집과 맞벌이 집에도 오는 큰돈. 이름표는 모두 m- 으로 시작한다.
// money 는 통장에 이만큼은 있어야 온다는 뜻이다. 다른 이야기와 섞어 뽑지 않고 아래 moneyStory 가 때를 정해 부른다.
// 금액은 2026년 값이다. 연말정산 분납, 특수대학원 등록금, 간병비 하루 14만 원 안팎, 보증금과 월세를 바꾸는 비율(한 해 5퍼센트)을 찾아보고 적었다.
const bothIn = (s) => !on(s, 'separate')
// 같은 석 달 저녁을 학원과 돌봄에 두 번 내주지 않는다. 회사 고비에 답한 직후에도 정한 퇴근 시간을 지킨다.
const supperPlans = (() => {
  const booked = (s, id) => s.queue?.some((q) => q.kind === 'story' && q.id === id)
  // 넷째 주에 시작한 석 달 약속은 석 달 뒤 첫째 주까지도 유효하다.
  const care = (s) => (s.turn - (s.seen['m-sitter'] ?? -99)) * 4 + (s.week || 0) - (s.flags.sitterWeek || 0) < 12 || booked(s, 'm-sitter')
  const early = (s) => s.turn - (s.seen['h-work-1'] ?? -99) < 6 || booked(s, 'h-work-1')
  const late = (s) => s.turn - (s.forks?.late5?.turn ?? -99) < 3
  // 돈 이야기는 약속을 세우는 달에 먼저 잡힌다. 반대로 승진 제안이 이미 잡혀 있어도 같은 저녁을 두 번 묻지 않는다.
  const offered = (s) => booked(s, 'f-leader') || s.turn - (s.seen['f-leader'] ?? -99) < 3 ||
    (on(s, 'raise') && s.turn - s.seen['f-leader'] < 12 && (s.seen['f-approval'] == null || s.turn - s.seen['f-approval'] < 3))
  // 밥 당번을 막 정했거나 일을 줄인 집이 다시 둘 다 야근이 되기까지는 반년을 둔다.
  const shared = (s) => booked(s, 'ho-back-w-rice') ||
    (pastChoice(s, 'ho-back-w-rice') === 1 && s.turn - s.seen['ho-back-w-rice'] < 6) ||
    // 저녁은 내가 하겠다고 한 약속은 일곱 달을 간다(promises.js 의 h-cup).
    (s.turn - s.seen['h-cup'] < 7 && crisisReplies(s, 'h-cup', 0) > 0) ||
    (s.forks?.late5?.i === 1 && s.turn - s.forks.late5.turn < 6)
  const ready = (s) => !care(s) && !late(s) && !booked(s, 'h-work-1') && !(s.turn - s.seen['h-work-1'] < 3)
  const recently = (s) => s.turn - s.seen['m-sitter'] < 7 ? pastChoice(s, 'm-sitter') : -1
  function desk(s) {
    const before = recently(s)
    if (before === 0) return '저녁을 부탁드렸던 세 달이 끝났다. 그 뒤로 {아이}이/가 저녁마다 “오늘은 누가 와?” 하고 묻는다. '
    if (before === 1) return '번갈아 일찍 들어오기로 한 세 달이 지났다. 달력에 {아이}이/가 다음 달 내 이름까지 써 놨다. '
    if (before === 2) return '혼자 밥 먹는 {아이}한테 전화하고 자리에 돌아오니 메신저가 깜빡였다. '
    return ''
  }
  function dinner(s) {
    const before = recently(s)
    const cost = '내가 맡던 일도 수당 15만 원도 새로 온 사람한테 갔다. '
    if (before === 0) return cost + '여섯 시에 나와 현관에서 “오늘은 나야” 했더니 {아이}이/가 가방을 받아 줬다. “내일은?” “내일도.” 가방을 내려놓더니 모레까지 묻는다.'
    if (before === 1) return cost + '여섯 시에 나와 {아이}이/가 써 놓은 달력을 봤다. 내 이름 옆에 일찍 온 날은 동그라미란다. 이번 주에 다섯 개를 받았다.'
    if (before === 2) return cost + '여섯 시에 나왔다. 집에 다 왔는데 {아이}한테 전화가 왔다. “왜 오늘은 밥 먹었냐고 안 물어봐?” “문 좀 열어 봐.” 전화기에서 먼저 웃음소리가 났다.'
    if (pastChoice(s, 'ho-w-rice') === 1) return cost + '여섯 시에 나와서 저녁에 식탁 맞은편에 앉았다. {아이}이/가 손을 뻗어 내 코를 눌렀다. “영상 통화 할 때는 이게 안 되잖아.”'
    return cost + '여섯 시에 나와 {아이}과/와 저녁을 먹는다. 밥 먹다가 회사 얘기를 했더니 {아이}이/가 묻는다. “그럼 복사기 옆이 제일 좋은 자리 아니야?”'
  }
  // {짝}이/가 화요일과 목요일 밤에 대학원에 가기로 한 집(m-grad). 팀장 제안은 초6 안에 와서 첫 학기를 넘기지 않는다.
  const studying = (s) => s.seen['m-grad'] != null && pastChoice(s, 'm-grad') !== 2
  const taken = (s) => (studying(s) ? '화요일하고 목요일은 {짝}이/가 대학원에 가는 날이에요.' : '')
  function offer(s) {
    const spring = s.flags.first?.spring
    const schedule = studying(s)
      ? '{짝}이/가 대학원에 가서 내가 {아이} 저녁을 챙겨야 하는 두 날이다.'
      : (spring?.[0] === 'w-rice' && spring[1] === 1) || pastChoice(s, 'ho-back-w-rice') === 1
      ? '냉장고 당번표에 내 이름이 없는 두 날이다.' + (s.flags.supperLate ? '' : ' 그날은 {아이}이랑/랑 남은 반찬을 꺼내 먹기로 했는데.')
      : pastChoice(s, 'h-work-1') === 2
        ? '메신저에는 아직도 ‘여섯 시까지만 있음’이라고 적혀 있다.'
        : pastChoice(s, 'h-work-1') === 1
          ? '여섯 시에 집에 가려고 복사기 옆으로 옮겼는데 일주일에 두 번은 {아이} 얼굴도 못 보고 자게 생겼다.'
          : pastChoice(s, 'm-sitter') === 1
            ? '번갈아 일찍 들어오던 세 달 동안 {짝}이/가 뛰어 들어오던 두 날이다.'
            : '화요일하고 목요일은 내가 {아이} 저녁을 챙기던 날이다.'
    return '월급은 22만 원 오르는데 화요일하고 목요일은 늦게 끝난다고 한다. ' + schedule + ' 금요일까지 대답해야 한다.'
  }
  const packed = (s) => pastChoice(s, 'f-leader') === 2 && !on(s, 'separate')
  const worry = (s) => {
    // 서로 밥을 차려 줄 요일을 정했던 집이다.
    if (pastChoice(s, 'ho-back-w-rice') === 1) return '냉장고 당번표에는 월, 수, 금에 아직 내 이름이 있다. 그런데 요즘은 그날도 늦는다. '
    const rice = pastChoice(s, 'ho-w-rice')
    if (rice === 0) return '밥을 해 놓고 식탁에서 잠들었던 {아이} 생각이 났다. '
    if (rice === 1) return '“이번 주도 영상 통화로 밥 먹어?” {아이}이/가 태블릿을 식탁에 올렸다. '
    if (rice === 2) return '“금방 온다고 해 놓고 열 시에 왔잖아.” 오늘은 몇 시에 오는지 숫자로 말해 달란다. '
    if (pastChoice(s, 'ho-w-reasons') === 2) return '학교 쉬는 금요일에 혼자 집에서 사진을 보냈던 {아이}이/가 “저녁 먹는 것도 찍어?” 한다. '
    if (s.temper.social) return '“친구가 우리 집에 와서 밥 먹어도 돼? 밥만 먹고 갈 건데.” '
    if (s.temper.order) return '냉장고 문에 {아이} 글씨로 ‘저녁 혼자’라고 적힌 달력이 붙어 있다. '
    return '혼자 먹을 때도 반찬을 그릇에 덜어 먹느냐고 물었다. “설거지만 늘어나잖아.” '
  }
  // 돈을 내고 사람을 부탁한 집도 아이와 먼저 했던 약속이 다르다. 새로 온 분께 먼저 한 말이 며칠 뒤 내게 온다.
  const evenings = {
    video: [
      '집에 오니 {아이}은/는 밥도 먹고 숙제도 다 했다. 식탁에서 태블릿 거치대가 사라졌다. “오늘은 영상 통화 안 해?” “응. 이제 앞에 사람 있잖아.” 가방도 못 벗고 잠깐 서 있었다.',
      '퇴근하고 밥을 먹는데 {아이}이/가 태블릿 거치대를 식탁에 올렸다. “오늘은 누가 나와?” “아무도.” 거치대를 옆으로 밀고 {아이}이/가 그 자리에 턱을 괴었다.',
    ],
    rice: [
      '저녁을 봐 주실 분이 오신 첫날, {아이}이/가 쌀 씻는 법부터 알려 드렸단다. “우리 집은 물을 더 넣어야 돼요. {나}이/가 진밥 좋아하거든요.” 내 취향을 그분께 전해 들었다.',
      '저녁에 {아이}이/가 물었다. “근데 진짜 진밥이 좋아?” “네가 처음 해 준 밥이라 두 그릇 먹었지.” 한참 웃더니 다음엔 밥물을 자기가 맞추겠단다.',
    ],
    show: [
      '현관문을 여는데 거실에서 박수 소리가 났다. {아이}이/가 인형들 앞에서 마지막 인사를 하고 있었다. 전에 내 자리였던 맨 뒷줄에 저녁을 봐 주시는 분이 앉아 계셨다.',
      '베개 위에 공연표가 있다. ‘지난번에 늦게 와서 못 보신 분, 오늘은 혼자 봅니다.’ 잠옷 차림으로 맨 앞에 앉았다.',
    ],
    menu: [
      '밥을 차려 주시러 오신 분과 {아이}이/가 식탁에 앉아 김을 자른다. “오늘은 손님이 밥 가져오셔야 돼요.” 금요일에 나랑 하던 식당 놀이다. 둘만 아는 줄 알았는데.',
      '퇴근하자 {아이}이/가 주방에서 나왔다. “예약하셨어요?” 빈손을 보여 줬더니 “단골은 밥 그냥 드려요.” 김에 돌돌 말아 입에 넣어 줬다.',
    ],
    clock: [
      '저녁을 봐 주시는 분이 오시고 나서는 {아이}이/가 몇 시에 오냐고 안 묻는다. 마음이 놓이던 참이었다. 현관을 열다가 들었다. “근데 오늘은 진짜 여덟 시에 와요?”',
      '이번에는 집에 와서 {아이}한테 내가 먼저 물었다. “오늘 몇 시부터 기다렸어?” “여덟 시 십 분.” “딱 십 분 봐줬네?” “엘리베이터도 타야 되잖아.”',
    ],
    team: [
      '집에 왔더니 식탁에 앉은 둘이 웃다가 뚝 멈췄다. 학교에서 별명 붙인 얘기란다. “누구 별명인데?” “비밀.” 밥만 챙겨 주시는 줄 알았는데 나보다 먼저 아는 게 생겼다.',
      '저녁에 와 주시는 분이 가시고 나서야 {아이}이/가 내게 귓속말을 했다. “내 별명이야. 밥 먹으러 맨날 일등으로 뛰어가서.” 이름을 부를 땐 모른 척하더니 “일등아” 하니까 돌아본다.',
    ],
    quiet: [
      '퇴근해서 오면 {아이}이/가 밥도 먹고 숙제도 해 놓았다. 몸은 확실히 편해졌다. 그런데 낮에 있었던 일은 나보다 그분이 먼저 아신다. 돈을 내고도 좀 서운했다.',
      '저녁에 와 주시는 분이 {아이}이/가 요즘 체육 시간을 싫어한다고 알려 주셨다. 나는 처음 듣는 얘기였다. 자기 전에 물어봤더니 이제는 괜찮다고 한다.',
    ],
  }
  function evening(s) {
    const rice = pastChoice(s, 'ho-w-rice')
    if (rice >= 0) return ['rice', 'video', 'clock'][rice]
    if (pastChoice(s, 'ho-w-reasons') === 0 && ['menu', 'show', 'clock'].includes(s.flags.freeFriday)) return s.flags.freeFriday
    return s.temper.social ? 'team' : 'quiet'
  }
  const book = (s) => { s.flags.sitterWeek = s.week }
  const hire = (s) => {
    book(s)
    s.flags.supperCare = evening(s)
  }
  const home = (s) => evenings[evening(s)][0]
  function visit(s) {
    const key = Object.hasOwn(evenings, s.flags.supperCare) ? s.flags.supperCare : 'quiet'
    if (key === 'quiet' && !schoolToday(s)) return '저녁에 와 주시는 분이 그러셨다. “얘가 할 얘기는 꼭 자기 직전에 생각나나 봐요.” 불을 끄고 누웠더니 귓가에 숨소리가 났다. “{나}, 안 자지?”'
    return evenings[key][1]
  }
  // 한 시간마다 전화를 거는 부모에게 돌아오는 대답. 톡을 못 하는 집도 있다.
  const replies = {
    camera: [
      '세 번째 전화는 안 받더니 태블릿으로 영상 통화가 왔다. 식탁에 내 자리가 보였다. “왜 자꾸 먹었냐고만 해? 같이 먹을 때는 그런 거 안 물어봤잖아.”',
      '늦게까지 회의하는 날이다. 오늘은 내가 먼저 화면을 켰다. 내 도시락을 보더니 {아이}이/가 “그거 어제 반찬이잖아” 한다. 이제야 같이 밥 먹는 것 같다.',
    ],
    clock: [
      '전화할 때마다 {아이}이/가 오늘 몇 시에 오냐고 묻는다. “일곱 시쯤?” “쯤은 시계에 없는 건데.” 회의가 안 끝나서 여덟 시에 다시 걸었을 때는 안 받았다.',
      '오늘은 늦는다고 여섯 시에 미리 전화했다. “알았어. 그럼 밥은 안 기다리고, 잘 때는 기다릴게.” 아홉 시부터 나도 시계를 봤다.',
    ],
    photo: [
      '밥은 먹었느냐고 전화했더니 태블릿으로 사진이 왔다. 빈 밥그릇 옆에 숟가락, 그 옆에 쪽지. ‘밥 다 먹음. 문 잠금. 숙제 물어보지 마.’',
      '오늘은 내가 먼저 사무실 사진을 보냈다. ‘밥 다 먹음. 아직 일하는 중.’ 답이 왔다. ‘숙제는 언제 끝나?’',
    ],
    noise: [
      '“응, 다 먹었어.” 끊으려니 끊지 말란다. 내 얘기는 필요 없고 이쪽에서 사람들 떠드는 소리만 좀 듣고 싶다고 했다. 전화기를 책상에 내려놓고 일했다.',
      '오늘은 {아이}이/가 전화기 옆에서 설거지를 했다. “들려? 이건 밥그릇. 이건 컵.” 두 손이 다 젖었다길래 내가 먼저 끊었다.',
    ],
    light: [
      '전화만 하면 {아이}이/가 태연하게 받았다. “지금 혼자지?” “응.” “안 무서워?” “응.” 그런데 끊기 직전에 작게 물었다. “현관 불도 켜도 돼?”',
      '집에 와 보니 {아이}이/가 불을 다 켜 놓고 거실에서 자고 있었다. 현관 불은 그냥 뒀다. 이불을 덮어 주고 한참 옆에 앉아 있었다.',
    ],
  }
  function voice(s) {
    const rice = pastChoice(s, 'ho-w-rice')
    if (rice === 1) return 'camera'
    if (rice === 2) return 'clock'
    if (pastChoice(s, 'ho-w-reasons') === 2) return 'photo'
    return s.temper.social ? 'noise' : s.temper.order ? 'clock' : 'light'
  }
  const leave = (s) => {
    book(s)
    s.flags.supperCall = voice(s)
  }
  const then = (s) => replies[voice(s)][0]
  function later(s) {
    const record = s.flags.supperCall
    if (Object.hasOwn(replies, record)) return replies[record][1]
    return '집에 와 보니 {아이}이/가 불을 다 켜 놓고 거실에서 자고 있었다. 이불을 덮어 주는데 미안했다.'
  }
  return { care, early, late, shared, offered, ready, desk, dinner, offer, taken, packed, worry, hire, home, visit, book, then, leave, later }
})()
// 대학원 등록금은 학원비와 다른 돈이다. 아이의 실제 저녁과 부모가 고른 답을 구별한다.
const nightClass = {
  // 팀장이 된 집(raise)은 내가 화요일과 목요일에 늦어서 {짝}이/가 다른 날 수업을 고른다.
  days: (s) => (on(s, 'raise') ? '월요일하고 수요일' : '화요일하고 목요일'),
  ask(s) {
    const intro = s.flags.met?.includes('m-grad')
      ? '“내 시간표도 같이 봐 줄래?” {짝}이/가 야간 대학원 원서를 펴 놓았다. ' + (on(s, 'raise') ? '월, 수' : '화, 목') + '은 밤 열한 시에나 집에 올 수 있단다.'
      : '{짝}이/가 야간 대학원에 가고 싶다며 원서를 꺼냈다. 일주일에 이틀은 밤 열한 시에 온다고 한다.'
    return intro + ' 첫 학기는 입학금까지 750만 원, 그다음부터는 한 학기에 630만 원이다.'
  },
  year(s) {
    const cost = '두 학기 등록금으로 1,380만 원을 냈다. '
    if (inDorm(s)) return cost + '{짝}이/가 기숙사에 있는 {아이}한테 제일 먼저 전화했다. 둘이 학생 할인을 받을 수 있는 데를 벌써 찾고 있다.'
    if (pastChoice(s, 'ho-w-rice') === 1) return cost + '셋이 영상 통화로 저녁을 먹던 얘기가 나왔다. “내 밥그릇 앞에 또 태블릿 놓아 줘.” {짝}이/가 웃었다. ' + nightClass.days(s) + '은 내가 일찍 와야겠다.'
    return cost + '{짝}은/는 고맙다면서 책부터 샀다. ' + nightClass.days(s) + ' 저녁은 내가 맡기로 했다. 내년 등록금은 그때 가서 생각하기로 했다.'
  },
  term(s) {
    const cost = '첫 학기 등록금으로 750만 원을 냈다. '
    if (s.flags.met?.includes('m-grad')) return cost + '새 책 맨 앞에 {짝} 이름이랑 학번 쓸 칸이 있다. “한 학기만 다녀도 학번은 평생 간대.” 다음 학기 얘기는 둘 다 못 했다.'
    return cost + '아직 개강도 안 했는데 {짝}이/가 책을 사다 놓고 새벽까지 식탁에 앉아 있다. 한 학기만 하고 그만두라는 말을 내가 할 수 있을지 모르겠다.'
  },
  wait(s) {
    const rice = pastChoice(s, 'ho-w-rice')
    if (rice === 1 && !inDorm(s)) return '셋이 영상 통화를 켜 놓고 저녁을 먹던 날이 떠올랐다. “' + nightClass.days(s) + '은 누가 일찍 와?” {짝}이/가 원서를 접었다. 내가 먼저 오겠다는 말은 왜 안 나왔을까.'
    if (rice === 0 && !inDorm(s)) return '택시를 타고 달려왔는데도 {아이}이/가 식탁에서 잠들어 있던 날 얘기를 꺼냈다. {짝}이/가 원서를 도로 넣었다. “그날 나도 뛰어왔어.”'
    if (s.대학통장 > 0) return '{아이} 대학 통장에 얼마가 모였는지부터 보여 줬다. {짝}이/가 원서를 접더니 물었다. “내 이름으로도 매달 조금씩 모아 두면 안 될까?” 나는 계산기만 두드렸다.'
    if (has(s, 'academy')) return '{아이} 학원비가 한 달에 얼만지부터 얘기했다. {짝}이/가 원서를 가방에 넣었다. “얼만지는 나도 알아.” 며칠 동안 말수가 줄었다.'
    return '“그럼 난 몇 년 더 기다리면 돼?” {짝}이/가 물었다. {아이}이/가 몇 학년이 되면 어디에 얼마가 들지는 줄줄이 얘기하면서 그건 대답을 못 했다.'
  },
}

const storiesM = [
  {
    id: 'm-sitter',
    from: '초5-9',
    to: '중1-12',
    money: 300,
    // 일을 넘기거나 시간을 못 박고 여섯 시에 나오는 집(h-work-1)에는 둘 다 야근이라는 말이 오지 않는다.
    // 할머니가 우리 집에 와 계시는 동안에도 안 온다.
    if: (s) => s.family.diff === 1 && bothIn(s) && !(on(s, 'grandHere') || (on(s, 'grannyHome') && s.affair?.id === 'granny')) && !on(s, 'jobless') && !on(s, 'remote') && pastChoice(s, 'h-far-office') !== 2 && ![1, 2].includes(pastChoice(s, 'h-work-1')) && !supperPlans.early(s) && !supperPlans.late(s) && !supperPlans.shared(s) && !supperPlans.offered(s) && roll(s, 'some/m-sitter', 0) < 0.6,
    keepAnswer: true,
    topic: '집',
    place: 'dinner',
    who: 'child',
    face: 'quiet',
    tone: 'listen',
    alarm: 'chat',
    title: '저녁에 봐 주실 분을 구할까',
    text: (s) => supperPlans.worry(s) + '둘 다 야근이라 {아이}이/가 저녁을 혼자 먹는 날이 일주일에 세 번이다. 동네에 저녁마다 세 시간씩 봐 주실 분이 있다. 한 달에 90만 원, 세 달이면 270만 원이다.',
    pick: [
      {
        say: '270만 원을 들여 세 달만 부탁한다',
        mark: '돈', plain: true,
        fx: '현금-270 피로-5 체력+6 신뢰-3',
        leave: supperPlans.hire,
        then: supperPlans.home,
        place: 'living',
        face: 'home',
      },
      {
        say: '세 달간 번갈아 여섯 시에 퇴근한다',
        thought: '야근 수당을 포기해요',
        mark: '나서기',
        fx: '현금-90 신뢰+6 체력-6 짝체력-6',
        leave: supperPlans.book,
        then: '월수금은 내가, 화목은 {짝}이/가 뛰어 들어온다. 세 달 동안 야근 수당이 90만 원 줄어든다. 회사 눈치가 보여 점심도 거르고 일했다. 집에 오니 {아이}이/가 식탁에 수저 두 벌을 놨다. “오늘 누구 오는 날이더라?” 내 앞에 큰 숟가락을 밀어 줬다.',
        who: 'family',
        face: 'home',
        tone: 'tired',
      },
      {
        say: '혼자 있게 하고 전화를 자주 한다',
        thought: '목소리만 들어도 안심이 될까?',
        mark: '맡기기',
        fx: '스스로+6 신뢰-4 스트레스+5',
        leave: supperPlans.leave,
        then: supperPlans.then,
        place: 'office',
        who: 'meOnly',
        tone: 'awkward',
      },
    ],
  },
  {
    id: 'm-tax',
    from: '초6-2',
    to: '고2-2',
    months: [2],
    money: 100,
    if: (s) => bothIn(s) && !on(s, 'jobless'),
    topic: '돈',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'awkward',
    alarm: 'pay',
    form: 'bill',
    title: '연말정산에서 세금을 토해 냈다',
    faces: [
      {
        place: 'cafeteria', tag: '회사 식당', who: 'meOnly',
        title: '나는 95, {짝}은/는 145',
        text: '점심을 먹다가 연말정산 결과를 열어 봤다. 돌려받는 돈이 아니라 더 낼 돈이다. {짝}한테 전화했더니 “나는 145” 하고 말이 없다. 돈이 들어오면 {아이} 운동화를 사 주기로 벌써 말해 놨다. 서류는 {짝}이/가 맡아서 했다.',
        pick: [
          { then: '240만 원을 한 번에 냈다. {짝}이/가 내년 1월 달력에 ‘둘이 같이’라고 적었다. {아이}이/가 그 밑에 ‘운동화’라고 적었다.' },
          { then: '회사에 말해서 2월부터 4월까지 나눠 내기로 했다. 냉장고에 붙은 치킨집 전단을 뗐다. 이튿날 보니 {아이}이/가 제 방 벽에 붙여 놨다. 그래도 외식을 끊어서 90만 원은 아꼈다.' },
          { then: '토요일마다 둘이 물류 창고에 나가서 두 달 동안 180만 원을 벌었다. {짝}이/가 상자를 나보다 잘 쌓는다. {아이}은/는 토요일 점심을 혼자 먹었다. 월요일이면 나는 회사에서 졸았다.' },
        ],
      },
    ],
    lines: [
      ['내가 더 낼 세금', 95],
      ['{짝}이/가 더 낼 세금', 145],
    ],
    text: '연말정산으로 돈이 들어오면 {아이} 봄옷부터 사 주려고 했다. 그런데 돌려받기는커녕 둘이 합쳐 240만 원을 더 내야 한다. 서류는 {짝}이/가 맡아서 했다.',
    tip: '더 낼 세금이 10만 원을 넘으면 회사에 말해서 2월부터 4월까지 나눠 낼 수 있어요.',
    pick: [
      {
        say: (s) => (on(s, 'debt') ? '마이너스 통장에서 한 번에 낸다' : '모아 둔 돈에서 한 번에 낸다'),
        mark: '돈',
        fx: '현금-240 부부+3 짜증+3',
        then: (s) =>
          '{짝}이/가 미안하다고 했다. 서류를 같이 안 본 나도 할 말은 없다. 내년 1월에는 둘이 같이 앉아서 하기로 했다. ' +
          (on(s, 'debt') ? '마이너스 통장에서 240만 원이 한꺼번에 나갔다. 다 갚을 날이 또 멀어졌다.' : '카드값까지 내고 나니 모아 둔 돈이 얼마 안 남았다.'),
        place: 'living',
      },
      {
        say: '세 달로 나눠 내고 외식을 끊는다',
        mark: '아끼기',
        fx: '현금-150 스트레스+4 신뢰-3 짜증+3',
        then: '회사에 말해서 2월부터 4월까지 나눠 내기로 했다. 외식을 끊어서 90만 원은 아꼈다. {아이}이/가 고깃집에 가자는 걸 몇 번 안 된다고 했더니 이제는 말도 안 꺼낸다.',
        place: 'dinner',
        who: 'family',
        face: 'sulky',
      },
      {
        say: '두 달 동안 토요일마다 일을 나간다',
        mark: '나서기', plain: true,
        fx: '현금-60 체력-7 짝체력-7 신뢰-4',
        then: '토요일마다 둘이 물류 창고에 나가서 두 달 동안 180만 원을 벌었다. 세금은 거의 메웠는데 허리가 안 펴진다. {아이}은/는 토요일 점심을 혼자 먹었고, 월요일이면 나는 회사에서 졸았다.',
        place: 'works:3',
        tag: '물류 창고',
        tone: 'tired',
      },
    ],
  },
  {
    id: 'm-back',
    atSchool: true,
    from: '초6-12',
    to: '고2-6',
    money: 600,
    // 할머니가 넘어지신 집에 또 병원비 이야기가 오면 같은 일을 두 번 겪는 것 같다.
    // 7월에 오면 병실에서 번갈아 자는 열여드레가 8월 가족 여행과 겹친다.
    if: (s) => month(s) !== 7 && bothIn(s) && s.seen['h-big-care'] == null && !(s.turn - s.seen['f-who-goes'] < 12) && !(nextKid(s) && s.seen['m-land'] != null) && !on(s, 'grandHere'),
    topic: '가족',
    place: 'hospital',
    who: 'couple',
    tone: 'listen',
    alarm: 'phone',
    form: 'bill',
    // 수술비 얘기를 들은 자리가 집마다 다르다(base.js 의 faceStory). 빚으로 돈을 각자 쓰는 집에는 처음 꼴만 온다(w-debt-half 가 그 말을 받는다).
    faces: [
      {
        if: (s) => !(s.seen['w-debt-bad'] != null && s.seen['w-debt-half'] == null),
        place: 'chat', alarm: 'chat', form: 'chat',
        title: '형제 단톡방에 올라온 숫자',
        lines: [
          ['첫째네', '아버지 허리 수술 날 잡혔어. 수술이랑 입원 560, 간병 18일 270.'],
          ['막내네', '저희는 이번에 가게가 너무 어려워서요. 죄송해요.'],
          ['첫째네', '그럼 우리가 딱 반은 낼게.'],
        ],
        text: '저녁을 먹던 {짝}이/가 휴대폰을 내 쪽으로 돌려 놨다. 마지막 글이 한 시간 전이다. 남은 반이면 415만 원인데 우리만 아직 대답을 안 했다.',
        pick: [
          { say: '‘나머지는 저희가 할게요’라고 쓴다', then: '415만 원을 보냈다. 첫째네가 엄지손가락을 하나 올렸다. 막내네는 밤 열두 시에 ‘꼭 갚을게요’라고 썼다가 지우고 ‘감사합니다’로 다시 썼다. {짝}은/는 그걸 다 보고 있었다. 수술은 잘됐단다. {아이} 다음 방학 특강은 건너뛰기로 했다.', place: 'chat' },
          { say: '‘세 집이 똑같이 내요’라고 내가 쓴다', then: '세 집이 277만 원씩 냈다. 막내네는 카드로 나눠 냈단다. 단톡방에는 아직도 내 글이 맨 밑에 있다. 다들 읽었는데 대답이 하나도 없다. {짝}이/가 가끔 그 방을 열었다가 그냥 닫는다.', place: 'chat' },
          { say: '‘간병은 저희가 할게요’라고 쓴다', then: '수술비만 첫째네와 280만 원씩 냈다. 열여드레를 둘이 하루씩 번갈아 병실에서 잤다. {짝아버지}은/는 밤마다 오늘은 누구 차례냐고 물으셨다. 집에서는 {아이}이/가 같은 걸 물었다. 냉장고에 붙인 차례표가 자꾸 틀렸다. 고칠 사람이 늘 병원에 있었다.' },
        ],
      },
      {
        if: (s) => !(s.seen['w-debt-bad'] != null && s.seen['w-debt-half'] == null),
        place: 'er', tag: '병실', who: 'grandpa', form: 'scene', lines: null, alarm: 'talk',
        title: '수술을 안 하신다는 {짝아버지}',
        text: '“지팡이 짚으면 돼.” {짝아버지}이/가 허리 수술을 안 하시겠단다. 병실 서랍에서 접힌 계산서가 나왔다. 수술과 입원이 560만 원, 간병 18일이 270만 원이다. 막내네는 가게가 어려워 못 내고 첫째네는 딱 반만 내겠단다. 남은 415만 원은 우리 몫이다.',
        pick: [
          { say: '“저희가 낼게요. 수술하세요” 한다', then: '415만 원을 냈다. {짝아버지}은/는 수술실에 들어가시면서 {짝} 손에 꼬깃꼬깃한 5만 원을 쥐여 주셨다. “애 맛있는 거 사 줘.” {짝}은/는 그 돈을 못 쓰고 지갑 맨 뒤에 넣었다. 수술은 잘됐다. {아이} 다음 방학 특강은 못 보낸다.', place: 'hospital', who: 'couple' },
          { say: '세 집이 똑같이 내자고 전화를 돌린다', then: '세 집이 277만 원씩 냈다. 막내네는 카드로 여섯 달을 나눴단다. 수술은 잘됐는데 병실에 다 모이니 아무도 의자에 안 앉는다. {짝아버지}이/가 누가 다퉜냐고 물으셨다. {짝}은/는 집에 오는 내내 창밖만 봤다.', place: 'hospital', who: 'couple' },
          { say: '간병은 우리 둘이 번갈아 하겠다고 한다', then: '수술비만 첫째네와 280만 원씩 냈다. 보조 침대에서 열여드레를 번갈아 잤다. 옆 침대 할아버지가 나를 간병인인 줄 아시고 물을 달라셨다. 그냥 떠다 드렸다. 그동안 {아이}은/는 저녁을 혼자 시켜 먹었다. 제 방 책상을 혼자 옮겨 놓은 것도 며칠 뒤에 알았다.' },
        ],
      },
    ],
    title: '{짝아버지} 허리 수술비',
    lines: [
      ['수술과 입원', 560],
      ['간병, 18일', 270],
    ],
    text: (s) =>
      // {짝}의 빚으로 싸우고 돈을 각자 쓰는 집(affairs-c.js). 세 달 뒤 w-debt-half 에서 그 얘기를 다시 한다.
      s.seen['w-debt-bad'] != null && s.seen['w-debt-half'] == null
        ? '{짝} 형제 가운데 막내네는 못 내고 첫째네는 딱 반만 내겠다고 한다. 나머지 415만 원은 우리 몫이다. 돈을 각자 쓰기로 해 놓고 이건 누구 통장에서 낼지 둘 다 말을 못 꺼냈다.'
        : '{짝} 형제 셋이 똑같이 나누기로 했는데, 막내네는 가게가 어려워서 못 낸다고 한다. 첫째네는 딱 반만 내겠다고 한다. 우리가 나머지 415만 원을 내야 하게 생겼다.',
    pick: [
      {
        say: '우리가 415만 원을 낸다',
        mark: '돈',
        fx: '현금-415 부부+6 짜증+5',
        then: '수술은 잘됐다고 한다. {짝}이/가 고맙다고 했다. 막내네에서도 다음에 꼭 갚겠다고 전화가 왔는데 작년에도 들은 말이다. {아이} 다음 방학 특강은 못 보낼 것 같다.',
        place: 'wayHome',
      },
      {
        say: '막내네도 똑같이 내야 한다고 말한다',
        mark: '규칙',
        fx: '현금-277 부부-6 짜증+3',
        then: '세 집이 277만 원씩 냈다. 막내네는 카드로 나눠 냈다고 한다. 그 뒤로 형제 단톡방에서 아무도 말을 안 한다. {짝}은/는 꼭 그렇게까지 했어야 했냐고 한 번씩 얘기를 꺼낸다.',
        place: 'kitchenNight',
        tone: 'awkward',
      },
      {
        say: '간병인을 안 쓰고 우리가 밤마다 간다',
        mark: '나서기', plain: true,
        fx: '현금-280 체력-8 짝체력-7 신뢰-4',
        then: (s) => '수술비 560만 원만 첫째네와 반씩 냈다. 열여드레 동안 퇴근하고 번갈아 병실에서 잤더니 둘 다 입술이 부르텄다. ' + (dormTerm(s) ? '주말에 온 {아이}도 배달 음식만 먹고 갔고,' : '{아이} 저녁은 거의 배달이었고,') + ' 감기에 걸렸다가 나은 것도 다 지나고 나서 들었다.',
        place: 'moments2:7',
        tag: '병실',
        tone: 'tired',
      },
    ],
  },
  {
    id: 'm-phish',
    from: '중1-9',
    to: '고2-9',
    money: 500,
    // 빚이나 문 닫은 학원 일이 잡혀 있거나 돈을 떼인 일이 벌써 둘인 집에는 안 온다. 집집이 돈만 떼이는 이야기가 된다.
    if: (s) => bothIn(s) && !on(s, 'grandHere') && !(s.turn - s.seen?.['h-big-care'] < 3) && !['debt', 'hakwon'].some((id) => affairMet(s).includes(id) || (s.affairPlan || []).some((p) => p.id === id)) && moneyBurnt(s) < 2,
    topic: '할머니',
    place: 'bank',
    who: 'grandmaMe',
    face: 'quiet',
    tone: 'tears',
    alarm: 'phone',
    title: '할머니가 사기 전화에 속으셨다',
    text: (s) => '할머니가 검찰이라는 전화를 받고 적금 1,800만 원을 깨서 그대로 보내셨다. 바로 112에 신고하고 은행에도 갔지만 370만 원밖에 못 찾았다. 할머니는 며칠째 밥도 안 드시고 다 당신 탓이라고 하신다.' + (s.affairs?.scam != null ? ' 모르는 사람한테 돈을 떼이고 한참 풀이 죽어 있던 {아이}이/가 생각났다.' : '') +
      (grannyIll(s) ? ' 자꾸 깜빡하시는 걸 알면서 통장을 그대로 두시게 한 건 우리다.' : ''),
    tip: '모르는 계좌로 돈을 보냈다면 바로 112나 그 은행에 전화해서 지급정지를 해 달라고 하세요.',
    pick: [
      {
        say: '잃은 돈 1,430만 원을 채워 드린다',
        mark: '돈', plain: true,
        fx: '현금-1430 신뢰+4 부부-5 짜증+2',
        then: '할머니는 안 받겠다고 하시다가 결국 통장을 받고 우셨다. {짝}은/는 잘했다고 하면서도 반만 드려도 되지 않았냐고 했다. 틀린 말은 아니라서 대답을 못 했다. 우리도 당분간 큰돈은 못 쓴다.',
      },
      {
        say: '1년 동안 생활비를 보태 드린다',
        mark: '아끼기',
        fx: '현금-360 부부+2 짜증+4 체력-2',
        then: '한 달에 30만 원씩 열두 달 치를 따로 떼어 놨다. 할머니는 됐다고 하시더니 그날 저녁에는 밥을 드셨다고 한다. 큰집에도 같이 하자고 했는데 생각해 보겠다고만 하고 아직 연락이 없다.',
        place: 'kitchenNight',
        who: 'couple',
        tone: 'listen',
      },
      {
        say: '돈 대신 토요일마다 셋이 찾아뵙는다',
        mark: '함께', plain: true,
        fx: '현금-40 신뢰+3 체력-6 집중-4',
        then: '토요일마다 할머니 댁에 가서 셋이 점심을 먹고 온다. 모르는 번호로 전화가 오면 {아이}이/가 대신 받는다. 할머니 얼굴은 좀 나아지셨는데 돈 얘기만 나오면 지금도 입을 다무신다. {아이} 주말 공부는 거의 못 했다.',
        place: 'grandma',
        who: 'grandma',
        face: 'home',
        tone: 'listen',
      },
    ],
  },
  {
    id: 'm-grad',
    from: '초6-6',
    to: '고1-6',
    months: [5, 6, 11, 12],
    money: 1450,
    if: (s) => !on(s, 'separate') && bothIn(s) && !on(s, 'jobless'),
    topic: '부부',
    light: 'night', place: 'house:9',
    who: 'couple',
    tone: 'listen',
    alarm: 'talk',
    // 대학원 얘기가 나온 자리가 집마다 다르다(base.js 의 faceStory). 등록금은 어느 꼴에서나 750만 원과 630만 원이다.
    faces: [
      {
        if: (s) => !inDorm(s),
        place: 'dinner', who: 'family', face: 'startled',
        title: '{짝} 가방에서 나온 원서',
        text: '“{다른부모}, 대학교 또 가?” {아이}이/가 종이를 들고 왔다. {짝} 가방에서 볼펜을 찾다가 봤단다. 야간 대학원 원서다. 접었다 편 자국이 여러 번 나 있다. 첫 학기는 입학금까지 750만 원, 그다음부터는 한 학기에 630만 원이다. {짝}은/는 그냥 받아 온 거라고 한다.',
        pick: [
          { say: '“원서 써. 1년 치는 통장에서 내자”', then: (s) => '두 학기 등록금으로 1,380만 원을 냈다. {짝}은/는 고맙다는 말을 세 번 하고 원서를 새로 받아 왔다. {아이}이/가 제 필통에서 지우개를 하나 꺼내 {짝} 가방에 넣어 줬다. ' + nightClass.days(s) + ' 저녁은 내가 맡기로 했다. 첫날부터 카레를 태울까 봐 그게 걱정이다.' },
          { say: '“일단 한 학기만 내고 다녀 보자”', then: '첫 학기 등록금으로 750만 원을 냈다. 그날 저녁 {짝}이/가 {아이} 옆자리에 책을 폈다. 둘이 십 분을 못 앉아 있고 번갈아 물을 마시러 나온다. 다음 학기 630만 원은 어디서 나오냐고 물으려다가 물만 한 잔 더 따라 줬다.' },
          { say: '“{아이} 졸업하고 나서 다시 꺼내자”', then: '{짝}이/가 그래, 하고 원서를 접었다. 접힌 자국대로 착 접혔다. {아이}이/가 우리 둘을 번갈아 보더니 “나 대학 안 가도 되는데” 했다. 그런 말이 아니라고 둘이 한꺼번에 말했다. 그날은 셋 다 일찍 누웠다.' },
        ],
        again: true,
      },
      {
        // 시골 집 근처에는 걸어서 갈 만한 대학교가 없다.
        if: (s) => !countryside(s),
        place: 'street', tag: '대학교 앞',
        title: '불 켜진 강의실을 보는 {짝}',
        text: '저녁을 먹고 둘이 걷다가 대학교 앞까지 갔다. 3층 강의실에 불이 켜져 있고 퇴근한 차림의 사람들이 앉아 있다. {짝}이/가 걸음을 멈췄다. “나 저거 다니고 싶어.” 야간 대학원이란다. 첫 학기는 입학금까지 750만 원, 그다음부터는 한 학기에 630만 원이다. 벌써 다 알아봤다.',
        pick: [
          { say: '“그럼 다녀. 1년 치는 통장에서 내자”', then: (s) => '두 학기 등록금으로 1,380만 원을 냈다. 돌아오는 길에 문구점에 들어간 {짝}이/가 안 나왔다. 볼펜만 열두 자루를 샀다. ' + (inDorm(s) ? '기숙사에 있는 {아이}한테도 색깔별로 한 자루씩 보낸단다.' : nightClass.days(s) + ' 저녁은 내가 맡는다. 할 줄 아는 게 네 가지라 2주는 버틴다.') },
          { say: '“첫 학기만 다녀 보고 또 얘기하자”', then: '첫 학기 등록금으로 750만 원을 냈다. {짝}은/는 그 뒤로 밤마다 영어 논문을 소리 내서 읽는다. 세 줄 읽고 한숨, 세 줄 읽고 한숨이다. 시끄럽다고 하려다가 방문만 닫아 줬다. 다음 학기도 낼 수 있는지는 둘 다 말을 안 꺼냈다.' },
          { say: '“몇 년만 더 있다가 가자” 하고 돌아선다', then: '“그렇지, 몇 년 뒤에.” {짝}이/가 먼저 걸었다. 올 때는 나란히 걸었는데 갈 때는 한 줄이 됐다. 횡단보도에서 {짝}이/가 돌아봤다. “근데 저 사람들 되게 졸려 보이지 않았어?” 나는 그렇다고 했다. 하나도 안 졸려 보였다.' },
        ],
        again: true,
      },
    ],
    title: '{짝}의 야간 대학원 등록금',
    text: nightClass.ask,
    pick: [
      {
        say: '“해 봐. 1년 치는 통장에서 내자”',
        mark: '돈',
        fx: '현금-1380 부부+9 짝체력-5 짝신뢰-3',
        // 다음 학기에 들어가서 두 해를 다닌다. 졸업은 8월이나 2월이다.
        // 그사이에도 다니는 모습이 두 번 나온다. 두 해 동안 말이 없다가 갑자기 졸업하지 않는다.
        leave: (s) => {
          const start = s.turn + (month(s) === 5 || month(s) === 11 ? 3 : 2)
          backThen.later(s, 0, start + 24, '2년 전', '{짝}의 야간 대학원 등록금')
          backThen.later(s, 2, start + 3, '지난 학기', '{짝}의 야간 대학원 등록금')
          backThen.later(s, 3, start + 14, '작년', '{짝}의 야간 대학원 등록금')
        },
        then: nightClass.year,
        tone: 'smile',
      },
      {
        say: '“한 학기만 다녀 보고 정하자”',
        mark: '기다리기',
        fx: '현금-750 부부+4 짜증+4 짝체력-4',
        // 9월이나 3월에 들어가 한 학기를 마친 뒤에 어떻게 됐는지 알려 준다.
        leave: (s) => backThen.later(s, 4, s.turn + (month(s) === 5 || month(s) === 11 ? 8 : 7), '반년 전', '{짝}의 야간 대학원 등록금'),
        place: 'kitchenNight', then: nightClass.term,
      },
      {
        say: '“{아이} 대학 보내고 나서 하자”',
        mark: '규칙',
        fx: '부부-7 짜증+3',
        then: nightClass.wait,
        tone: 'tired',
      },
    ],
  },
  {
    id: 'm-market',
    from: '초6-9',
    to: '고1-6',
    money: 1800,
    // {짝}이/가 주식으로 진 빚을 겪었거나 곧 겪을 집에는 오지 않는다.
    if: (s) => bothIn(s) && !!s.fund && s.affairs?.debt == null && s.affair?.id !== 'debt',
    topic: '돈',
    light: 'night', place: 'house:9',
    who: 'couple',
    tone: 'listen',
    alarm: 'talk',
    title: '통장 돈으로 주식을 살까',
    text: '회사에서 점심마다 주식 얘기다. 박 부장도 이번에 꽤 벌었다고 한다. 집에 와서 말했더니 {짝}도 통장에 그냥 두면 손해라면서 천만 원만 넣어 보자고 한다. 은행 이자가 얼마 안 되는 건 맞다.',
    pick: [
      {
        say: '천만 원을 넣어 본다',
        mark: '돈', plain: true,
        fx: '현금-1000 부부+4 집중-2',
        next: 'm-market-up:5',
        place: 'dinner', then: '반도체 회사 주식을 천만 원어치 샀다. 며칠 동안 올라서 둘 다 틈만 나면 휴대폰을 봤다. {짝}은/는 벌써 여름에 어디로 놀러 갈지 찾아본다. 지금 팔까 하다가 더 두기로 했다.',
        tone: 'smile',
        risk: {
          word: '주가가 떨어지면',
          p: 0.6,
          fx: '현금-1000 부부+2 집중-2 짜증+4',
          next: 'm-market-down:5',
          place: 'dinner', then: '반도체 회사 주식을 천만 원어치 샀는데 바로 다음 주부터 떨어졌다. {짝}은/는 길게 보면 된다고 한다. 저녁을 먹으면서 {아이} 얘기를 듣다가도 자꾸 주가 생각이 난다.',
          tone: 'awkward',
        },
      },
      {
        say: '500만 원을 대학 통장으로 옮긴다',
        mark: '아끼기',
        fx: '현금-500 대학통장+500 부부-2 짜증+2',
        memo: '한꺼번에 넣음',
        then: '{아이} 대학 통장에 5백만 원을 넣었다. {짝}은/는 지금이 살 때라며 아쉬워하더니, 주가가 오른 날이면 나한테 꼭 알려 준다. 언제까지 들어야 할지 모르겠지만 등록금이 좀 모여서 든든하다.',
        place: 'bank',
      },
      {
        say: '“우리는 주식 하지 말자”',
        mark: '규칙',
        fx: '부부-5 짜증+3',
        then: '{짝}은/는 남들은 다 버는데 우리만 가만히 있는다고 투덜거렸다. 며칠 뒤에 박 부장이 산 주식이 또 올랐다는 말을 들으니 나도 속이 좀 쓰렸다. 돈은 통장에 그대로 있다.',
        tone: 'awkward',
      },
    ],
  },
  {
    id: 'm-market-down',
    chain: true,
    if: (s) => bothIn(s),
    topic: '돈',
    place: 'kitchenNight',
    who: 'couple',
    tone: 'tired',
    alarm: 'alert',
    title: '주식 천만 원이 610만 원이 됐다',
    text: '지난번에 산 주식이 몇 달째 떨어진다. 천만 원 넣은 게 610만 원이 됐다. {짝}은/는 조금만 더 기다려 보자고 하고, 나는 더 떨어지기 전에 팔고 싶다. 다음 주에는 카드값도 나간다.',
    pick: [
      {
        say: '610만 원이라도 지금 판다',
        mark: '규칙',
        fx: '현금+610 부부-4 짜증+3',
        then: '팔고 나니 390만 원이 없어졌다. {아이} 학원 하나를 1년 넘게 보낼 돈이다. {짝}은/는 그때 왜 안 말렸냐고 하는데, 살 때는 나도 좋다고 했었다. 당분간 주식 얘기는 안 하기로 했다.',
      },
      {
        say: '반만 팔고 반은 그냥 둔다',
        mark: '기다리기',
        fx: '현금+305 부부+2 짜증+5',
        then: '305만 원만 통장으로 돌아왔다. 남은 반은 없는 돈으로 치기로 했다. 그래 놓고 하루에 한 번은 주가를 들여다보는데, 보고 나면 기분만 나빠진다.',
      },
      {
        say: '5백만 원을 더 넣고 네 달을 버틴다',
        mark: '밀기',
        need: '현금>=500',
        fx: '현금+1000 짜증+6 부부-3 체력-3',
        then: '네 달 만에 겨우 본전이 돼서 바로 다 팔았다. 더 넣은 돈까지 1,500만 원을 그대로 찾았다. 번 돈은 하나도 없는데 둘 다 살았다는 말부터 나왔다. 그동안 잠을 못 자서 얼굴이 말이 아니다.',
        risk: {
          word: '더 떨어지면',
          p: 0.55,
          fx: '현금+380 짜증+7 부부-6 체력-3',
          then: '더 넣은 뒤에도 계속 떨어졌다. 네 달 만에 880만 원만 찾고 다 팔았다. 천만 원에 5백만 원을 보탰으니 620만 원을 잃었다. 누가 먼저 사자고 했는지로 밤늦게까지 싸웠는데 {아이}이/가 방에서 다 들었을 것 같다.',
          tone: 'upset',
        },
      },
    ],
  },
  {
    id: 'm-market-up',
    chain: true,
    if: (s) => bothIn(s),
    topic: '돈',
    place: 'living',
    who: 'couple',
    tone: 'smile',
    alarm: 'alert',
    title: '주식 천만 원이 1,320만 원이 됐다',
    text: '지난번에 산 주식이 꽤 올랐다. 천만 원 넣은 게 1,320만 원이 됐다. {짝}은/는 더 오를 거라며 팔지 말자고 한다. 나는 지금 팔아서 {아이} 방학 특강비로 떼어 두고 싶다.',
    pick: [
      {
        say: '지금 다 팔아서 특강비로 떼어 둔다',
        mark: '규칙', plain: true,
        fx: '현금+1320 부부-4 스트레스+2',
        then: '1,320만 원이 통장에 들어왔다. 다음 달에 주가가 더 오르자 {짝}이/가 한숨을 쉬었다. {아이}은/는 방학에 특강이 하나 더 생긴 걸 알고 표정이 안 좋다. 나는 이제 주가를 안 들여다봐도 돼서 속이 편하다.',
        tone: 'awkward',
      },
      {
        say: '세 달만 더 두고 본다',
        mark: '기다리기',
        fx: '현금+1560 부부+3 짜증+4',
        then: '세 달 뒤에 1,560만 원까지 올라서 그때 다 팔았다. {짝}이/가 자기 말이 맞지 않냐며 한동안 으쓱해했다. 운이 좋았던 건데 또 하자는 말이 나올까 봐 좀 겁난다.',
        risk: {
          word: '다시 떨어지면',
          p: 0.55,
          fx: '현금+870 부부-5 짜증+6',
          then: '세 달 사이에 뚝 떨어져서 870만 원만 찾고 다 팔았다. 그때 팔자고 한 번 더 말할 걸 그랬다. {짝}도 미안한지 저녁 내내 말이 없었다.',
          place: 'kitchenNight',
          tone: 'tired',
        },
      },
      {
        say: '번 돈 320만 원으로 셋이 여행을 간다',
        mark: '함께',
        fx: '현금+1000 신뢰+5 부부+5 피로-4 집중-4',
        then: '원금은 통장에 도로 넣고 셋이 3일 동안 바다에 다녀왔다. {아이}은/는 차에서 내내 잤지만 밥은 잘 먹었다. 320만 원을 다 쓰고 와서 남은 건 없다. 밀린 숙제는 다녀와서 하느라 고생했다.',
        place: 'beach',
        who: 'family',
        face: 'cheer',
      },
    ],
  },
  {
    id: 'm-consult',
    from: '고1-4',
    to: '고2-8',
    money: 500,
    if: (s) => bothIn(s),
    topic: '입시',
    place: 'counsel',
    tag: '입시 상담실',
    who: 'consultant',
    tone: 'listen',
    alarm: 'phone',
    title: '입시 컨설팅 1년에 660만 원',
    // 고1 가을에 학교를 쉬다가 기차 고치는 학교로 옮긴 {이웃}(f-rumor)은 입시 컨설팅을 받지 않는다.
    text: (s) => '설명회에서 전화번호를 적고 왔더니 입시 컨설팅 업체에서 연락이 왔다. 과목 고르는 것부터 학교 활동까지 1년 동안 봐 주고 660만 원이라고 한다. ' + (s.seen['f-rumor'] != null ? '같은 반에도 벌써 시작한 집이 있다는' : '{이웃}네는 벌써 시작했다는') + ' 말을 들으니 안 하면 늦을 것 같다.',
    pick: [
      {
        say: '1년 치 660만 원을 낸다',
        mark: '돈', plain: true,
        fx: '현금-660 정보+20 스트레스+6 짜증-6',
        then: '한 달에 한 번 만나고 할 일을 잔뜩 받아 온다. 나는 불안한 게 좀 줄었는데, {아이}은/는 학원을 하나 더 다니는 것 같다고 한다. 660만 원 값을 하는지는 아직 잘 모르겠다.',
      },
      {
        say: '한 번만 상담받고 나머지는 우리가 한다',
        mark: '묻기', plain: true,
        fx: '현금-36 정보+8 스스로+3 체력-3 짝체력-3',
        then: '두 시간에 36만 원을 냈다. 들은 말을 적어 와서 주말마다 {짝}과/와 대학 홈페이지를 뒤졌다. 둘 다 눈이 빠질 것 같은데, 돈을 아꼈으니 이 정도는 해야 한다.',
        place: 'kitchenNight',
        who: 'couple',
        tone: 'tired',
      },
      {
        say: '컨설팅은 안 하고 {아이}한테 맡긴다',
        mark: '맡기기',
        fx: '스스로+5 신뢰+3 짜증+6 정보-4',
        then: '{아이}은/는 학교 선생님한테 물어보면 된다고 했다. 맞는 말인데 다른 집 얘기를 들으면 우리만 손 놓고 있는 것 같아 불안하다. 선생님 상담은 다음 달에야 자리가 난다고 한다.',
        place: 'living',
        who: 'me',
        face: 'home',
      },
    ],
  },
  {
    id: 'm-land',
    from: '중1-2',
    to: '고2-12',
    money: -1400,
    // 돈이 들어오는 일이라 통장이 넘치는 집에는 보내지 않는다. 땅을 남긴 할아버지가 집집마다 계시지도 않는다.
    if: (s) => bothIn(s) && s.현금 < 2500 && roll(s, 'money/land', 0) < 0.55 && !(nextKid(s) && (s.seen['m-back'] != null || s.seen['r-licence'] != null)),
    topic: '가족',
    light: 'night', place: 'house:9',
    who: 'couple',
    tone: 'listen',
    alarm: 'phone',
    title: '할아버지 밭이 팔렸다',
    // {짝} 아버지는 다른 이야기(m-back, r-licence, r-stairs)에 살아 계신다. 돌아가신 분은 내 아버지다.
    // 앞 회차의 아이가 부모가 된 집에서는 나를 키운 분이 살아 계셔서 {시댁} 할아버지로 적고, 위의 이야기와 한 집에 같이 오지 않는다.
    text: (s) => '돌아가신 ' + (nextKid(s) ? '{시댁} 할아버지' : s.family.mom ? '친정아버지' : '우리 아버지') + ' 앞으로 남아 있던 시골 밭이 3,600만 원에 팔렸다. 세 집이 똑같이 나누면 1,200만 원씩이다. 그런데 큰집에서는 그동안 제사와 벌초를 다 했으니 반은 큰집 몫이라고 한다.',
    pick: [
      {
        say: '똑같이 1,200만 원씩 나누자고 한다',
        mark: '규칙',
        fx: '현금+1200 부부+2 짜증+8 체력-5',
        then: '두 달을 전화로 싸우고 나서 1,200만 원이 들어왔다. 통장은 숨통이 트였다. 대신 큰집에서 이번 명절에는 오지 말라고 한다. 할머니는 양쪽 집에서 다 전화를 받으시느라 요즘 잠을 못 주무신다.',
        tone: 'upset',
      },
      {
        say: '큰집에 반을 주고 9백만 원만 받는다',
        mark: '함께',
        fx: '현금+900 부부-5 짜증-2',
        then: '큰집이 1,800만 원을 가져가고 우리는 9백만 원을 받았다. 싸우지 않고 끝나기는 했다. 그런데 {짝}은/는 우리도 명절마다 내려가서 일했는데 왜 양보만 하냐고 한다.',
        tone: 'awkward',
      },
      {
        say: '우리 몫은 할머니가 쓰시게 한다',
        mark: '맡기기', plain: true,
        fx: '신뢰+4 체력+2 부부-6',
        then: '할머니 통장에 넣어 드렸더니 이제 병원 갈 때 택시를 타겠다고 하셨다. {짝}은/는 그 큰돈을 상의도 없이 정했다고 며칠 동안 말을 안 했다. 카드값이 나가는 날이면 나도 그 돈 생각이 난다.',
        place: 'grandma',
        who: 'grandmaMe',
        tone: 'smile',
      },
    ],
  },
  {
    id: 'm-roof',
    from: '중1-7',
    to: '고2-8',
    months: [7, 8],
    money: 2600,
    if: (s) => bothIn(s),
    topic: '할머니',
    place: 'grandma',
    who: 'grandmaMe',
    face: 'quiet',
    tone: 'listen',
    light: 'rain',
    alarm: 'phone',
    title: '할머니 댁 천장이 내려앉았다',
    text: '장마에 할머니 댁 안방 천장이 내려앉았다. 지붕을 새로 하고 창문과 보일러까지 바꾸면 1,900만 원이라고 한다. 큰집은 한 푼도 못 보탠다고 한다. 할머니는 건넌방에서 자면 되니까 그냥 두라고 하신다.',
    pick: [
      {
        say: '1,900만 원을 들여 다 고쳐 드린다',
        mark: '돈', plain: true,
        fx: '현금-1900 체력+3 신뢰+3 부부-5',
        then: '공사가 끝나고 가 보니 할머니가 새 창문을 몇 번이나 열었다 닫았다 하셨다. 고쳐 드리길 잘했다. 그런데 {짝}은/는 큰집이 한 푼도 안 낸 게 아직도 서운하다. 우리 집 살림은 올해 바짝 조여야 한다.',
        who: 'grandma',
        face: 'giggle',
        tone: 'smile',
        light: 'day',
      },
      {
        say: '급한 지붕만 650만 원에 고친다',
        mark: '아끼기',
        fx: '현금-650 짜증+4 부부+2',
        then: '이제 비는 안 샌다. 창문하고 보일러는 그대로라서 겨울이 오면 또 걱정이다. 할머니는 이만하면 됐다고 하시는데, 전화할 때마다 어디 새는 데는 없냐고 묻게 된다.',
        light: 'day',
      },
      {
        say: '비닐로 막아 두고 우리 집에 모셔 온다',
        mark: '함께', plain: true,
        fx: '현금-120 신뢰+4 집중-5 부부-5',
        flag: 'grandHere@3',
        then: '천장만 급히 막는 데도 120만 원이 들었다. 할머니가 {아이} 방을 쓰시고 {아이}은/는 당분간 거실에서 공부하기로 했다. 할머니도 눈치가 보이시는지 낮에는 밖에 나가 계신다. 가을까지만 계시다가 찬 바람이 불기 전에 댁으로 돌아가시겠단다.',
        place: 'living',
        who: 'grandma',
        face: 'uneasy',
      },
    ],
  },
  {
    id: 'm-rent',
    from: '초6-3',
    to: '고2-12',
    money: 5200,
    // 시골은 보증금이 5백만 원인 집이라 이런 말이 안 나온다. 이사 온 지 얼마 안 된 집도 마찬가지다.
    if: (s) => bothIn(s) && !countryside(s) && !!s.fund && !s.flags.rentCut && !(s.turn - s.flags.moved < 12),
    topic: '집',
    place: 'living',
    who: 'couple',
    tone: 'listen',
    alarm: 'phone',
    title: '보증금 4천만 원을 더 낼까',
    text: '집주인이 목돈이 필요하다고 전화했다. 보증금을 4천만 원 더 맡기면 월세를 한 달에 17만 원 깎아 주겠다고 한다. 이사 갈 때 돌려받는 돈이지만 통장에 있는 돈이 거의 다 들어간다.',
    tip: '보증금을 올리면 계약서를 다시 쓰고 확정일자를 새로 받아 두세요. 더 낸 보증금은 이사 갈 때 돌려받아요.',
    pick: [
      {
        say: '4천만 원을 맡기고 월세를 깎는다',
        mark: '돈',
        fx: '현금-4000 부부+3 짜증+4',
        deposit: 4000,
        rent: 17,
        then: '계약서를 다시 쓰고 주민센터에 가서 확정일자도 새로 받았다. 다달이 17만 원이 덜 나간다. 그런데 막상 통장이 비니까 누가 아프기라도 하면 어쩌나 싶다. {짝}이/가 가족 여행은 내년으로 미루자고 했다.',
        place: 'bank',
        tone: 'awkward',
      },
      {
        say: '2천만 원만 더 맡긴다',
        mark: '아끼기',
        fx: '현금-2000 짜증+2',
        deposit: 2000,
        rent: 8,
        then: '월세를 8만 원 깎았다. 집주인은 나머지 돈은 다른 데서 구해야 한다며 별로 안 반가워했다. 통장에 여윳돈을 좀 남겨 놓았으니 급한 일이 생겨도 빚은 안 내도 된다.',
        place: 'kitchenNight',
      },
      {
        say: '그 돈으로 대학 통장부터 채운다',
        mark: '규칙',
        fx: '현금-1640 대학통장+1640 짜증+3 부부-3',
        memo: '두 해 치 등록금 넣음',
        then: '두 해 치 등록금 1,640만 원을 대학 통장에 한꺼번에 넣었다. 월세는 그대로 낸다. 집주인은 알겠다고 하면서 다음 계약 때는 월세를 좀 올려야겠다고 했다. {짝}은/는 그 말이 신경 쓰인다고 한다.',
        place: 'bank',
      },
    ],
  },
]
// 큰돈이 드는 때. 초등 끝, 중학교, 고등학교에 한 번씩 오고, 통장에 5천만 원 넘게 쌓인 집에는 한 번 더 온다.
const moneyTimes = (s) => [30, 53, 86].map((at, i) => at + Math.floor(roll(s, 'money/' + i, 0) * [12, 18, 12][i]))
// 이번 달에 부를 큰돈 이야기의 id. 빠듯한 집은 이미 돈 걱정이 많아서 부르지 않는다.
function moneyStory(s, taken = []) {
  if (s.family.diff > 1 || s.sat || year(s) > 8 || examWeek(s) >= 0 || affairHeavy(s) || s.hush > 0) return ''
  const mine = storiesM.filter((e) => !e.chain),
    came = mine.filter((e) => s.seen[e.id] != null),
    due = moneyTimes(s).filter((at) => s.turn >= at).length + (s.현금 >= 5000 && s.turn >= 40 ? 1 : 0),
    // 통장이 두둑한 집의 고비(h-big-)와도 몇 달은 띄운다.
    near = Object.keys(s.seen).some((id) => /^(m-|h-big-)/.test(id) && s.turn - s.seen[id] < 8)
  if (came.length >= due || near || s.due.some((d) => /^m-/.test(d.id))) return ''
  // 때가 되자마자 다 오면 달이 정해진 일(연말정산, 장마)은 차례가 안 온다. 몇 달에 걸쳐 온다.
  if (due - came.length < 2 && !storiesM.some((e) => e.months?.includes(month(s))) && roll(s, 'money/when') > 0.3) return ''
  const ready = mine.filter(
    (e) =>
      s.seen[e.id] == null &&
      !taken.includes(e.id) &&
      s.현금 >= e.money &&
      s.turn >= turnOf(e.from) &&
      s.turn <= turnOf(e.to) &&
      (!e.months || e.months.includes(month(s))) &&
      !affairHushes(s, e) &&
      fits(s, e),
  )
  if (!ready.length) return ''
  // 앞에 키운 아이와 겪은 것뿐인 달에는 그냥 넘긴다. 못 본 돈 이야기가 아직 올 수 있으면 그것을 기다린다.
  const known = (e) => !!s.flags.met?.includes(e.id) && !faceIsNew(s, e)
  if (ready.every(known) && mine.some((e) => !known(e) && s.seen[e.id] == null && s.현금 >= e.money && s.turn < turnOf(e.to))) return ''
  // 통장 크기에 맞는 일을 고른다. 오천만 원이 있는 집에 이백만 원은 걱정이 아니다. 앞에 키운 아이와 겪은 일은 미룬다.
  const weight = (e) => (s.flags.met?.includes(e.id) ? 0.15 : 1) * (e.months ? 3 : 1) * (e.money > 0 ? 0.3 + Math.min(1, e.money / Math.max(600, s.현금)) * 1.7 : 0.6)
  let at = roll(s, 'money/pick') * sum(ready.map(weight))
  return (ready.find((e) => (at -= weight(e)) <= 0) || ready.at(-1)).id
}
