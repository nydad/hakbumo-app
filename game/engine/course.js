'use strict'
// 계절마다 정하는 방향, 저녁 일곱 칸, 저절로 흐르는 한 주와 한 달의 셈.
// 저녁 한 칸의 값은 한 달 기준(만 원), 배열은 [초등, 중학교, 고등학교, 재수].
const acts = {
  academy: { name: '학원', load: 11, gain: 1, fee: [16, 19, 24, 26], paid: true, out: true },
  tutor: { name: '과외', load: 11, gain: 1.17, fee: [30, 36, 45, 48], paid: true },
  live: { name: '현강', load: 15, gain: 1.5, fee: [0, 0, 34, 34], paid: true, out: true },
  study: { name: '스터디', load: 6, gain: 0.62, fee: [2, 2, 2, 2], out: true },
  online: { name: '인강', load: 5, gain: 0.5, fee: [4, 4, 5, 5] },
  self: { name: '혼자 공부', load: 4, gain: 0.4, fee: [0, 0, 0, 0] },
  hobby: { name: '취미', load: 2, gain: 0, fee: [0, 0, 0, 0] },
  family: { name: '가족 저녁', load: -4, gain: 0, fee: [3, 3, 3, 3] },
  rest: { name: '쉬는 저녁', load: -5, gain: 0, fee: [0, 0, 0, 0] },
}
const weekdays = ['월', '화', '수', '목', '금', '토', '일']
const childDirs = {
  study: {
    name: '공부에 힘준다',
    line: '학원을 늘리고 진도를 빨리 나간다.',
    good: '성적이 빨리 올라요',
    bad: '피곤하고 스트레스가 쌓여요',
  },
  balance: {
    name: '골고루 한다',
    line: '공부도 놀기도 적당히.',
    good: '탈 없이 꾸준해요',
    bad: '눈에 띄게 오르지는 않아요',
  },
  like: {
    name: '좋아하는 걸 밀어준다',
    line: '좋아하는 과목과 취미에 저녁을 더 쓴다.',
    good: '신이 나고 재능이 자라요',
    bad: '안 배우는 과목은 제자리예요',
  },
  easy: {
    name: '쉬엄쉬엄 간다',
    line: '학원을 줄이고 푹 쉰다.',
    good: '피곤이 풀려요',
    bad: '성적이 뒤로 밀려요',
  },
  save: {
    name: '돈을 아낀다',
    line: '인강과 혼자 공부로 버틴다.',
    good: '돈이 덜 들어요',
    bad: '혼자 하는 힘이 있어야 해요',
  },
}
const meRoles = {
  near: {
    name: '아이 옆에 있어 준다',
    line: '저녁에 아이 얘기를 듣고, 나가서 공부한 날은 데리러 간다.',
    good: '아이와 가까워져요',
    bad: '내 체력이 빠져요',
  },
  work: {
    name: '돈을 더 번다',
    line: '야근도 하고 주말 일도 받는다. 한 달에 45만 원.',
    good: '한 달 45만 원 더 벌어요',
    bad: '지치고 아이와 멀어져요',
  },
  info: {
    name: '정보를 모은다',
    line: '설명회와 모임에 나간다.',
    good: '입시 소식을 알게 되고 학원을 잘 골라요',
    bad: '내 체력이 조금 빠져요',
  },
  us: {
    name: '우리 둘을 챙긴다',
    line: '부부가 같이 산책하고 밥을 먹는다. 세 달을 챙기면 {짝}이/가 집안일 하나를 맡아 준다.',
    good: '부부가 가까워지고 기운이 나요',
    bad: '한 달 8만 원 들어요',
  },
}
// 첫날 현관에 들어왔던 아이가 저녁에도 말을 잇는다. 부모가 카드를 다시 펼쳐도 말이 바뀌지 않는다.
// 초등 두 해 여덟 계절에 같은 답을 돌려 쓰지 않는다. 데리러 갈 날이 없는 집은 집에서 하는 말만 쓴다.
const schoolCards = (() => {
  const voices = ['coach', 'shop', 'radio', 'diner', 'record', 'beetle', 'comic', 'rich']
  const first = ['축구할 시간도 있어?', '문구점도 들를까?', '내 방송 들어 줄 거지?', '나 메뉴 짜도 돼?', '기록 다시 재 줄 거야?', '나 벌레 보러 나가도 돼?', '만화 더 그려도 돼?', '노는 것도 쳐 줘?']
  const words = {
    study: ['몇 분 걸리나 재 볼까?', '공책은 내가 고를게.', '읽어 줄까? 소리 내서?', '간식부터 먹고 하면?', '한 장에 몇 분인데?', '틀린 것도 다 지워?', '그림으로 풀어도 돼?', '다 하면 놀아도 되지?'],
    balance: ['놀다 와서 숙제할까?', '숙제한 날은 별표!', '놀면서 외워 볼까?', '밥 먹고는 노는 거야?', '딱 반씩 나누는 거지?', '밖에 나갈 날도 있어?', '쉴 때는 낙서해도 돼?', '놀 시간이 더 길면?'],
    like: ['같이 해도 돼?', '준비물 적어 올게.', '내가 가르쳐 줄까?', '저녁 먹고도 할래.', '오늘부터 해도 돼?', '혼자 해 보고 싶어.', '다 하면 보여 줄게.', '진짜 내가 골라도 돼?'],
    easy: ['동네 한 바퀴만 돌자.', '오늘 칸은 비워 둘래.', '자기 전에 얘기 좀 하자.', '귤 까 먹고 뒹굴까?', '알람 늦춰도 돼?', '가만히 좀 있을래.', '누워서 책 봐도 돼?', '나 잠옷 안 벗는다!'],
    save: ['집에서 문제 내 줄래?', '공책 뒤에도 쓰면 돼.', '나 혼자 읽어 볼게.', '간식값도 아끼는 거야?', '얼마나 남는데?', '책은 빌리면 되잖아.', '쓴 거 지우고 풀면 돼.', '내 용돈은 그대로지?'],
    meet: ['끝나고 같이 뛰어갈까?', '수업 끝나면 올 거야?', '끝나면 데리러 와?', '데리러 오면서 빵 좀!', '끝나는 시간 알지?', '밖에서 기다려 줄래?', '올 때 손 흔들어 줘.', '나 가방 좀 들어 줄래?'],
    snack: ['먹고 얘기해 줄게.', '나 간식 같이 만들래.', '오늘 얘기 길어도 돼?', '떡볶이 먹고 얘기할까?', '내 얘기 좀 들어 줘.', '내 옆에 좀 앉아 줄래?', '먹으면서 보여 줄게.', '간식 뭐 해 줄 거야?'],
    work: ['주말에도 일하러 가?', '몇 시에 끝나는데?', '늦게 와도 깨워 줘.', '저녁 같이 못 먹어?', '자기 전엔 와?', '밤길 무섭지 않아?', '기다리면서 뭐 할까?', '일찍 오는 날은 있어?'],
    info: ['거기서 누구 만나?', '들은 거 다 적어 올 거야?', '내 얘기도 할 거야?', '모임 가면 밥도 줘?', '설명회 몇 시간 해?', '딴 애랑 비교하기 없기.', '나도 가서 들어 봐?', '나도 따라가야 돼?'],
    us: ['둘이 산책하러 갈 거야?', '둘이서 뭐 먹을 건데?', '둘이 무슨 얘기 해?', '맛있으면 나도 사 와.', '둘이 몇 바퀴 돌 건데?', '손잡고 걸을 거야?', '둘이 사진 찍어 와.', '둘이 데이트해?'],
  }
  const wants = {
    study: ['나 이번엔 다 맞힐래!', '새 공책 첫 장부터 할래.', '내가 외운 거 들어 봐!', '밥 먹자마자 풀 거야.', '다 푸는 데 몇 분 걸릴까?', '틀린 거 다시 풀고 싶어.', '어려운 거 하나만 더!', '나 진짜 공부할 거야!'],
    balance: ['숙제도 하고 공도 차자.', '숙제랑 놀이랑 반씩!', '놀고 나면 잘 외워져.', '밥 먹기 전까지만 하자.', '딱 반반이면 좋겠어.', '둘 다 조금씩 해 볼래.', '놀 때는 맘껏 놀래!', '숙제 끝나면 놀자!'],
    like: ['다 같이 하면 재밌겠다!', '내가 고를 게 있어!', '하고 싶은 거 말해도 돼?', '밥 먹고 바로 시작할래.', '나 좀 더 해 보고 싶어.', '시간 가는 줄 모르겠어.', '좀만 더 하면 다 돼!', '이건 맨날 해도 돼!'],
    easy: ['오늘은 좀 살살 하자.', '오늘 칸은 비울래.', '조용히 좀 쉬고 싶어.', '자고 일어나서 먹을래.', '알람 안 맞추고 잘래.', '불 좀 일찍 꺼 줄래?', '이불 속에 더 있을래.', '늦잠 한번 자고 싶어!'],
    save: ['집에서 같이 풀면 돼!', '쓰던 공책 꽉 채울래.', '집에서 듣고 싶어.', '돈 아껴서 맛있는 거 먹자.', '매일 혼자 몇 장씩 할래.', '도서관에서 빌려 볼게.', '있는 책으로 해 볼래.', '돈 안 드는 걸로 하자.'],
  }
  return (s, key, wish = false, ride = false) => {
    const start = voices.indexOf(firstSpring.key(s))
    const quarter = Math.floor((s.turn - START) / 3)
    if (!quarter && key === 'like' && (s.flags.survey || s.flags.fronted)) return first[start]
    const line = (wish ? wants : words)[key === 'near' ? (ride ? 'meet' : 'snack') : key]
    const step = s.temper.fresh ? 3 : 5
    return line[(start + quarter * step) % line.length]
  }
})()
const splitSlot = (key) => key.split(':')
const slotSubject = (key) => (key.includes(':') ? Number(key.split(':')[1]) : null)
// 아이가 좋아하는 과목에 닿는 저녁인가. 취미는 과목 번호가 아니라 하는 일로 잇는다: 과학 실험, 운동, 책 읽기, 그림과 영상.
const hobbyTaste = { 2: 4, 3: 5, 4: 0, 5: 5 }
const tasteOf = (key) => (key.startsWith('hobby:') ? (hobbyTaste[slotSubject(key)] ?? null) : slotSubject(key))
const subjectName = (i) => (i === 5 ? '예체능' : skills[i])
// 학원은 실력에 따라 반이 갈린다. 높은 반은 더 배우고 더 힘들다.
const classNames = ['기초반', '기본반', '심화반', '최상위반']
function classLevel(s, sub) {
  const gap = s[skills[sub]] - normOf(s)
  return gap < -9 ? 0 : gap < 5 ? 1 : gap < 15 ? 2 : 3
}
function slotName(s, key, long = false) {
  const [type, n] = splitSlot(key)
  if (type === 'hobby') return hobbies[n]?.[0] || '취미'
  if (n == null) return acts[type].name
  const sub = subjectName(Number(n))
  if (type === 'self') return sub + ' 혼자 공부'
  if (type === 'academy' && long && n < 5) return sub + ' 학원 ' + classNames[classLevel(s, +n)]
  return sub + ' ' + acts[type].name
}
// 취미는 하는 일이 바로 보이게 저마다 다른 그림을 쓴다. 순서는 base.js 의 hobbies 와 같다.
const hobbyIcons = ['rest', '친구', '과학', 'hobby', '국어', '표현', 'self', 'ride']
const slotIcon = (key) => {
  const [type, n] = splitSlot(key)
  if (type === 'hobby') return hobbyIcons[n] || 'hobby'
  return n == null ? type : { academy: subjectName(+n) === '예체능' ? '표현' : skills[n] }[type] || type
}
function slotCost(s, key) {
  const [type, n] = splitSlot(key)
  if (type === 'hobby') return hobbies[n]?.[1] || 0
  return acts[type].fee[stage(s)]
}
const boardCost = (s, board = s.board) => sum(board.map((k) => slotCost(s, k)))
// 이야기 글이 쓰는 값: 지금 시간표의 한 달 합계
const feeOf = (s) => boardCost(s)
// 기숙사에 사는 아이는 학기 중 평일 저녁에 학교 밖으로 못 나간다. 학원과 가족 저녁은 토요일과 일요일에만 된다(highs.js 의 dormTerm).
const dormShut = (s, key, day) => day < 5 && ['academy', 'tutor', 'live', 'family'].includes(splitSlot(key)[0]) && dormTerm(s)
// 그런 저녁이 평일에 놓였으면 주말의 빈 저녁과 바꾼다. 주말에도 자리가 없으면 그 과목을 기숙사에서 혼자 공부한다.
function dormSeat(s, board) {
  const week = [...board]
  week.forEach((k, d) => {
    if (!dormShut(s, k, d)) return
    const to = [5, 6].find((w) => !dormShut(s, week[w], d))
    if (to != null) [week[d], week[to]] = [week[to], k]
    else week[d] = lessonKind(k) ? 'self:' + slotSubject(k) : 'rest'
  })
  return week
}
// 저녁에 집에서 나갔다 와야 하는 날이 며칠인가. 기숙사의 평일은 학교 안에서 모인다.
const goesOut = (s, k, d) => !!acts[splitSlot(k)[0]].out && !(d < 5 && dormTerm(s))
const outNights = (s, board = s.board) => board.filter((k, d) => goesOut(s, k, d)).length
function slotLoad(s, key, day = 6) {
  const [type, n] = splitSlot(key)
  let load = acts[type].load
  if (type === 'academy') load *= [0.9, 1, 1.08, 1.2][classLevel(s, +n)]
  // 먼 동네에서는 오가는 길도 일이다. 부모가 옆에 있으면 차로 데려다준다.
  if (goesOut(s, key, day)) {
    const way = type === 'live' ? towns[s.area][3] : Math.min(22, towns[s.area][3])
    load += (way / 14) * (s.role === 'near' ? 0.6 : 1)
  }
  return load
}
// 새 학교에 막 들어간 두 달. 중1과 고1의 봄이거나 전학을 간 뒤다.
const newPlace = (s) => +((([48, 49, 84, 85].includes(s.turn)) || (s.flags?.newSchool != null && s.turn - s.flags.newSchool >= 0 && s.turn - s.flags.newSchool < 2)))
// 이 아이가 무리 없이 다닐 수 있는 학원·과외 저녁 수
const comfort = (s) => [3, 4, 4, 4][stage(s)] + (s.temper.resilient ? 1 : 0) - (s.temper.sensitive ? 1 : 0)
// 여름방학은 7월 넷째 주부터 8월 셋째 주까지, 겨울방학은 1월 한 달. 주를 모르고 묻는 자리에서는 8월을 통째로 친다.
const isVacation = (s) =>
  year(s) < 10 && (month(s) === 1 || (month(s) === 8 && !(s.week > 2)) || (month(s) === 7 && s.week === 3))
const breakStart = (s) => (month(s) === 1 ? s.week === 0 : month(s) === 7 && s.week === 3),
  breakEnd = (s) => s.week === (month(s) === 1 ? 3 : 2)
// 정기시험. 중학교는 1학년 2학기부터 본다.
// 달마다 [몇째 주, 시험 이름]. 중3은 고등학교 원서에 넣을 성적을 11월에 마감하느라 2학기 시험이 한 달씩 이르다.
const examTable = {
    4: [3, '1학기 중간고사'],
    7: [0, '1학기 기말고사'],
    10: [1, '2학기 중간고사'],
    12: [0, '2학기 기말고사'],
  },
  lastMiddleTable = { 4: examTable[4], 7: examTable[7], 9: [3, examTable[10][1]], 11: [0, examTable[12][1]] }
function examOf(s) {
  const y = year(s),
    m = month(s)
  // 중1 1학기는 자유학기라 시험이 없고, 고3은 1학기까지만 본다.
  if (y < 4 || (y === 4 && m < 9) || y > 9 || (y === 9 && m > 8)) return null
  return (y === 6 ? lastMiddleTable : examTable)[m] || null
}
const examName = (s) => examOf(s)?.[1] || '',
  examWeek = (s) => examOf(s)?.[0] ?? -1
// 시험 앞(-1), 시험 치는 주(0), 시험 끝난 뒤 한 주(1). 그 밖의 때는 null.
function examPhase(s) {
  const next = { turn: s.turn + 1 }
  if (!examName(s)) return s.week === 3 && examName(next) && examWeek(next) === 0 ? -1 : null
  const gap = s.week - examWeek(s)
  return gap < 0 ? -1 : gap < 2 ? gap : null
}
const finished = (s) => year(s) >= 9 && !!s.sat
const lastSprint = (s) => year(s) >= 9 && !s.sat && !on(s, 'hired') && monthInSchool(s) >= 5
function slotReason(s, key, day, board = s.board) {
  const [type] = splitSlot(key),
    st = stage(s)
  if (!acts[type]) return '없는 일정이에요.'
  if (type === 'live') {
    if (st < 2) return '현장 강의(현강)는 고등학교부터 들어요.'
    if (day < 5) return '현강은 토요일과 일요일에 있어요.'
    if (!(s.flags.classUntil >= s.turn)) return '현강 자리가 있어야 해요. 접수하는 날을 기다려요.'
  }
  if (s.repeatMode === 3 && ['academy', 'tutor', 'live', 'family'].includes(type))
    return '기숙 학원에서는 밖에 나갈 수 없어요.'
  if (dormShut(s, key, day)) return '아이가 기숙사에 살아서 평일에는 안 돼요. 토요일이나 일요일에 넣어 주세요.'
  if (acts[type].paid && s.현금 < -200 && !board.includes(key))
    return '통장이 마이너스라 새로 등록할 수 없어요.'
  return ''
}
// 고른 시간표에서 넣을 수 없는 저녁을 비운다. 통장이 비었으면 다니던 만큼까지만 다닌다.
function allowed(s, next) {
  const had = {},
    used = {}
  for (const k of s.board) had[k] = (had[k] || 0) + 1
  return dormSeat(s, next).map((k, d) => {
    if (slotReason(s, k, d)) return 'rest'
    used[k] = (used[k] || 0) + 1
    return acts[splitSlot(k)[0]].paid && s.현금 < -200 && used[k] > (had[k] || 0) ? 'rest' : k
  })
}
// 내가 맡을 일을 바꾼다. 언제부터 같은 일을 이어 왔는지도 적어 둔다.
function takeRole(s, role) {
  if (!meRoles[role] || s.role === role) return
  s.role = role
  s.nearFrom = role === 'near' ? s.turn : null
}
// 중학생이 된 뒤로 일 년 넘게 곁에만 붙어 있으면 아이는 고마움보다 갑갑함을 먼저 느낀다.
const clingMonths = (s) => (s.role === 'near' && s.nearFrom != null && year(s) >= 4 && year(s) < 10 ? s.turn - Math.max(s.nearFrom, 48) : 0)
const clingFade = (s) => 1 - limit((clingMonths(s) - 11) * 0.05, 0, 0.4)
// 부모는 한 계절에 한 가지만 챙길 수 있다. 그 일을 마지막으로 챙긴 지 몇 달이 지났는지 센다.
const monthsSince = (s, role) => (s.role === role ? 0 : s.turn - (s.tended?.[role] ?? s.turn))
// 화면에 ‘몇 달째 미룸’이라고 적을 때 쓴다. 고3 한 해만 맡은 집에서는 맡은 달부터 센다. 앞의 일곱 해에 못 챙긴 것은 내가 미룬 게 아니다.
const putOff = (s, role) => Math.min(monthsSince(s, role), s.jumped == null ? 999 : s.turn - s.jumped)
// 여섯 주 안에 고른 일로 이 수치가 올랐나. 때는 affairs.js 의 slideCare 가 적는다.
const justRaised = (s, key) => weekNo(s) - (s.touch?.[key] ?? -99) <= 6
// 시간표가 만드는 힘. 수치마다 '이대로 가면 닿는 곳'을 정해 두고 매주 조금씩 다가간다.
function pressure(s) {
  const st = stage(s),
    y = year(s),
    t = s.temper,
    board = s.board,
    home = presets[s.family.diff].load
  const n = (k) => board.filter((x) => x === k || x.split(':')[0] === k).length
  // 세 달까지는 괜찮다. 그보다 오래 미룬 일은 한 달에 한 걸음씩 멀어진다.
  const away = (k) => Math.max(0, monthsSince(s, k) - 3)
  const lessons = lessonCount(board),
    // 한 칸 욕심까지는 버틴다. 그다음부터는 학원비를 내고 마음을 잃는다.
    over = Math.max(0, lessons - comfort(s) - 1),
    // 혼자 하는 저녁은 3일까지가 약이다. 그보다 길면 지루하고 외롭다. 기숙 학원과 기숙사에서는 다 같이 앉아서 한다.
    dorm = dormTerm(s),
    alone = dorm || (st === 3 && s.repeatMode === 3) ? 0 : Math.max(0, n('self') + n('online') - 3),
    hub = towns[s.area][7],
    rides = outNights(s, board)
  const load = sum(board.map((k, d) => slotLoad(s, k, d))) * [1, 0.88, 0.7, 0.7][st]
  const exam = examName(s) ? 1 : 0,
    vacation = isVacation(s),
    done = finished(s),
    sprint = lastSprint(s) ? 1 : 0
  const school = done ? 6 : st === 3 ? [9, 15, 25, 31][s.repeatMode] : [15, 21, 26][st] - (vacation ? 10 : 0)
  // 몇 해 동안 시킨 취미가 아이 몸에 남긴 몫(gifts.js)
  const gift = (k) => (typeof gifts === 'undefined' ? 0 : gifts.push(s, k)) + (typeof grow === 'undefined' ? 0 : grow.push(s, k))
  const F = limit(
    school +
      load +
      exam * 9 +
      sprint * 5 +
      (y === 9 && !done ? 3 : 0) +
      (t.sensitive ? 3 : 0) -
      (t.resilient ? 4 : 0) +
      (on(s, 'weak') ? 8 : 0) -
      (s.dir === 'easy' ? 4 : 0) +
      gift('피로') +
      Math.max(0, s.commute - 12) * 0.1,
  )
  const near = s.role === 'near' ? 1 : 0,
    // 기숙 학원에 들어가 있으면 곁에 있고 싶어도 못 있는다. 고등학교 기숙사는 날마다 전화하고 두 주에 한 번은 집에 온다.
    beside = near * (st === 3 && s.repeatMode === 3 && !done ? 0.4 : dorm ? 0.6 : 1),
    work = s.role === 'work' ? 1 : 0,
    us = s.role === 'us' ? 1 : 0,
    info = s.role === 'info' ? 1 : 0
  // 성적이 또래보다 여섯 점은 앞서야 마음이 놓인다. 그보다 뒤지면 성적표가 올 때마다 온 집이 예민해진다.
  const greed = typeof greedOf === 'function' ? greedOf(s) + 2 : 2
  const behind =
    done || y >= 10
      ? 0
      : limit(normOf(s) + 6 - mean([0, 1, 2, 3, 4].map((i) => s[skills[i]])), 0, 16) * [0.4, 1, 1, 1][st]
  const S = limit(
    38 +
      [0, 3, 8, 8][st] +
      behind * 0.5 +
      greedStress[greed] +
      Math.max(0, load) * 0.2 +
      exam * 11 +
      sprint * 9 +
      (y === 9 && !done ? 5 : 0) +
      (hub - 0.5) * 7 +
      Math.max(0, F - 55) * 0.5 +
      over * 2 +
      alone -
      n('family') * 5 -
      n('rest') * 2 -
      n('hobby') * 4 -
      (s.신뢰 - 50) * 0.17 -
      (s.부부 - 50) * 0.14 +
      (s.예민 - 30) * 0.1 +
      (t.sensitive ? 4 : 0) +
      // 속마음을 돌려 말하는 아이는 혼자 안고 있고, 새 학교에서는 익숙해질 시간이 필요한 아이가 더 힘들다.
      (t.candor ? -1.5 : 1.5) +
      newPlace(s) * (t.fresh ? -2 : 4) -
      (typeof homeThings === 'undefined' ? 0 : homeThings.petCalm(s)) -
      natureKnow(s) * 0.7 +
      gift('스트레스') +
      ({ study: 2, balance: -2, easy: -4 }[s.dir] || 0) +
      home.hope[st] +
      // 등을 돌리고 사는 집의 아이는 눈치를 보느라 쉬어도 쉬는 게 아니다.
      (coldWeeks(s) ? 6 : 0) -
      (done ? 14 : 0),
  )
  const W = limit(
    51 -
      behind * 0.15 +
      greedWill[greed] +
      n('hobby') * 6 +
      gift('열정') +
      n('family') * 2 +
      (board.some((k) => tasteOf(k) === s.affinity) ? 3 : 0) +
      ({ like: 4, balance: 2, study: -2 }[s.dir] || 0) +
      newPlace(s) * (t.fresh ? 4 : -1) -
      Math.max(0, s.피로 - 57) * 0.55 -
      Math.max(0, s.스트레스 - 50) * 0.5 -
      over * 4 -
      alone * 3 -
      // 계절마다 말해 봐야 소용없었던 아이는 바라는 것도 그만둔다.
      limit((s.unheard - 3) * 1.5, 0, 9) +
      (s.신뢰 - 50) * 0.15 -
      (on(s, 'burnout') ? 16 : 0),
  )
  // 사춘기에는 가만히 있어도 멀어진다.
  const growing = [0, 0, 0, 3, 10, 20, 17, 11, 7, 2, 2][y]
  const T = limit(
    43 +
      n('family') * 4 +
      n('rest') * 0.5 +
      (s.root?.신뢰 || 0) +
      beside * 17 * clingFade(s) -
      Math.min(12, away('near') * 1.2) -
      // 아이 혼자 있는 저녁이 3일을 넘고 부모는 일만 하는 집은 빨리 멀어진다.
      work * (6 + (st === 2 ? 4 : 0) + Math.max(0, n('rest') - 3) * 5) -
      info +
      us -
      growing -
      over * 8 -
      // 짓눌린 아이는 제일 가까운 사람부터 미워한다.
      Math.max(0, s.스트레스 - 58) * 0.25 -
      Math.max(0, s.예민 - 30) * 0.2 +
      // 자기를 아는 부모한테서는 덜 멀어진다.
      natureKnow(s) * 1.7 -
      (on(s, 'closed') ? 8 : 0) +
      // 수능이 끝나면 아이도 나도 말이 부드러워진다.
      (done ? 11 : 0) +
      // 고등학교에서는 같이 입시를 치르느라 할 말이 많아진다. 학원에 치이는 집에는 그럴 틈이 없다. 이미 가까운 집에는 조금만 보탠다.
      (st === 2 && !done && board.filter((k) => slotSubject(k) != null).length > 2 ? Math.max(0, (s.신뢰 < 75 ? 7 : 4) - over * 2) : 0),
  )
  const H = limit(
    72 +
      home.parents -
      (y - 2) * 0.7 -
      // 평일 저녁에 데리러 갈 일이 없는 집은 덜 지친다.
      near * (dorm ? 3 : 7) -
      rides * (near ? 2.8 : 0.8) -
      work * 17 -
      info * 5 +
      us * 9 -
      Math.min(9, away('us') * 0.4) -
      (on(s, 'separate') ? 9 : 0),
  )
  const P = limit(75 + home.parents - (y - 2) * 0.7 - rides * (near ? 0.6 : 2) - work * 8 + us * 7)
  const I = limit(
    18 +
      behind * 0.8 +
      Math.max(0, 52 - s.체력) * 0.6 +
      Math.max(0, 45 - s.부부) * 0.4 +
      (s.현금 < 0 ? 12 : 0) +
      Math.max(0, s.스트레스 - 50) * 0.2 -
      // 강아지와 걷는 저녁
      (typeof homeThings === 'undefined' ? 0 : homeThings.petWalk(s) * 3),
  )
  const B = limit(
    50 -
      behind * 0.3 +
      (s.root?.부부 || 0) +
      // ‘우리 둘을 챙긴다’만 골라 놓고 손을 놓으면 반만 오른다. 가족 저녁을 먹고, 이야기에서 짝의 편을 들어 줄수록 더 오른다.
      us * (9 + Math.min(2, n('family')) * 3 + (justRaised(s, '부부') ? 6 : 0)) -
      Math.min(18, away('us') * 1.2) -
      work * 8 -
      info * 2 +
      n('family') * 1.5 -
      Math.max(0, s.예민 - 25) * 0.25 -
      (s.현금 < 0 ? 14 : s.현금 < 200 ? 4 : 0) -
      (s.배우자 < 35 ? 6 : 0),
  )
  // 힘든 철에는 같은 하루도 더 무겁다. 이번 계절에만 고른 카드도 저마다 세 달의 결을 바꾼다.
  const heavy = spellOf(s)?.push || {},
    weight = spellWeight(s),
    only = (typeof onceNow === 'function' && onceNow(s)?.push) || {},
    // 고른 일이 남긴 자리. 사이(신뢰, 부부)는 위에서 이미 넣었다.
    left = (k) => (k === '신뢰' || k === '부부' ? 0 : s.root?.[k] || 0),
    lean = (k, n) => limit(n + (heavy[k] || 0) * weight + (only[k] || 0) + left(k) + affairPush(s, k)),
    // 선 아래로 내려간 사이와 의욕은 제자리로 돌아가지 않고 계속 내려간다.
    slip = (k, n, speed) => [slideAim(s, k, lean(k, n), speed), speed]
  return {
    lessons,
    over,
    rides,
    load,
    exam,
    aims: {
      피로: [lean('피로', F), 0.22],
      스트레스: [lean('스트레스', S), 0.18],
      열정: slip('열정', W, 0.12),
      신뢰: slip('신뢰', T, 0.042),
      다른신뢰: [limit(55 + n('family') * 3 + work * 4 - growing * 0.7), 0.03],
      부부: slip('부부', B, 0.03),
      체력: [lean('체력', H), 0.15],
      배우자: [lean('배우자', P), 0.15],
      예민: [lean('예민', I), 0.18],
      친구: [
        lean(
          '친구',
          46 +
            (t.social ? 7 : 0) +
            gift('친구') +
            // 단짝과 같은 반이 됐는지(klass.js)
            (typeof klass === 'undefined' ? 0 : klass.push(s)) +
            n('hobby:1') * 13 +
            n('study') * 4 +
            n('hobby:3') * 4 -
            over * 4 -
            alone * 4 +
            (on(s, 'phone') ? 4 : 0),
        ),
        // 따돌림처럼 친구를 잃는 일이 벌어지는 동안에는 빠르게 멀어진다. 단짝과 깊이 사귀게 한 집은 멀어진 뒤에 두 배로 빨리 돌아온다.
        affairPush(s, '친구') < 0 ? 0.08 : 0.03 * (s.친구 < 50 && typeof gifts !== 'undefined' ? gifts.mend(s) : 1),
      ],
      자율: [
        limit(
          // 혼자 앉아 본 저녁이 길러 준다. 남이 시키는 저녁이 많거나 놀기만 하는 집에서는 도로 준다.
          40 +
            home.alone +
            st * 4 +
            Math.min(3, n('self')) * 6 +
            Math.min(2, n('online')) * 3 +
            Math.min(3, n('hobby')) * 2 +
            Math.min(2, n('rest')) -
            lessons * 2 -
            over * 4 +
            (t.order ? 4 : 0) +
            (s.dir === 'easy' ? 3 : 0),
        ),
        0.045,
      ],
      집중: [
        lean(
          '집중',
          58 -
            Math.max(0, s.피로 - 50) * 0.5 -
            Math.max(0, s.스트레스 - 50) * 0.35 +
            n('self') * 1.5 +
            gift('집중') +
            n('hobby:3') * 3 -
            (on(s, 'phone') ? 5 : 0),
        ),
        0.06,
      ],
      성실: [
        limit(
          50 +
            (t.order ? 6 : 0) +
            // 하고 싶은 것만 하는 계절에는 하기 싫은 날에도 앉는 버릇이 풀린다.
            ({ balance: 5, study: 3, like: -7, easy: -9 }[s.dir] || 0) -
            slackOf(s) * 1.4 +
            n('self') * 2.5 +
            (s.열정 - 55) * 0.2 -
            (on(s, 'burnout') ? 8 : 0),
        ),
        0.02,
      ],
    },
  }
}
// 세 달 넘게 짓눌리거나 하기 싫은 채로 앉아 있는 아이는 학원에 가도 남는 것이 없다.
const numb = (s) => (s.streak.numb || 0) >= 12
// 힘에 부치는데 의욕까지 떨어진 아이를 재촉하면 진도를 나가도 덜 남는다.
// 한쪽이 풀리면 이 부담부터 사라진다. 이미 배운 실력은 깎지 않는다.
const studyStrain = (s) => s.dir === 'study' ? limit(Math.min(s.스트레스 - 50, 60 - s.열정), 0, 20) : 0
// 배우는 힘. 피곤하고 짓눌리면 같은 학원비를 내고 절반도 못 가져온다.
function learningPower(s) {
  const power =
    1.18 -
    studyStrain(s) * 0.016 -
    Math.max(0, s.피로 - 56) * 0.017 -
    Math.max(0, s.스트레스 - 52) * 0.0065 +
    // 하고 싶어서 하는 아이는 같은 저녁에 더 배운다. 마음을 챙긴 집이 성적에서도 앞서야 한다.
    (s.열정 - 60) * (s.열정 > 60 ? 0.005 : 0.0043) +
    (s.집중 - 52) * 0.0025 +
    (s.성실 - 50) * 0.004 +
    // 집에 내 편이 있는 아이가 오래 버틴다.
    (s.신뢰 - 62) * 0.002
  return (
    limit(power, 0.15, 1.55) *
    // 어떤 아이인지 아는 집은 아이에게 맞게 시킨다. 성향을 다 알아낸 집은 같은 저녁에 열에 하나쯤 더 배운다.
    (1 + 0.02 * natureKnow(s)) *
    (on(s, 'burnout') ? 0.5 : 1) *
    (numb(s) ? 0.88 : 1) *
    (typeof greedOf === 'function' ? greedPower[greedOf(s) + 2] : 1)
  )
}
// 같은 방식도 아이에 따라 맞고 안 맞는다.
function fitOf(s, type) {
  const t = s.temper
  return (
    {
      academy: (t.social ? 1.05 : 0.96) + (t.competitive ? 0.04 : 0),
      tutor: t.social ? 0.95 : 1.1,
      live: t.competitive ? 1.08 : 0.95,
      study: t.social ? 1.35 : 0.8,
      online: t.reason ? 1.08 : 0.94,
      self: (t.order ? 1.1 : 0.94) + (t.social ? 0 : 0.05),
    }[type] ?? 1
  )
}
function slotGain(s, key) {
  const [type, n] = splitSlot(key),
    hub = towns[s.area][7]
  if (!acts[type].gain) return 0
  let g = acts[type].gain
  // 혼자 하는 공부는 스스로 할 줄 아는 만큼만 남는다.
  if (type === 'self') g = (0.06 + s.자율 * 0.0072) * (s.role === 'near' ? (s.신뢰 < trustLevels.talk ? 0.92 : 1.12) : 1)
  if (type === 'online') g = 0.14 + s.자율 * 0.0072
  // 고등학교 공부는 스스로 푼 시간이 남는다. 알아서 하는 아이는 학원비를 안 들이고도 많이 는다. 돈이 빠듯한 집이 최상위를 바라볼 길이 여기다.
  if (['self', 'online', 'study'].includes(type) && year(s) > 6) g *= 1 + limit((s.자율 - 68) * 0.045, -0.15, 0.45)
  // 큰 학원가에는 고를 수 있는 반이 많다. 비싼 월세를 내는 까닭이다.
  if (type === 'academy') g *= [0.94, 1, 1.07, 1.13][classLevel(s, +n)] * (0.84 + 0.26 * hub)
  // 어느 선생님이 우리 아이에게 맞는지 아는 집은 같은 돈을 내고 더 배운다.
  if (acts[type].paid) g *= 1 + limit((s.정보 - 40) * 0.004, -0.06, 0.16)
  if (type === 'live') g *= 0.92 + 0.16 * hub
  // 학원은 모르는 것을 알려 준다. 80점 위에서 갈리는 것은 틀린 문제를 혼자 다시 풀어 본 시간이라, 거기서부터는 돈을 써도 덜 오른다.
  if (acts[type].paid && year(s) > 6 && n < 5) g *= 1 - limit((s[skills[n]] - 78) * 0.045, 0, 0.4)
  return g * fitOf(s, type)
}
const hobbyGrowth = { 2: { 과학: 0.05 }, 3: { 표현: 0.05 }, 4: { 국어: 0.06, 사회: 0.02 }, 5: { 표현: 0.1 } }
// 같은 취미를 되풀이하는 저녁은 갈수록 덜 는다. 공짜 책 읽기가 돈 낸 수업을 이기지 않게 한다.
const hobbyAgain = [1, 0.7, 0.45, 0.3, 0.2, 0.15, 0.1]
// 높이 올라갈수록 같은 저녁에 덜 는다. 0.62였을 때는 수능 달 실력이 골고루 87점, 읽는 공부 89점까지 올라가서 최상위가 너무 흔했다.
const growthRoom = (x) => 1 - 0.75 * (x / 100) ** 2.4
// 고등학교의 윗 점수. 76점을 넘은 과목부터는 저녁에 앉혀 놓는 것만으로는 잘 안 오른다. 하고 싶어서 하고(의욕), 잘 자고(피곤함), 집에 내 편이 있고(사이),
// 시키지 않아도 하는(스스로 하기) 아이라야 끝까지 오른다. [이만큼이면 하나도 안 챙긴 것, 이만큼이면 다 챙긴 것]
// 넷을 평균 내되 제일 모자란 것이 절반을 정한다. 여섯쯤 챙긴 집이 보통이고, 그보다 못 챙긴 집은 80점대에서 멈춘다.
// 86점부터 더 더디게 하는 것으로는 안 됐다. 모두 똑같이 느려질 뿐이고, 이야기에서 오르는 점수(base.js 의 learnedRate)가 그 셈을 안 거쳤다.
const topNeeds = { 열정: [48, 68], 피로: [66, 53], 신뢰: [52, 72], 자율: [60, 80] }
const topCares = (s) => Object.entries(topNeeds).map(([k, [none, full]]) => [k, limit((s[k] - none) / (full - none), 0, 1)])
function topCare(s) {
  const list = topCares(s).map(([, v]) => v)
  return Math.min(...list) * 0.5 + mean(list) * 0.5
}
const topRoom = (s, x) => (year(s) < 7 || finished(s) ? 1 : 1 - limit((x - 76) / 10, 0, 1) * (0.61 - topCare(s)) * 1.5)
// 윗 점수에서 막힌 집에 알려 줄 것. 다섯 과목 평균이 80점은 되는데 덜 챙긴 것이 있을 때만, 제일 모자란 것의 이름을 준다.
function topBlock(s) {
  if (year(s) < 7 || finished(s) || mean(skills.slice(0, 5).map((k) => s[k])) < 80 || topCare(s) >= 0.5) return null
  return topCares(s).reduce((a, b) => (b[1] < a[1] ? b : a))[0]
}
const topWhy = {
  열정: '의욕이 모자라서 80점 위로는 잘 안 올라요. 좋아하는 걸 하는 저녁이 있어야 해요.',
  피로: '피곤해서 80점 위로는 잘 안 올라요. 쉬는 저녁이 있어야 해요.',
  신뢰: '나와 사이가 멀어서 80점 위로는 잘 안 올라요. 같이 있는 저녁이 있어야 해요.',
  자율: '스스로 하는 힘이 모자라서 80점 위로는 잘 안 올라요. 혼자 공부하는 저녁이 있어야 해요.',
}
// 저녁마다 배우는 몫. 같은 과목을 겹치거나 혼자 하는 저녁이 길어지면 갈수록 덜 는다.
// 요일 차례가 아니라 많이 배우는 저녁부터 센다.
const sameAgain = [1, 0.88, 0.5, 0.25, 0.12, 0.08, 0.05],
  aloneAgain = [1, 0.88, 0.6, 0.4, 0.25, 0.15, 0.1]
function nightGains(s) {
  const gains = s.board.map((key) => slotGain(s, key)),
    same = {}
  let alone = 0
  // 배우는 몫이 같으면 저녁의 이름으로 줄을 세운다. 요일을 바꿔 놓아도 합은 같아야 한다.
  const byGain = (a, b) => gains[b] - gains[a] || s.board[a].localeCompare(s.board[b])
  for (const day of [...gains.keys()].sort(byGain)) {
    const [type, n] = splitSlot(s.board[day])
    if (n == null || type === 'hobby') continue
    same[n] = (same[n] || 0) + 1
    gains[day] *= sameAgain[same[n] - 1] * (type === 'self' || type === 'online' ? aloneAgain[alone++] : 1)
  }
  return gains
}
// 그날 얼마나 배워 오는지: 끙끙 0.62, 그럭저럭 1, 술술 1.28
const nightLuck = [0.62, 1, 1.28]
// 멀쩡한 아이도 대여섯 번에 한 번은 막힌다. 지치고 짓눌릴수록, 처진 과목일수록 막히는 저녁이 는다.
const stuckUnder = (ease) => limit(1.2 - ease * 0.94, 0.08, 0.86),
  smoothOver = (ease) => 1 - limit(ease * 0.95 - 0.6, 0.04, 0.6)
const nightMark = (ease, chance) => (chance >= smoothOver(ease) ? 2 : chance >= stuckUnder(ease) ? 1 : 0)
// 운을 모를 때 쓰는 그날 몫의 평균
const evenLuck = (ease) => {
  const top = smoothOver(ease),
    low = stuckUnder(ease)
  return nightLuck[0] * low + nightLuck[1] * (top - low) + nightLuck[2] * (1 - top)
}
// 학교마다 저녁 공부가 실력이 되는 빠르기. 고등학교부터는 매일 앉아 있는 만큼 크게 갈린다.
// 모두 1이면 아무리 잘 키워도 고3에 또래 평균을 못 넘고, 고등학교가 1.79면 공부에 힘준 집 셋에 둘이 최상위에 간다.
const stagePace = [1.1, 1.28, 1.5, 1.5]
// 과목마다 느는 빠르기. 수학은 같은 저녁을 써도 더디고, 사회와 과학은 외운 만큼 는다.
const subjectPace = [1, 0.8, 0.95, 1.06, 1.06, 1]
// 방향마다 배우는 빠르기가 다르다. 좋아하는 걸 밀어주는 동안 다른 과목은 조금 느리다.
const dirPaces = {
  // [가장 좋아하는 과목, 나머지]
  study: [1.29, 1.17],
  balance: [1.18, 1.085],
  like: [1.18, 0.79],
}
// 세 계절 내리 하고 싶은 대로만 하면 하기 싫은 과목은 자꾸 내일로 밀린다. 한 번 거절하면 처음부터 다시 센다.
const slackOf = (s) => limit((s.heardRow || 0) - 2, 0, 5)
// 의욕이 바닥이면 '공부에 힘준다'고 정해도 책상에 앉아만 있다.
const pushPace = (s, n) => (s.dir === 'study' ? 1 + (n - 1) * limit(0.4 + s.열정 / 100, 0.55, 1) : n)
const dirPace = (s, sub) =>
  pushPace(s, (dirPaces[s.dir] || [1.12, 1])[sub === s.affinity ? 0 : 1]) *
  (sub === s.affinity ? 1 : 1 - slackOf(s) * 0.022)
// 높은 자리는 챙겨야 지켜진다. 75를 넘은 만큼 매주 조금씩 내려온다. 학년이 올라갈수록, 사춘기에 제일 많이 내려온다.
// 그 수치를 돌보는 카드를 골랐거나 여섯 주 안에 그걸 올린 일이 있으면 덜 내려온다. 75 아래의 셈은 달라지지 않는다.
const holdRate = { 신뢰: [0.03, 0.05, 0.08, 0.12, 0.12, 0.1, 0.1, 0.1], 부부: [0.03, 0.04, 0.05, 0.06, 0.06, 0.06, 0.06, 0.06], 열정: [0.03, 0.05, 0.07, 0.08, 0.08, 0.08, 0.08, 0.06], 자율: [0.03, 0.03, 0.04, 0.05, 0.05, 0.04, 0.04, 0.04] }
const holdCare = {
  신뢰: (s) => s.role === 'near' || s.board.filter((k) => k === 'family').length > 1,
  부부: (s) => s.role === 'us',
  열정: (s) => ['like', 'easy'].includes(s.dir) || s.board.filter((k) => k.startsWith('hobby:')).length > 1,
  자율: (s) => s.board.filter((k) => /^(self|online)/.test(k)).length > 1,
}
function letGo(s, key) {
  const over = s[key] - 75
  if (!(over > 0) || !holdRate[key] || year(s) > 9) return 0
  const care = (holdCare[key](s) ? 0.4 : 0) + (justRaised(s, key) ? 0.3 : 0)
  return over * holdRate[key][Math.max(0, year(s) - 2)] * (1 - care)
}
// 단계가 오를 때마다 받는 카드(grow.js)가 여덟 해 동안 과목 실력을 일고여덟 점 올려 준다. 그만큼 평소에 느는 몫을 줄여서 수능 달의 실력을 전과 같게 맞춘다.
const growShare = 0.75
// 한 주를 보낸다. luck 이 없으면 평균으로만 흘러 앞날을 어림할 때 쓴다.
function passWeek(s, luck) {
  const p = pressure(s),
    power = learningPower(s),
    grown = [0, 0, 0, 0, 0, 0],
    gains = nightGains(s),
    even = evenLuck(power),
    played = {},
    nights = []
  s.board.forEach((key, day) => {
    const [type, n] = splitSlot(key),
      sub = n == null || type === 'hobby' ? null : +n
    let out = null
    if (sub != null) {
      const chance = luck ? roll(s, 'night/' + s.week + '/' + day) : 0.5,
        skip = Math.max(0, s.스트레스 - 62) * 0.005 + Math.max(0, 42 - s.신뢰) * 0.005
      const ease =
        power +
        limit((s[skills[sub]] - normOf(s)) * 0.012, -0.14, 0.12) +
        limit((fitOf(s, type) - 1) * 0.9, -0.16, 0.1)
      out = luck && lessonKind(key) && chance < skip ? -1 : nightMark(ease, chance)
      // 처진 과목이나 안 맞는 방식은 자주 막히지만, 배우는 몫의 평균은 어느 저녁이나 같다.
      const share = luck ? ((nightLuck[out] ?? 0) / evenLuck(ease)) * even : even
      grown[sub] += 0.0985 * stagePace[stage(s)] * gains[day] * power * share * s.aptitude * subjectPace[sub] * dirPace(s, sub) * (typeof grow === 'undefined' ? 1 : grow.learn(s, sub))
    } else if (type === 'hobby') {
      const again = hobbyAgain[(played[n] = (played[n] ?? -1) + 1)] * (s.dir === 'like' ? 1.4 : 1)
      for (const [k, v] of Object.entries(hobbyGrowth[n] || {})) grown[skills.indexOf(k)] += v * again
    }
    nights.push({ day, key, type, sub, out })
  })
  // 학교에서 배우는 몫. 재수는 낮에 다니는 곳이 이 자리를 대신한다.
  const st = stage(s)
  const daily = finished(s) ? 0 : st === 3 ? [0, 0.06, 0.17, 0.21][s.repeatMode] : isVacation(s) ? 0 : 0.027
  // 저녁 수업을 버거워하는 아이도 낮에 학교에서 들은 기본 진도는 조금 남는다.
  // 방학과 수능 뒤에는 수업 자체가 없고, 재수 때는 각자 고른 공부 방식에 따른다.
  const schoolPower = st < 3 ? Math.max(0.45, power) : power
  // 집에서 책을 한 번도 안 펴면 학교에서 배운 것도 덜 남는다.
  const kept = st < 3 && s.board.every((key) => slotSubject(key) == null) ? 0.86 : 1
  skills.forEach((k, i) => {
    const before = s[k]
    // 학교마다 많이 가르치는 과목이 다르다(highs.js 의 power).
    adjust(s, k, (daily * schoolPower * kept + grown[i]) * growthRoom(before) * (i < 5 ? topRoom(s, before) * growShare : 1) * highPower(s, i))
    grown[i] = s[k] - before
  })
  for (const [key, [aim, speed]] of Object.entries(p.aims)) {
    let shake = luck && ['피로', '스트레스', '열정'].includes(key) ? (roll(s, key + s.week) - 0.5) * 4 : 0
    // 내려가고 있는 의욕은 흔들려도 아래로만 흔들린다.
    if (key === '열정' && slideMark(s, key) === 'down') shake = -Math.abs(shake) / 3
    adjust(s, key, (aim - s[key]) * speed + shake - letGo(s, key))
  }
  return { ...p, power, nights, grown }
}
// 입시 정보는 달마다 조금씩 잊는다. 모으는 사람이 있는 집에만 쌓인다.
const infoDrift = (s, role, now) =>
  0.3 + towns[s.area][7] * 0.5 + (role === 'info' ? 2.6 * (1 - now / 105) : 0) - now * 0.014
// 그 일을 맡고 몇 달을 보내면 정보가 얼마나 쌓이나. 설명회를 다니는 세 달에는 학원 고르는 날이 한 번 온다.
function infoIn(s, role, months) {
  let now = s.정보
  for (let i = 0; i < months; i++) now = limit(now + infoDrift(s, role, now))
  return now
}
// 선 아래로 내려간 사이와 의욕은 그 주부터 내리막이다. 내다보는 셈에도 넣지 않으면 ‘그대로’라고 해 놓고 세 달 내내 내려간다.
function slideAhead(z) {
  if (z.turn < START + 2) return
  for (const [id, e] of Object.entries(slides)) {
    const at = z.slides?.[id]
    if (!at && z[e.key] < e.edge && !(e.if && !e.if(z))) z.slides = { ...z.slides, [id]: { from: weekNo(z), held: false } }
    else if (at && z[e.key] >= e.safe) {
      z.slides = { ...z.slides }
      delete z.slides[id]
    }
  }
}
// 이 방향으로 세 달을 보내면 어디쯤 가 있을지. 계절 화면이 고르기 전에 보여 준다.
function forecast(s, choice = {}, weeks = 12) {
  const z = { ...s, flags: { ...s.flags }, week: 0, ...choice }
  const now = Object.fromEntries(['피로', '스트레스', '신뢰', '열정', '부부', '체력'].map((k) => [k, s[k]]))
  const start = skills.map((k) => s[k])
  let peak = z.피로
  z.root = { ...s.root }
  if (s.affair) z.affair = { ...s.affair }
  for (let i = 0; i < weeks; i++) {
    z.turn = s.turn + Math.floor(i / 4)
    // 몇째 주인지까지 넣어야 방학과 내리막이 제때 온다.
    z.week = i % 4
    slideAhead(z)
    passWeek(z, false)
    peak = Math.max(peak, z.피로)
    coolAhead(z)
    if (z.week === 3) wearRoots(z)
    // 한 주씩 셈하는 데에는 이야기가 빠져 있다. 세 달마다 그 평균 몫을 보탠다(outlook.js).
    if (i % 12 === 11 && !finished(s)) tideAhead(z)
  }
  z.turn = s.turn
  z.week = 0
  const money = monthMoney(z, true),
    months = Math.max(1, Math.round(weeks / 4))
  // 시간표대로 살 때 드는 돈과, 오늘 바로 내는 특강비는 다르다. 첫날 선택의 효과는
  // choice.현금에 들어 있고, 한정 카드의 일시금(price)은 실제로 정할 때 따로 낸다.
  const only = z.once !== s.once && typeof onceNow === 'function' ? onceNow(z)?.price || 0 : 0,
    nowCost = only + s.현금 - (choice.현금 ?? s.현금),
    due = [...Array(months).keys()].map((i) => yearlyBills[month({ turn: s.turn + i })]).filter(Boolean),
    yearly = sum(due.map(([, n]) => n)),
    bills = yearly + nowCost,
    balance = Math.round(money.net * months - bills),
    net = Math.round(money.net - bills / months)
  // 한 해를 내다볼 때도 책 더미는 세 달 치로 센다. 그래야 방향끼리 견줄 수 있다.
  const growth = skills.map((k, i) => round(((z[k] - start[i]) * 12) / weeks))
  const warns = []
  const lessons = lessonCount(z.board),
    ok = comfort(s),
    leak = learningPower(z) < 0.7
  // 급한 것부터 적는다. 화면에는 앞의 둘만 보인다. 아이가 쓰러지는 일은 돈보다 먼저다.
  // 회사에 먼저 뽑힌 고3은 학원도 시험도 없어서 말을 달리한다.
  const job = year(s) === 9 && on(s, 'hired')
  if (numb(s)) warns.push(job ? '아이가 세 달 넘게 뭘 해도 시큰둥해요. 좋아하는 걸 하는 저녁을 넣어 주세요.' : '아이가 세 달 넘게 앉아만 있어요. 이대로는 배워도 거의 안 남아요.')
  if (z.피로 >= 72) warns.push('이대로면 아이가 코피를 쏟거나 쓰러질 수 있어요.')
  if (!job && !numb(s) && studyStrain(z) >= 10) warns.push('이대로면 진도만 나가고 머리에 잘 안 남아요. 하루는 저녁에 쉬게 해 주세요.')
  else if (z.스트레스 >= 65) warns.push(highs[highKind(s)].dorm || job ? '아이 스트레스가 너무 심해요. 이대로면 의욕도 같이 떨어져요.' : '아이 스트레스가 너무 심해요. 학원을 빠지거나 문을 잠글 수 있어요.')
  if (lessons > ok + 1)
    warns.push(
      leak
        ? `수업이 너무 많아요. 한 달에 ${Math.round(money.tuition)}만 원을 내고 절반은 흘려들어요.`
        : '저녁마다 수업이에요. 아이와 멀어져요.',
    )
  // 통장이 마이너스거나 곧 그렇게 될 집에는 왜 모자라고 무엇을 바꾸면 되는지 말한다.
  // 한 달 평균을 반올림한 값으로는 잔액이 0원 근처인 집에서 마이너스를 놓친다.
  const red = s.현금 >= 0 && nowCost > s.현금 ? `지금 ${nowCost}만 원을 내면 통장이 바로 마이너스가 돼요.`
    : s.현금 < 0 || s.현금 + balance < 0 ? redWords(z, s.현금, net, money, bills / months, months) : ''
  if (red) warns.push(red)
  if (z.피로 < 72 && leak && lessons <= ok + 1 && !job)
    warns.push(z.피로 >= 50 ? '너무 지쳐서 배워도 절반은 흘려들어요.' : '아이 마음이 딴 데 가 있어서 배워도 절반은 흘려들어요.')
  else if (z.피로 >= 62 && z.피로 < 72) warns.push(job ? '아이가 많이 지쳐요. 저녁에는 쉬게 해 주세요.' : '아이가 많이 지쳐요. 시험 기간이 겹치면 탈이 나요.')
  const stuck = !job && topBlock(z)
  if (stuck && z.피로 < 62) warns.push(topWhy[stuck])
  if (z.체력 < 38) warns.push(z.체력 < 27 ? '내가 먼저 쓰러지겠어요.' : '내 체력이 바닥나요. 나도 하루는 쉬어야 해요.')
  if (![2, 3].includes(s.repeatMode) && !highOf(s).dorm && z.board.filter((k) => /^(self|online)/.test(k)).length > 4)
    warns.push('혼자 공부하는 저녁이 너무 많아요. 금방 지루해져요.')
  let budget
  if (!red && balance < 0) {
    // 다달이 새는 집과, 보통 달에는 남는데 보험이나 명절이 끼어 모자라는 계절은 다르다.
    // 어느 집이든 큰돈의 이름을 적는다. 안 적으면 한 달에 드는 돈과 모자라는 돈이 왜 다른지 알 수 없다.
    const each = Math.round(money.net),
      [big] = [...due].sort((a, b) => b[1] - a[1]),
      // 여럿이면 짧은 이름으로 늘어놓고 다 합친 돈을 적는다.
      names = due.map(([name]) => name.split(/과 |와 | 세뱃| 차례/)[0]).join(', '),
      extra = !big
        ? ''
        : months > 3
          ? `${big[0]} 같은 큰돈에 모두 ${bills}만 원`
          : due.length > 1
            ? `${names}에 모두 ${bills}만 원`
            : `${big[0]}에 모두 ${bills}만 원`
    // 통장 칸의 한 달 평균에 다시 3을 곱하면 반올림 때문에 합계가 어긋난다. 세 달 합계는 반올림하기 전의 돈으로 셈한다.
    if (months === 3 && big) {
      const usual = each ? `평소에는 한 달에 ${Math.abs(each)}만 원 ${each > 0 ? '남아요' : '모자라요'}.` : '평소에는 남는 돈이 없어요.',
        events = due.length > 1 ? names : big[0],
        paid = nowCost ? `지금 ${Math.abs(nowCost)}만 원을 ${nowCost > 0 ? '내고' : '받고'} ` : '',
        detail = `${usual} ${paid}${events}에 ${yearly}만 원을 쓰면 세 달 동안 ${-balance}만 원이 줄어요.`
      warns.push(detail)
      // 생활비에 여유가 있으면 확인 화면에서는 합계만 먼저 보여 준다.
      if (s.현금 + balance >= 200 && s.현금 + 4 * balance >= 0)
        budget = { detail, short: `${events}까지 합쳐 세 달에 ${-balance}만 원 줄어요.` }
    } else
      warns.push(
        !extra
          ? `달마다 ${-net}만 원씩 통장이 줄어요.`
          : each >= 1
            ? `달마다 ${each}만 원 남아도 ${due.length > 1 ? extra : extra.replace('모두 ', '')}을 쓰면 모자라요.`
            : (each < 0 ? `달마다 ${-each}만 원 모자라요.` : '달마다 남는 돈이 없어요.') +
              ` 여기에 ${extra.replace('에 모두', '')}까지 달마다 나눠 낸다고 치면 한 달에 ${-net}만 원씩 모자라는 셈이에요.`,
      )
  }
  // 다섯 계절 내내 바라는 대로만 해 주면 싫은 과목부터 손을 놓는다.
  if (slackOf(z) >= 3 && !job) warns.push('하고 싶다는 것만 한 지 오래예요. 싫은 과목이 뒤로 밀려요.')
  // 급한 일이 여럿이어도 마이너스에서 나올 길은 둘째 줄에 꼭 남긴다.
  if (red && warns.indexOf(red) > 1) warns[1] = red
  return {
    cost: money.tuition + money.play,
    net,
    lessons,
    comfort: ok,
    growth,
    total: round(sum(growth.slice(0, 5))),
    after: Object.fromEntries(Object.keys(now).map((k) => [k, Math.round(z[k])])),
    // 이야기에 따라 어긋날 수 있는 폭과 화면에 적을 말
    about: Object.fromEntries(Object.keys(now).map((k) => [k, aheadWords(k, now[k], z[k], weeks)])),
    change: Object.fromEntries(Object.keys(now).map((k) => [k, Math.round(z[k] - now[k])])),
    peak: Math.round(peak),
    info: Math.round(infoIn(s, z.role, months) - s.정보),
    load: limit(Math.round(((z.피로 - 25) / 55) * 100)),
    warns: warns.slice(0, 2),
    red,
    budget,
  }
}
// 해마다 그달이면 어김없이 나가는 돈. 이 게임의 설날은 1월 넷째 주, 추석은 9월 넷째 주다(2028년 설날이 1월 27일이다).
const yearlyBills = {
  1: ['설날 세뱃돈과 차례상', 45],
  2: ['난방비', 9],
  5: ['어버이날과 생일', 38],
  6: ['자동차세', 26],
  9: ['추석 차례상과 용돈', 45],
  11: ['김장과 겨울옷', 28],
  12: ['자동차 보험', 55],
}
// 그 돈을 열두 달로 나눈 몫
const yearlyShare = sum(Object.values(yearlyBills).map(([, n]) => n)) / 12
// 통장이 두둑하면 씀씀이도 커진다. 3천만 원이 넘는 돈의 2.5퍼센트가 다달이 생활비로 새고, 아끼는 철에는 덜 샌다. 대학 통장에 넣은 돈은 새지 않는다.
const looseSpending = (s) => Math.round(Math.max(0, s.현금 - 3000) * (s.dir === 'save' ? 0.01 : 0.025))
// 지금 시간표와 역할로 한 달을 보낼 때 드나드는 돈
function runningCosts(s) {
  const kind = (k) => splitSlot(k)[0],
    camp = atCamp(s),
    paid = camp ? [] : s.board.filter((k) => acts[kind(k)].paid || ['study', 'online'].includes(kind(k))),
    boarding = camp || (s.repeatMode === 3 && year(s) === 10)
  return {
    tuition: sum(paid.map((k) => slotCost(s, k))),
    play: camp ? 0 : sum(s.board.filter((k) => !paid.includes(k)).map((k) => slotCost(s, k))),
    rides: boarding
      ? 0
      : outNights(s) * (towns[s.area][3] > 30 ? 2.2 : 1.4),
    side: s.role === 'work' ? 45 : 0,
    manners: (s.role === 'us' ? 8 : 0) - (s.dir === 'save' ? 15 : 0),
  }
}
// 지금 집에만 붙는 방 크기, 갱신 인상분, 보증금 할인까지 포함한 월세와 관리비.
const housingCost = (s) =>
  Math.round(towns[s.area][2] * (s.flags.small ? 0.62 : 1)) + (s.flags.bump >= s.turn ? s.flags.bumpBy || 5 : 0) - (s.flags.rentCut || 0)
// 한 달 살림. plain 이면 달마다 다른 돈을 빼고 보통 달을 셈한다.
// 달 중간에 시간표를 바꿨으면 지나간 주는 그때 시간표로, 남은 주는 지금 시간표로 낸다.
function monthMoney(s, plain = false) {
  const now = runningCosts(s),
    past = plain ? null : s.meter,
    share = (k) => Math.round(past ? (past[k] + now[k] * (4 - past.weeks)) / 4 : now[k])
  const st = stage(s),
    y = year(s),
    // 새 회사 첫 월급날(words.js 의 jobHunting)까지는 반만 들어온다.
    jobless = on(s, 'jobless')
  const salary = [s.salary[0], Math.round(s.salary[1] * (jobless ? 0.5 : 1))]
  const side = share('side'),
    partnerSide = s.partner.mode === 'work' && !jobless ? 22 : 0,
    weekend = on(s, 'moonlight') ? 64 : 0
  const living =
    s.living +
    [
      [14, 18, 20, 18],
      [22, 44, 58, 50],
      [2, 8, 10, 12],
    ][s.family.diff][st] +
    (on(s, 'phone') ? 3 : 0) +
    (typeof homeThings === 'undefined' ? 0 : homeThings.petCost(s)) +
    (on(s, 'separate') ? 42 : 0) +
    share('manners') -
    (on(s, 'tight') ? 22 : 0)
  // small: 같은 동네에서 방 하나를 줄여 옮긴 집
  const housing = housingCost(s)
  const tuition = share('tuition'),
    play = share('play'),
    rides = share('rides')
  // 재수 학원비는 3월부터 수능 보는 11월까지 아홉 달 낸다.
  const repeat = y === 10 && s.turn <= 128 ? s.repeatFee : 0
  // 자사고, 외고, 예고의 등록금과 과학고 기숙사비는 고등학교 세 해 동안 다달이 나간다(highs.js 의 fee). 일반고로 전학하면 끊긴다.
  const { fee: highFee, dorm } = highOf(s)
  const repay = Math.min(20, s.debt),
    interest = Math.ceil(s.debt * 0.004) + (s.현금 < 0 ? Math.ceil(-s.현금 * 0.008) : 0)
  const bill = plain ? null : yearlyBills[month(s)]
  // 이번 계절에만 고른 카드가 다달이 떼어 가는 돈
  const only = typeof onceNow === 'function' ? onceNow(s) : null,
    apart = only?.monthly || 0,
    // 대학 통장으로 가는 돈. 살림 통장이 마이너스면 못 넘어간다.
    fund = fundSaving(s),
    loose = looseSpending(s),
    // 둘째를 키우는 집은 나가 사는 첫째한테 용돈과 방값을 보낸다(heir.js).
    upkeep = heir.upkeep(s)
  // 짝의 회사가 어려운 철에는 수당이 끊긴다.
  const lost = jobless ? 0 : spellOf(s)?.pay?.[s.family.diff] || 0,
    income = salary[0] + salary[1] - lost + side + partnerSide + weekend
  const spent =
    living + loose + upkeep + housing + tuition + play + rides + highFee + repeat + repay + interest + apart + fund + (bill?.[1] || 0)
  return {
    income,
    salary,
    side,
    partnerSide,
    weekend,
    living,
    housing,
    tuition,
    play,
    rides,
    repeat,
    repay,
    interest,
    fund,
    spent,
    net: income - spent,
    rows: [
      ['월급', salary[0] + salary[1]],
      ['끊긴 수당', -lost],
      ['내 야근과 주말 일', side],
      ['{짝} 야근', partnerSide],
      ['둘 다 나가는 주말 일', weekend],
      ['생활비', -living],
      ['통장 믿고 더 쓴 돈', -loose],
      ['{첫째} 용돈과 방값', -upkeep],
      ['월세와 관리비', -housing],
      ['수업과 스터디', -tuition],
      ['취미와 가족 저녁', -play],
      ['차비', -rides],
      [only?.bill || '', -apart],
      [dorm ? '기숙사비와 밥값' : '고등학교 등록금', -highFee],
      ['재수 비용', -repeat],
      [bill?.[0] || '', -(bill?.[1] || 0)],
      ['대출 갚기', -repay],
      ['이자', -interest],
      ['대학 통장에 넣기', -fund],
    ].filter(([, v]) => v),
  }
}
const partnerModes = {
  off: {
    label: '쉬는 중',
    lines: ['“이번 달은 나도 좀 쉴게. 진짜 아무것도 안 할 거야.”', '“나 목요일엔 운동 가. 찾지 마.”'],
  },
  work: {
    label: '야근',
    lines: ['“이번 달 내내 늦어. 저녁은 먼저 먹어.”', '“프로젝트 끝날 때까지만 버티자. 응?”'],
  },
  study: {
    label: '입시 정보 찾기',
    lines: ['“설명회 영상 두 시간짜리 봤어. 두 배속으로.”', '“카페 글 좀 읽었는데 더 불안해졌어.”'],
  },
  care: {
    label: '저녁 챙기기',
    lines: ['“오늘은 내가 밥할게. 카레 괜찮지?”', '“내가 데리러 갈게. 당신은 좀 앉아 있어.”'],
  },
  talk: {
    label: '아이와 이야기',
    lines: ['“둘이 편의점 다녀올게. 비밀 얘기야.”', '“{아이}이/가 나한테만 말해 준 게 있어. 못 알려 줘.”'],
  },
}
function partnerMonth(s) {
  let mode = pickOne(s, 'partner', ['care', 'care', 'study', 'talk', 'work'])
  if (s.배우자 < 34) mode = 'off'
  else if (on(s, 'separate')) mode = 'talk'
  else if (on(s, 'jobless')) mode = roll(s, 'partner/home') < 0.7 ? 'care' : 'talk'
  // 사이가 나쁘면 야근을 핑계로 늦게 들어오는 달이 많다.
  else if (s.부부 < 40) mode = roll(s, 'partner/late') < 0.55 ? 'work' : 'talk'
  else if (s.현금 < 150) mode = roll(s, 'partner/money') < 0.6 ? 'work' : 'care'
  else if (s.피로 > 66) mode = 'care'
  const { label, lines } = partnerModes[mode]
  return { mode, label, line: pickOne(s, 'partner/line', lines) }
}
const bodyKeys = [
  '피로',
  '스트레스',
  '열정',
  '신뢰',
  '다른신뢰',
  '부부',
  '체력',
  '배우자',
  '예민',
  '친구',
  '집중',
  '자율',
  '성실',
  '정보',
  '현금',
]
const snapshot = (s) => Object.fromEntries([...bodyKeys, ...skills].map((k) => [k, s[k]]))
function movedSince(s, before) {
  return Object.keys(before)
    .map((k) => [k, round(s[k] - before[k])])
    .filter(([, d]) => d)
}
function countStreaks(s) {
  const mark = (key, yes) => (s.streak[key] = yes ? (s.streak[key] || 0) + 1 : 0)
  mark('tired', s.피로 >= 70)
  mark('stress', s.스트레스 >= 70)
  mark('cold', s.신뢰 <= 35)
  mark('low', s.열정 <= 25)
  mark('numb', s.스트레스 >= 78 || s.열정 <= 22)
  mark('worn', s.체력 <= 25)
  mark('wornPartner', s.배우자 <= 25)
  mark('rift', s.부부 <= 30)
  mark('red', s.현금 < 0)
  // 나와 아이가 오래 가까운 집에는 아이가 먼저 나서는 날이 온다(story/beside.js).
  mark('close', s.신뢰 >= trustLevels.help)
  mark('good', s.피로 <= 45 && s.신뢰 >= 65 && s.열정 >= 60)
}
// 지금 집안이 어떤지. 흐르는 줄(feed-home.js 의 mood)이 이 이름을 보고 고른다. 걱정스러운 것이 앞에 온다.
function moodsOf(s) {
  const gap = [0, 1, 2].map((i) => s[skills[i]] - normOf(s)),
    schooling = year(s) < 10 && !finished(s)
  const bad = [
    ['부부--', s.부부 < 36],
    ['사이--', s.신뢰 < 40],
    ['피곤--', s.피로 >= 68],
    ['스트레스--', s.스트레스 >= 64],
    ['체력--', s.체력 < 34],
    ['부부-', s.부부 >= 36 && s.부부 < 50],
    ['사이-', s.신뢰 >= 40 && s.신뢰 < 56],
    ['피곤-', s.피로 >= 54 && s.피로 < 68],
    ['스트레스-', s.스트레스 >= 50 && s.스트레스 < 64],
    ['체력-', s.체력 >= 34 && s.체력 < 45],
    ['짜증-', s.예민 >= 35],
    ['짝체력-', s.배우자 < 48],
    ['의욕-', s.열정 < 48],
    ['통장-', s.현금 >= 0 && s.현금 < 200],
    ['처짐', schooling && Math.min(...gap) < -4],
    ['정보-', schooling && stage(s) > 0 && s.정보 < 26],
  ]
  const good = [
    ['부부+', s.부부 >= 68],
    ['사이+', s.신뢰 >= 80],
    ['의욕+', s.열정 >= 78],
    ['정보+', schooling && s.정보 >= 55],
    ['앞섬', schooling && Math.max(...gap) > 8],
  ]
  const on = (list) => list.filter(([, yes]) => yes).map(([name]) => name)
  return { bad: on(bad), good: on(good) }
}
// 냉장고, 양말, 100점처럼 되풀이하면 금방 티가 나는 소재와, 다시 나와도 되기까지의 주.
const stuffs = [
  [/냉장고/, 10],
  [/엘리베이터/, 12],
  [/이불|베개/, 10],
  [/코를 골|코골이|잠꼬대|이를 가/, 24],
  [/졸았|졸고|꾸벅|하품/, 9],
  [/양말/, 14],
  [/지우개/, 14],
  [/볼펜|샤프/, 8],
  [/숟가락|젓가락/, 9],
  [/빨래|세탁기/, 9],
  [/편의점/, 8],
  [/라면/, 10],
  [/치킨/, 10],
  [/떡볶이|순대/, 10],
  [/붕어빵|군고구마/, 16],
  [/귤|수박|딸기/, 9],
  [/우산/, 9],
  [/강아지|고양이/, 8],
  [/영수증/, 14],
  [/도장|스티커/, 10],
  [/리모컨/, 14],
  [/거울/, 10],
  [/체중계|저울|몸무게/, 16],
  [/알람/, 9],
  [/단톡방/, 6],
  [/설명회/, 9],
  [/하트/, 9],
  [/100점|만점|다 맞|하나 틀|전부 맞/, 16],
  [/칭찬/, 10],
  [/비밀번호/, 16],
  [/계산기/, 14],
  [/사전/, 12],
  [/작년/, 9],
  [/노래/, 7],
  [/꿈/, 10],
  [/신발|운동화/, 7],
  [/시계/, 7],
  [/텔레비전|드라마/, 8],
  [/택배/, 9],
  [/쓰레기|분리수거/, 9],
  [/계란말이|계란/, 9],
  [/김치/, 8],
  [/커피/, 8],
  [/약봉지|밴드|파스/, 9],
  [/문제집을 (덮|거꾸로)/, 20],
  [/쪽지|포스트잇/, 8],
  [/이마/, 9],
  [/발가락|발뒤꿈치|까치발/, 14],
  [/방문/, 6],
  [/사진/, 5],
  [/버스/, 5],
]
const stuffIn = (text) => stuffs.map(([words], i) => (words.test(text) ? i : -1)).filter((i) => i >= 0)
const weekNo = (s) => s.turn * 4 + s.week
// 주간 글은 날짜를 넘긴 뒤 읽는다. 같은 주에 식구가 대신 처리한 일도 읽던 자리를 저장하지만, 날짜는 그대로다.
function weeksShown(s, from, counted = false) {
  // 옛 저장에서 작은 일은 결과 줄에 도입(what)이 있다. 도입을 첫 장에서 읽었으면 빈 문자열이다.
  const pending = s.unsaid
  const same = pending && (pending.sameWeek ?? pending.lines?.some((l) => typeof l.what === 'string'))
  return Math.max(1, weekNo(s) - from + (counted || (pending && !same) ? 0 : 1))
}
// 이야기에 나온 물건도 적어 둔다. 냉장고 이야기를 한 다음 주에 냉장고 줄이 나오면 김이 빠진다.
function noteStuff(s, list) {
  for (const i of list) (s.stuff ||= {})[i] = weekNo(s)
}
// 줄의 결: 1 자는 얘기, 2 한마디로 맺는 줄, 3 숫자로 맺는 줄. 같은 결이 잇달아 나오면 금방 물린다.
const grainOf = (text) =>
  /잠들|잤다|잔다|자고 있|코를? 고|졸았|졸고|낮잠/.test(text)
    ? 1
    : /”[^“”]{0,9}$/.test(text)
      ? 2
      : /(두|세|네|다섯|여섯|일곱|여덟|아홉|열|\d+) ?(번|개|장|시간|분|쪽|마디|판|초|명|바퀴|그릇|통|줄|권|봉지|접시|자루|마리|점|원|킬로|센티)/.test(
            text
              .replace(/([.?!]”?) /g, '$1\n')
              .split('\n')
              .slice(-2)
              .join(' '),
          )
        ? 3
        : 0
// 줄의 버릇. 다른 일을 적은 줄도 문장 수와 첫마디와 맺는 말이 같으면 같은 줄로 읽힌다. 맺는 말은 마지막 문장만 본다.
const tailKinds = [
  // 먹을 것을 내준다
  /(국|찌개|밥|죽|과일|사과|귤|참외|수박|포도|딸기|복숭아|라면|간식|우유|보리차|물|주스|코코아|유자차|꿀물|계란|김밥|고기|치킨|피자|떡볶이|빵|토스트|만두|떡|아이스크림|반찬|김치|고구마|옥수수|붕어빵|국수|전을|미역국|돈가스)[^.]*(차려|차렸|끓여|끓였|깎아|깎았|데워|데웠|떠다|떠 줬|덜어|덜었|퍼 줬|구워|구웠|부쳐|부쳤|시켜|시켰|사다|사 왔|사 줬|타 줬|갖다|가져다|놓고|놔뒀|놨다|올려|올렸|챙겨|챙겼|싸 줬|해 줬|쥐여|먹였|내줬|내놨|내밀|꺼내)/,
  // 말을 삼키거나 못 본 척한다
  /(본|들은|모르는|아는|모른) 척|말았다|참았|(안|못) (물어|묻|말했|말해|꺼냈|깨웠|들어갔)|말은? ?(안|못) (했|꺼)|아무 ?말도? ?(안|못|없)|물어보지(는|도)? (않|못)|그냥 (뒀|두|둔|나왔|돌아|넘|있|끊|놔|내버|고개)|문만 (닫|열)|놔뒀|내버려|가만히|얼버무|두기로/,
  // 미안하고 민망하다
  /미안|속상|민망|부끄|창피|뜨끔|찔[리렸려]|안쓰|서운|섭섭|짠하|후회|마음(이|에) (걸|아프|안 좋|무|쓰)|얼굴이 (화끈|뜨|빨)/,
  // 다행이고 좋았다
  /다행|반가|안심|한시름|뿌듯|기특|기분(이|은|도)? (좋|나)|좋았다|좋다[.]|고마[웠워운]|마음이? ?(놓|편|풀)|든든|신기/,
  // 모르겠고 걱정이다
  /모르겠[다는]|걱정(이다|이|된다|됐다|스럽)|궁금하|불안하|겁[이도] ?[나난]|신경[이도]? 쓰/,
  // 오랜만이고 처음이다
  /오랜만|얼마 ?만|처음(이|으로|[ .])|몇 [달년주] 만|간만에/,
  // …단다, …고 한다
  /(단다|란다|냔다|[다라자냐]고 [한했]다)[.]?$/,
  // …것 같다, …모양이다
  /(것 같다|모양이다|[나가] 보다|눈치다|싶다|싶었다|얼굴이다|표정이다)[.]?$/,
]
// 따옴표 안에서는 자르지 않는다. “…” 했다 처럼 말 뒤에 이어지는 것도 한 문장이다.
const sentencesOf = (text) =>
  text
    .replace(/“[^”]*”/g, (q) => q.replace(/[.?!…](?!”)/g, ','))
    .replace(/([.?!…]) +/g, '$1\n')
    .replace(/([.?!…]”) +(?!하|했|한|라|고 |그랬|그러|묻|물었|소리)/g, '$1\n')
    .split('\n')
function lineHabit(text, name = '') {
  const list = sentencesOf(text),
    head = name && text.startsWith(name) ? text.slice(name.length) : text
  return {
    two: list.length === 2,
    kid: name ? head !== text && /^이?[이가은는]([ ,]|$)/.test(head) : /^[{]아이[}](이[/]가|은[/]는)/.test(text),
    tail: tailKinds.findIndex((r) => r.test(list.at(-1))) + 1,
  }
}
// 최근에 흐른 줄의 버릇: two 두 문장짜리가 몇 줄째, kid 아이 이름으로 시작한 줄이 몇 줄째, tails 최근 다섯 줄의 맺는 말
function noteHabit(s, { two, kid, tail }) {
  const was = s.habit || {}
  s.habit = { two: two ? (was.two || 0) + 1 : 0, kid: kid ? (was.kid || 0) + 1 : 0, tails: [...(was.tails || []), tail].slice(-5) }
}
const habitCost = ({ two = 0, kid = 0, tails = [] } = {}, h) =>
  (h.two && two > 2 ? 0.8 : 0) + (h.kid ? [0, 0.4][kid] ?? 1.2 : 0) + (!h.tail ? 0 : tails.at(-1) === h.tail ? 1.5 : tails.includes(h.tail) ? 1 : 0)
// feedLine 이 고른 줄은 고를 때 벌써 적었다. 나머지(내리막, 큰일, 뒷이야기, 배치표, 대학 통장 …)는 weekLines 가 적는다.
const habitTold = new WeakSet()
const staleStuff = (s, list) => list.some((i) => weekNo(s) - (s.stuff?.[i] ?? -99) < stuffs[i][1])
// 줄이 천 개가 넘어 매주 다 훑으면 느리다. 하는 일별로 한 번만 나눠 둔다.
let feedShelves = null
function feedOf(act) {
  if (!feedShelves) {
    feedShelves = {}
    // 글에 든 말만 보고 그날 거짓말이 될 줄에 표시를 해 둔다. 조건에 그 사정을 직접 적은 줄은 알고 쓴 줄이다.
    const says = (r, words, flag) => words.test(r.t) && !String(r.if || '').includes(flag)
    const mate = /\{(짝|다른부모)\}/,
      gloom = /quiet|uneasy|sulky|upset|tired|nag|awkward/
    feedLines.forEach((r, i) =>
      (feedShelves[r.act] ||= []).push([
        r,
        i,
        {
          // 짝이 나가 있는 동안
          apart: says(r, /\{(짝|다른부모)\}|셋이|셋 다|세 식구/, 'separate'),
          // 각방을 쓰는 동안
          bed: mate.test(r.t) && says(r, /안방|불을 끄고 누|과\/와 누워/, 'rooms'),
          // 짝이 회사를 그만둔 동안
          home: mate.test(r.t) && says(r, /회사|출근|퇴근|야근|회식|출장|도시락통|도시락을 싸면서/, 'jobless'),
          // 그림이나 악기를 배우는 저녁
          paper: r.sub == null && /문제|풀이|채점|시험지|오답|공식|정답|단원|교재/.test(r.t),
          // 마당 있는 시골집에는 없는 것
          flat: /엘리베이터|베란다|윗집|아랫집|위층|아래층|층간|경비|관리비|관리실|주차장|현관 비밀번호/.test(
            r.t,
          ),
          // 지하철이 있는 동네의 일
          rail: /지하철/.test(r.t),
          // 그 과목을 잘해야 말이 되는 자랑
          brag: /100점|만점|다 맞|전부 맞|1등급|1등/.test(r.t),
          // 부부가 다정하거나 셋이 즐거운 줄, 아이가 나한테 살가운 줄. 사이가 멀어진 동안에는 안 나온다.
          pair:
            (['couple', 'family'].includes(r.who) || /둘이|셋이|셋 다/.test(r.t)) &&
            says(r, /\{(짝|다른부모)\}|셋이|셋 다|세 식구/, '부부') &&
            !gloom.test(r.face || ''),
          close: ['me', 'family'].includes(r.who) && /home|cheer|giggle|proud|shy/.test(r.face || '') && !String(r.if || '').includes('신뢰'),
          // 표정이 조용해도 “내일은 깨워 줘”처럼 부모에게 먼저 편하게 말을 거는 줄이 있다.
          talks: ['me', 'family', 'child'].includes(r.who) && says(r, /“|먼저 (말을 걸|전화|물었)/, 'cruxMute'),
          // {친구}과/와 싸웠다는 줄. 큰일로 이미 크게 싸운 집에는 한동안 안 나온다.
          spat: r.t.includes('{친구}') && /싸웠|싸우고|다투|다퉜|삐[졌쳤]|절교|가 버렸다|가 버려서/.test(r.t),
          // 한 반이어야 말이 되는 줄과 반이 갈려야 말이 되는 줄. 2월에 뒤집은 이름표(klass.js)와 어긋나면 안 나온다.
          room: r.t.includes('{친구}') && (r.place === 'classroom' || /수업 시간|급식 당번|급식에|교실/.test(r.t)),
          split: r.t.includes('{친구}') && /반이 갈렸|반이 끝에서/.test(r.t),
          // 회사에 뽑힌 고3의 집에는 안 나오는 줄
          college: collegeTalk.test(r.t),
          // 배우는 집에만 나오는 줄은 다 학원에 오가는 얘기다. 과외만 하는 집에는 안 나오고, 토요일과 주말 얘기는 그날 학원에 가야 나온다.
          hall: !/lessonsOf\(s\) > /.test(String(r.if || '')) ? -1 : /토요일|주말/.test(r.t) ? 5 : 0,
          // 아이가 카톡을 보내거나 휴대폰을 보는 줄. 스마트폰이 없는 초등학생과 중학생 집에는 안 나온다.
          kakao: says(r, /\{아이\}[^.]*(카톡|단톡방|이모티콘|스마트폰|휴대폰|유튜브 채널)/, 'phone') && !['meOnly', 'moms', 'partnerOnly'].includes(r.who),
          stuff: stuffIn(r.t),
          amiss: ['away', 'result', 'dormback'].includes(r.act) ? [] : amissOf(String(r.t)),
          grain: grainOf(r.t),
          thin: thinLine(String(r.t)),
          habit: lineHabit(r.t),
          mark: feedMark(r),
        },
      ]),
    )
  }
  return feedShelves[act] || []
}
// 대학에 가는 집에서만 하는 얘기
const collegeTalk = /수능|모의고사|원서|대학(?! 통장)|입시|수시|정시/
// 무거운 일이 있던 주에는 신난 줄이 끼어들지 않는다.
const sunny = (r) =>
  ['cheer', 'giggle', 'proud'].includes(r.face) || r.run === 'cheer' || ['♪', '반짝', '♥'].includes(r.emote) || merry.test(String(r.t))
// 얼굴이 웃고 있지 않아도 신나는 날의 얘기다.
const merry = /장기 ?자랑|학예회|발표회|축제|체육 대회|운동회|소풍|노래방|놀이공원/
// 남해에는 강변이 없고, 남해와 홍천에는 지하철도 아파트 엘리베이터도 없다. 짝이 나가 있는 동안에는 그림에도 짝이 서지 않는다.
const seaside = { river: 'beach', riverBike: 'regions:9' }
// 이웃은 정류장에서 만나고, 엘리베이터에서 벌어지는 나머지 일은 현관에서 본다.
const yardPlace = (s, key, who = '') =>
  key === 'subway' || key === 'moments11:9'
    ? railless(s) ? 'busStop' : key
    : key === 'elevator' && countryside(s)
      ? /moms|friend|neighbor|rival/.test(who) ? 'busStop' : 'door'
      : key
const placeHere = (s, key, who) => (s.area === 5 && seaside[key]) || yardPlace(s, key, who)
const alone = { family: 'me', couple: 'meOnly', partner: 'child' }
// 본 줄을 차례 번호로만 적어 두면 새 판에서 줄 하나만 끼워 넣어도 번호가 밀려 본 줄이 또 나온다. 그래서 글로 만든 짧은 이름도 같이 적는다.
// 누가 뭘 했다로 끝나고 웃음도 걱정도 새로 아는 것도 없는 줄. 초등과 중학교에서는 뒤로 미룬다.
const thinLine = (t) => t.length < 46 || (sentencesOf(t).length < 2 && !/[“‘]/.test(t) && !/는데|더니|길래|바람에|면서|지만|줄 알|걱정|서운|다행|모르겠|단다|대요/.test(t))
const feedMark = (r) => {
  const text = r.act + String(r.t)
  let n = 5381
  for (let i = 0; i < text.length; i++) n = (Math.imul(n, 33) ^ text.charCodeAt(i)) >>> 0
  return n.toString(36)
}
// 앞의 아이 때 본 줄. 이야기와 같은 자리(flags.met)에 'line:이름' 으로 적힌다. 줄마다 목록을 훑으면 느려서 한 번만 옮겨 담는다.
const metLines = new WeakMap()
const lineMet = (s, mark) => {
  const met = s.flags?.met
  if (!met?.length) return false
  if (!metLines.has(met)) metLines.set(met, new Set(met.filter((id) => id.startsWith('line:'))))
  return metLines.get(met).has('line:' + mark)
}
// 줄을 따로 뽑는 곳(그 뒤의 줄, 내리막, 단서, 힘, 문자, 냉장고 부탁, 정해진 날의 줄)도 앞의 판에서 본 줄은 뒤로 미룬다.
//   lineOld(s, act, r)      앞의 판에서 본 줄인가
//   lineRead(act, r)        읽었다고 적는다
//   unmetRows(s, act, rows) 아직 못 본 줄만. 다 봤으면 받은 그대로
//   lineForm(s, act, r, ok) 같은 때 같은 뜻으로 쓴 꼴(r.forms) 가운데 하나. 고른 꼴은 s.flags.forms 에 적어서 껐다 켜도 같다
const lineOld = (s, act, r) => !!s.flags?.met?.length && lineMet(s, feedMark({ act, t: r.t ?? r }))
function lineRead(act, r) {
  if (typeof meetStory === 'function') meetStory('line:' + feedMark({ act, t: r.t ?? r }))
}
function unmetRows(s, act, rows, rowOf = (r) => r) {
  const left = rows.filter((r) => !lineOld(s, act, rowOf(r)))
  return left.length ? left : rows
}
// 꼴에는 바뀌는 칸만 적는다. 처음 꼴이 0이다. ok 는 지금 이 집에 맞는 꼴인지 본다.
const formsOf = (r) => [r, ...(r.forms || []).map((f) => ({ ...r, if: null, ...f }))]
function lineForm(s, act, r, ok = () => true) {
  if (!r?.forms) return r
  const all = formsOf(r).map((f, n) => ({ f, n })),
    kept = s.flags.forms?.[act],
    can = all.filter(({ f }) => (!f.if || f.if(s)) && ok(f))
  if (!can.length) return null
  // 전에 직접 해 본 일이 이어지면 그 집에 맞는 꼴부터 쓴다. 시기와 형편 검사는 다른 꼴과 같다.
  const got = can.find(({ n }) => n === kept) || can.find(({ f }) => f.prefer) || pickOne(s, 'form/' + act, unmetRows(s, act, can, (x) => x.f), 0)
  ;(s.flags.forms ||= {})[act] = got.n
  lineRead(act, got.f)
  return got.f
}
// 흐르는 화면의 한 줄. 이미 본 줄은 되도록 다시 쓰지 않는다.
function feedLine(s, act, extra = {}) {
  if (typeof feedLines === 'undefined') return null
  const st = stage(s),
    m = month(s),
    apart = on(s, 'separate'),
    home = on(s, 'jobless'),
    strong = extra.sub == null || s[skills[extra.sub]] - normOf(s) > 2,
    cold = s.부부 < 40 && !!s.slides?.couple,
    far = s.신뢰 < 36 && !!s.slides?.bond,
    sore = palSoreNow(s),
    mutes = affairMutes(s),
    pal = typeof klass === 'undefined' ? null : klass.buddyIn(s),
    // 예전 저장에는 번호만 있다. 처음 한 번만 옮겨 적는다.
    said = (s.feedSaid ??= Object.fromEntries(Object.entries(s.feed).flatMap(([i, turn]) => (feedLines[i] ? [[feedMark(feedLines[i]), turn]] : []))))
  let best = null
  for (const [r, i, odd] of feedOf(act)) {
    if (r.lucky !== extra.lucky) continue
    if ((r.st && !r.st.includes(st)) || (r.months && !r.months.includes(m))) continue
    if ((r.town != null && r.town !== s.area) || (r.mood && r.mood !== extra.mood)) continue
    if (
      (r.spell && (r.spell !== extra.spell || (r.phase ?? extra.phase) !== extra.phase)) ||
      (r.lv != null && r.lv !== extra.lv)
    )
      continue
    if ((apart && odd.apart) || (odd.bed && on(s, 'rooms')) || (home && odd.home) || (extra.sub === 5 && odd.paper)) continue
    if ((countryside(s) && odd.flat) || (railless(s) && odd.rail) || (odd.brag && !strong)) continue
    // 진로 칸 싸움에 져서 아이가 존댓말만 하는 세 달(senior.js 의 cruxMute)에도 살가운 줄은 안 나온다.
    if ((cold && odd.pair) || ((far || s.cruxMute) && odd.close) || (s.cruxMute && odd.talks) || (sore && odd.spat)) continue
    if (pal && (pal.same ? odd.split : odd.room)) continue
    // 새 반에서 혼자가 되는 일(newkid)을 앞둔 3월에도 단짝은 다른 반이다.
    if (odd.room && s.affairPlan?.some((p) => p.id === 'newkid' && Math.abs(p.turn - s.turn) < 3)) continue
    if (odd.kakao && st < 2 && !on(s, 'phone')) continue
    // 휴직한 동안(affairs-c.js 의 w-sick-bad)에는 내가 회사에 앉아 있는 줄이 안 나온다. {짝}의 회사는 그대로 나온다.
    if (r.place === 'office' && r.who !== 'partnerOnly' && on(s, 'onLeave')) continue
    if (odd.college && act !== 'high' && on(s, 'hired')) continue
    if (odd.hall >= 0 && !(s.board || []).slice(odd.hall).some((k) => /^(academy|live):/.test(k))) continue
    // 회사에 다니는 아이도 1월이면 학교에 안 간다. 수능을 안 봐서 달력으로만 안다.
    if (s.turn >= 118 && year(s) === 9 && on(s, 'hired') && /교복|등교|교문|담임|급식|매점|야자|수업|교실|방학|개학|학부모 모임/.test(String(r.t))) continue
    if (mutes.length && mutes.some((m) => m.test(String(r.t)))) continue
    if ((odd.amiss.length && amiss(s, String(r.t), odd.amiss)) || classMisses(s, r)) continue
    if ((s.hush > 0 || affairLow(s)) && sunny(r)) continue
    if (!extra.again && staleStuff(s, odd.stuff)) continue
    if (extra.out != null && r.out != null && r.out !== extra.out) continue
    if (r.sub != null && r.sub !== extra.sub) continue
    if (r.when != null && ![r.when].flat().includes(extra.when)) continue
    if (r.hob != null && r.hob !== extra.hob) continue
    if (extra.only && !extra.only(r)) continue
    // 점수와 모순되는 줄만 뺀다. 조건이 붙었다고 시험을 망친 얘기를 더 자주 뽑지는 않는다.
    if (r.exam && !r.exam(thisExam(s))) continue
    if (r.if && !r.if(s, extra)) continue
    const last = said[odd.mark]
    // 한 판에 같은 줄은 한 번만
    if (last != null) continue
    const score =
      // 아이 성향에 맞는 줄은 조금 더 자주 뽑힌다(nature.js).
      roll(s, 'feed/' + s.week + '/' + act + i) ** (1 / leanOf(s, r.lean, leanLine)) +
      (last == null ? 2 : 0) -
      // 앞의 아이 때 본 줄은 처음 보는 줄이 없을 때만 나온다. 싱거운 줄보다도 뒤다.
      (lineMet(s, odd.mark) ? 4 : 0) +
      (r.sub != null ? 0.25 : 0) +
      (!r.lucky && (r.if || r.months) ? 0.35 : 0) +
      // 앞 회차에서 이어진 집에만 나오는 줄(feed-n.js)
      (r.own || 0) +
      (r.st ? 0.15 : 0) -
      (odd.grain && odd.grain === s.grain ? 0.9 : 0) -
      (odd.thin && st < 2 ? 1.6 : 0) -
      habitCost(s.habit, odd.habit) -
      // 같은 그림이 두 주 이어지면 멈춘 화면처럼 보인다.
      (r.place && s.lastPlaces?.includes(r.place) ? 0.6 : 0)
    if (!best || score > best.score) best = { r, i, score, odd }
  }
  if (!best || (extra.fresh && lineMet(s, best.odd.mark))) return null
  const { r, i } = best
  s.feed[i] = s.turn
  said[best.odd.mark] = s.turn
  if (typeof meetStory === 'function') meetStory('line:' + best.odd.mark)
  noteStuff(s, best.odd.stuff)
  s.grain = best.odd.grain
  noteHabit(s, best.odd.habit)
  s.lastPlaces = [...(s.lastPlaces || []), r.place || ''].slice(-3)
  const moved = r.fx ? applyEffects(s, r.fx) : []
  const line = {
    act,
    text: tell(s, typeof klass === 'undefined' ? r.t : klass.again(s, r.t), extra.sub != null ? { 과목: subjectName(extra.sub) } : null),
    out: extra.out ?? null,
    day: extra.day ?? null,
    key: extra.key || '',
    place: placeHere(s, r.place, r.who) || '',
    who: (apart && alone[r.who]) || r.who || 'child',
    face: r.face || '',
    run: r.run || 'walk',
    emote: r.emote || '',
    light: r.light || '',
    // 우리 집이나 우리 동네가 아닌 곳에서 있던 줄의 이름표
    ...(r.tag && { tag: r.tag }),
    moved,
  }
  habitTold.add(line)
  if (typeof klass !== 'undefined') klass.spoke(s, line.text)
  return line
}
// 고2 1월에 기숙 캠프를 보냈으면 그달은 집에 아이가 없다. 뒷이야기가 줄에 서 있는 것만 봐도 안다.
const atCamp = (s) => s.seen['d-winter-camp'] === s.turn || s.queue.some((q) => q.id === 'd-winter-camp')
// 어학연수를 간 두 주와, 기숙사에 사는 아이의 첫째 주와 셋째 주도 그렇다.
const awayNow = (s) => atCamp(s) || (s.holiday?.kind === 3 && s.holiday.turn === s.turn && s.week < 2) || dormWeek(s)
// 2월은 종업식이 지나면 학교에 안 간다. 이때는 등교하는 줄이 나오지 않는다.
const schoolOut = (s) => month(s) === 2 && s.week > 1
// 학교에 못 가는 아침(affairs-d.js)이 한창이라 학교에 거의 못 가는 때. 학교를 그만두겠다며 안 나가는 고등학생(senior.js)도, 학교 대신 배움터에 다니는 아이(affairs.js)도 그렇다.
const absentNow = (s) => (s.affair?.id === 'skip' && s.affair.heat >= 46) || crux.away(s) || awaySchool(s) || (s.seen?.['w-skip-bad'] === s.turn && !isVacation(s))
// 방학이 아니어도 이미 졸업했거나 현장 실습을 하는 날에는 교실에서 벌어지는 일을 미룬다.
const schoolToday = (s) => year(s) < 10 && s.seen?.['e-graduation'] == null && s.seen?.['a-graduation'] !== s.turn && classWeek(s) && !absentNow(s) && !onField(s)
// 아이가 학교에 다니는 날이어야 말이 되는 이야기와 줄에는 atSchool: true 를 단다. 방학과 학교에 못 가는 동안에는 미룬다.
// 학교에 못 가는 아이의 이야기에는 'week' 로 적는다. 방학만 피한다.
// 달지 않은 글에 학교 말이 있으면 tests/calendar.mjs 가 찾아낸다.
// 거꾸로 방학에만 맞는 글에는 atSchool: false 를 단다.
const classMisses = (s, r) => r?.atSchool != null && !(r.atSchool === false ? isVacation(s) : r.atSchool === 'week' ? classWeek(s) : schoolToday(s))
// 달력과 어긋나는 글을 거른다. [글에 이런 말이 있으면, 이런 때에는 안 나온다]
const amissBook = [
  [/급식|수련회|체험학습|수학여행|조퇴하고|모둠 발표|학교에서 (와서|애들이|.+문제가 나왔)|학교에 가(서 물어|면서)|칠판 앞|체육 시간[만을에]|[1-7]교시|쉬는 시간|체육복|흰 양말|학교에서 온|학교에 늦|하굣길|등굣길|수업 시간|알림장|(국어|수학|영어|과학|사회|역사|음악|미술|중국어) 시간에|모의재판|점심시간마다|수행평가|짝이 바뀌|교실 뒤에|교실을 옮겨|교실이 춥다고|반 애들이 다|복도에서 뛰/, (s, t) => !schoolToday(s) && !/방학|윈터스쿨|개학|초등학교 때|중학교 때|고등학교 때|사회 학원|재수 학원/.test(t)],
  // 방학과 봄방학 아침에는 학교에 가느라 뛰지 않는다. 재수하는 해는 학원에 가는 아침이라 그대로 둔다.
  [/둘 다 지각할 뻔|벌써 지각할 시간|버스를 놓쳤다고|버스가 기다려 줬단다|전날 밤에 가방을 다|지금 나가면 딱 맞는|알람을 6시 10분|현관이 난리다|실내화에 별|그 가방이 현관에|필통은 식탁에|학교에 간다고 나갔다|학교까지 들고 갔다|왜 안 깨웠냐고 소리를|실내화 가방을 물려받아/, (s) => year(s) < 10 && (isVacation(s) || schoolOut(s))],
  [/붕어빵|귤|목도리|뜨개질|군고구마|손난로|핫팩/, (s) => month(s) > 3 && month(s) < 10],
  [/모기|선풍기|에어컨|수박|팥빙수|매미/, (s, t) => (month(s) > 10 || month(s) < 4) && !/지난여름|작년 여름|여름에/.test(t)],
  // 예체능 학원은 남아 있어도 태권도는 그만둔 집. 배운 발차기나 하루 도우러 간 날은 남긴다.
  [/태권도장|태권도 승급/, (s) => s.seen?.['a-taekwondo'] != null],
  // 텔레비전을 팔고 도로 살 때까지(a-tv)
  [/텔레비전|리모컨/, (s, t) => (on(s, 'tvSold') || s.after?.some((x) => x.id === 'a-tv' && x.i === 0)) && !/할머니|팔았더니/.test(t)],
  [/시험 기간|시험이 다음 주|이번 시험은 쉬/, (s) => [1, 2, 3, 8].includes(month(s))],
  // 고3을 앞두고 동창 모임을 그만둔 집(d-gosam)은 수능이 끝날 때까지 모임 얘기를 안 한다.
  [/동창 모임/, (s) => !s.sat && pastChoice(s, 'd-gosam') === 1],
  // 이달과 다음 달에 볼 시험이 없으면 시험이 언제냐고 묻지 않는다.
  [/시험이 언제냐/, (s) => year(s) < 10 && examWeek(s) < s.week && !examName({ turn: s.turn + 1 })],
  // 수능을 보고 나면 졸업할 때까지 숙제도 시험도 없다. 지난 시험이나 정시, 재수 얘기는 그대로 나온다.
  [/숙제|수행평가|조별 과제|문제집|학원은 어디|어느 학원|학원 설명회|이번 시험|다음 시험|시험 범위|시험을 망[쳤친]|축제 포스터|잠도 못 자고 공부|선생님이 시험에/, (s, t) => !!s.sat && s.turn < 120 && !/수능|정시|재수|중고|버[리렸]|끝나고|{첫째}/.test(t)],
  [/똑같지 뭐|집에 오자마자 방으로|밤늦게 온 \{아이\}|학교에서|급식|교실|수업|체육|등교|하굣길|동아리|발표|쪽지 시험|지난번 시험지|반 애들|학교에 있다|학교에 남아서|선생님이 시험에|선생님한테 물어|조별 과제|쉬는 시간|장기 ?자랑|학예회|체육 대회|학교 축제|칠판|아침 (여섯|일곱) 시|보건실/, (s, t) => absentNow(s)],
  // 배움터에 다니는 학기에는 방학에도 학교 동아리에 나가는 것처럼 말하지 않는다.
  [/동아리/, (s) => awayTerm(s)],
  // 배움터에서는 숙제도 수행평가도 없다. 시험 날만 학교에 간다.
  [/[1-7]교시|등굣길|과제|체험 ?학습|안 깨웠|야자|숙제|수행평가|담임|교복|매점|반 대표|조별|모둠|지각|알림장|(자기|우리|옆|같은) 반|(^|\s)반에 |학교에? ?[간갔]/, (s) => awaySchool(s)],
  // 교실 뒷문도 못 여는 아이가 조금 나아졌다고 바로 무대에 서지는 않는다.
  [/장기 ?자랑|학예회|체육 대회|학교 축제/, (s) => s.affair?.id === 'skip'],
  // 학교를 그만두겠다는 아이가 숙제와 시험 얘기를 전처럼 하지 않는다.
  [/학교|[1-7]교시|등굣길|과제|체험 ?학습|진로 상담|안 깨웠|야자|숙제|담임|교복|매점|반 대표|조별|지각|진도|시험|모의고사|문제집|독서실|스터디카페|공부하|문제를|답지|학원 [갈앞]|대학|수능|졸고 있다/, (s) => crux.away(s)],
  // 학교에 한 달 넘게 안 나간 뒤에는 그 가을 내내 공책을 같이 봤다고 하지 않는다.
  [/가을 내내|가을에도? .*공책/, (s) => s.turn - s.cruxes?.quit?.turn < 6],
  // 한 글자도 안 읽히는 겨울(senior.js)에 제 발로 책을 펴는 줄은 안 나온다.
  [/독서실|스터디카페|공부하|시험공부|문제집|문제를|수업 시간|[1-7]교시|특강|수능|대학|기출|새 공책|유형의 문제|영어 단어를|풀이를|책에 코가/, (s) => (s.crux?.id === 'empty' && s.crux.step > 1) || s.turn - s.seen?.['hx-empty-lost'] < 2],
  // 쓰러져서 책을 다 치운 두 달에는 숙제를 미룬다고 타박하는 줄도 안 나온다.
  [/숙제|공부|인강|답지|별표|삼십 분째 같은 쪽|책상에 두 시간/, (s) => s.turn - s.seen?.['hx-empty-lost'] < 2],
  // 학교를 그만두겠다던 아이가 막 돌아온 때에는 그동안 교문에서 선생님을 피해 다녔다고 하지 않는다.
  [/교문에서 담임/, (s) => s.turn - s.cruxes?.quit?.turn < 6],
  // 할머니께 방을 내드린 겨울(seasonasks.js 의 grand2)에는 {아이}이/가 제 방에 혼자 들어가 있지 않는다.
  [/방문|\{아이\} 방|제 방|방 앞에|방에서 \{아이\}|방으로 들어가/, (s) => s.forks?.grand2?.i === 0 && on(s, 'grandHere')],
  // 쓰러진 뒤 휴직한 세 달(affairs-c.js 의 w-sick-bad). {짝}이 회사에 다니는 얘기는 그대로 나온다.
  [/월요일이 싫|내일 입을 셔츠|박 부장|회사|사무실|출근|퇴근|야근|회의|회식|지사/, (s, t) => on(s, 'onLeave') && !(/^\{짝\}/.test(t) && !/나도|둘 다/.test(t))],
]
const amissOf = (t) => amissBook.flatMap(([words], i) => (words.test(t) ? [i] : []))
const amiss = (s, t, list = amissOf(t)) => list.some((i) => amissBook[i][1](s, t))
// 첫사랑 이야기(stories-f.js)를 지나 지금도 사귀고 있나
const dating = (s) => s.seen['f-hangup'] != null && !['f-july', 'w-breakup-open', 'e-enlist'].some((id) => s.seen[id] != null) && !(s.flags.moved >= s.seen['f-hangup'])
// 고등학교에 가기 전. 이때는 멈추는 일도 글도 적게 한다.
const early = (s) => year(s) < 7
// 사이나 의욕이 내리막에 들어서거나 멈춘 주에는 그 얘기부터 한다. 쓸 줄을 다 쓴 집에서는 그 주의 다른 줄 밑에 숫자만 붙인다.
// 고2 12월에 현강 자리가 이어졌는지 알리는 한 줄. 다른 글이 두 줄이면 다음 주로 미룬다.
function seatLine(s) {
  const news = s.flags.seatNews,
    what = skills[s.flags.classSubject]
  if (!news || news === 'told') return null
  s.flags.seatNews = 'told'
  return {
    text: tell(
      s,
      news === 'kept'
        ? `학원에서 문자가 왔다. {아이}이/가 봄까지 듣던 ${what} 현강에 자리가 났다고 한다. 내년 5월까지 들을 수 있고 한 달에 ${slotCost(s, 'live:' + s.flags.classSubject)}만 원이다.`
        : `학원에서 문자가 왔다. {아이}이/가 봄까지 듣던 ${what} 현강을 다시 듣겠냐고 묻는다. 통장이 마이너스라 이번에는 못 한다고 답했다.`,
    ),
    place: 'chat',
    who: 'meOnly',
    run: 'phone',
  }
}
const phoneSays = [
  '2학년이 된 {아이}한테 스마트폰을 사 줬다. 수행평가 공지가 다 단톡방으로 온다고 한다. {아이}은/는 저녁 내내 폰만 만지다가 제 방에 들고 들어갔다.',
  '2학년은 수행평가 공지가 단톡방으로만 온다고 해서 {아이}한테 스마트폰을 사 줬다. 가게에서는 덤덤하더니 집에 와서 빈 상자까지 책상에 세워 놨다.',
  '모둠 과제 시간이 바뀐 걸 {아이}만 몰라서 빈 교실에 혼자 앉아 있었단다. 그날 저녁에 스마트폰을 사 줬다. 처음 온 문자는 통신사 광고였는데 {아이}은/는 그것도 안 지웠다.',
  '2학년이 되니 반에서 스마트폰이 없는 애가 {아이}뿐이라고 한다. 이번 달에 하나 사 줬다. 내 사진을 찍어 준다길래 웃고 있었는데 나중에 보니 천장만 스무 장이다.',
  '스마트폰을 사 줬더니 {아이}이/가 첫 전화를 나한테 걸었다. 제 방에서 거실로 건 거다. “여보세요, 나 이제 단톡방 들어간다.” 2학년은 공지가 다 거기로 온단다.',
]
// 폰을 사 준다는 약속을 끝까지 미룬 집도 중2에는 폰을 산다. 그때부터는 어느 집이나 폰이 있는 것으로 친다(hasCell).
function phoneLine(s) {
  if (year(s) !== 5 || on(s, 'phone') || s.hush > 0 || (s.turn === 60 && affairHeavy(s)) || awayNow(s)) return null
  if ([...s.due, ...s.queue].some((d) => /^b-(phone-due|firstphone|folder)/.test(d.id))) return null
  s.flags.phone = true
  return sceneLine(s, 'me', {
    t: s.seen['b-phone-due'] != null
      ? '냉장고에 붙은 전단지를 떼고 {아이} 폰을 사 줬다. 중1 기말고사만 끝나면 사 준다던 폰이다. {아이}은/는 고맙다는 말 대신 영수증에 찍힌 날짜부터 봤다.'
      : // 왜 사야 하는지 발표하고 고등학교 갈 때 사기로 한 집(dares.js 의 b-folder). 옛 저장에는 이 깃발이 없다.
        on(s, 'phoneHigh')
        ? '고등학교 갈 때 사기로 한 스마트폰을 2학년이 되고 그냥 사 줬다. 수행평가 공지가 다 단톡방으로 온다고 한다. {아이}은/는 그때 발표한 종이를 꺼내 와서 자기가 이겼다고 한다.'
        : on(s, 'folder') && pastChoice(s, 'b-folder') === 2
        ? '수행평가 공지가 다 단톡방에 올라와서 {아이}한테 스마트폰을 사 줬다. 폴더폰에서 마지막으로 옮긴 건 내 목소리였다. “응, 방학도 중1이지.” 그걸 알림음으로 해 놨다.'
        : on(s, 'folder')
          ? '폴더폰을 쓰던 {아이}한테 스마트폰을 사 줬다. 2학년이 되니 수행평가 공지가 다 단톡방으로 온다고 한다. {아이}은/는 폴더폰에 있던 번호부터 하나씩 옮겨 적었다.'
          : // 중학교에 가면 사 주기로 한 집(a-phone)
            on(s, 'phonepromise')
          ? '중학교 가면 사 준다던 스마트폰을 2학년이 돼서야 사 줬다. {아이}이/가 첫 전화를 나한테 걸었다. 제 방에서 거실로 건 거다. “여보세요, 일 년 늦었습니다.”'
          : lineForm(s, 'phone', { t: phoneSays[0], forms: phoneSays.slice(1).map((t) => ({ t })) }).t,
    place: 'living', who: 'child', face: 'home', run: 'phone', fx: '현금-32',
  })
}
// 전에 고른 말을 꼬리표로 다는 것은 그 말마다 한 해에 한 번이다. 뒷이야기가 두 달 이어지면 같은 말이 또 붙는다.
function pickOnce(s, words) {
  const told = (s.pickTold = (s.pickTold || []).filter(([, turn]) => s.turn - turn < 12))
  if (told.some(([t]) => t === words)) return false
  told.push([words, s.turn])
  return true
}
function weekLines(s, nights) {
  const lines = linesNow(s, nights),
    // 폰을 사는 줄은 폰이 나오는 다른 줄보다 먼저 와야 한다. 중2 첫 주에는 다른 글이 한 줄 있어도 붙인다.
    seat = lines.length < 2 && ((s.turn === 60 && !s.week) || !lines.some((l) => l.why)) && (phoneLine(s) || seatLine(s))
  if (seat) lines.push(seat)
  // 본 시험은 다른 글에 밀려도 다음 주에는 꼭 나온다.
  if (s.examNews && lines.length < 2) {
    lines.push(s.examNews)
    s.examNews = null
  }
  // 줄이 하나뿐인 주에는 살림 얘기를 한 줄 곁들인다(전에 고른 일의 뒷모습, 초5 때 친구들 소식이 있으면 그것부터). 한 장면에 이어 나오므로 누르는 수는 그대로다.
  const one = lines.length === 1 && lines[0]
  if (one && !one.why && !one.sign && !one.grew && !one.gift && !one.nature && !one.thing && one.text.length < 105 && !awayNow(s) && !dormTerm(s)) {
    const life = kinLine(s) || afterLine(s) || (typeof paths !== 'undefined' && paths.line(s)) || lifeLine(s, nights, one)
    if (life) lines.push(life)
  }
  for (const l of lines) if (l.pick && !l.did && !pickOnce(s, l.pick)) l.pick = ''
  for (const l of lines) if (!habitTold.has(l)) noteHabit(s, lineHabit(l.text, s.name))
  // 우리 집 일과 이어진 줄이 언제 나왔고, 여느 집에도 있을 줄이 몇 번 잇달았는지 센다.
  if (lines.length) {
    s.lineAt = weekNo(s)
    const plain = !lines.some(ourLine)
    s.plainRow = plain ? (s.plainRow || 0) + 1 : 0
    if (lines.some((l) => !ourLine(l))) s.plainAt = weekNo(s)
  }
  return lines
}
// 앞에서 고른 일, 지금 걸린 큰일, 아이 성향, 우리 집 약속과 이어진 줄인가
const ourActs = ['affair', 'after', 'wake', 'cling', 'rule', 'fund', 'lamp', 'aim', 'grew', 'exam', 'hush', 'spell', 'high', 'love', 'result']
const ourLine = (l) => !!(l.back || l.affair || l.sign || l.clue || l.nature || l.slide || l.grew || l.gift || l.thing || l.rung != null || ourActs.includes(l.act))
// 여느 집에도 있을 얘기를 쉬는 주. 이번 주나 다음 주에 고를 일이 기다리거나, 얼마 전에 한 번 나왔으면 쉰다. 초등과 중학교는 더 오래 쉰다.
// 줄마다 한 번씩 누르면 이야기와 이야기 사이가 길어진다.
// 이야기와 이야기 사이에 줄이 너무 자주 끼면 한 줄씩 누르기만 한다. 그래서 이번 주는 통째로 조용히 지나가는지 본다.
const lineGap = (s) => weekNo(s) - (s.lineAt ?? -9)
const quietWeek = (s) => {
  const soon = s.queue.some((q) => (q.week ?? 0) <= s.week + 1)
  return lineGap(s) < (early(s) ? (soon ? 7 : 4) : soon ? 3 : 2)
}
const plainRest = (s) => {
  const gap = weekNo(s) - (s.plainAt ?? -9),
    soon = s.queue.some((q) => (q.week ?? 0) <= s.week + 1)
  return early(s) ? gap < (soon ? 12 : 9) : soon ? gap < 3 : gap < 2
}
function linesNow(s, nights) {
  const fell = slideLine(s)
  // 기숙사에 사는 아이가 평일 저녁 집에 있거나 학원에 다니는 것처럼 적힌 줄이면 글은 빼고 숫자만 남긴다.
  if (fell?.text && dormTerm(s) && (/학원/.test(fell.text) || (fell.text.includes(s.name) && (dormWeek(s) || weekdayTalk.test(fell.text)))))
    for (const k of Object.keys(fell)) if (!['why', 'whyTone', 'slide'].includes(k)) delete fell[k]
  if (fell?.text) return [fell]
  const lines = otherLines(s, nights, !!fell),
    row = fell && lines.findLast((l) => !l.why)
  if (row) Object.assign(row, fell)
  else if (fell) unsaySlide(s, fell)
  return lines
}
// 화면에 못 나온 내리막의 수는 말한 수가 아니다. 다음에는 그 전에 적은 수에서 이어 간다.
function unsaySlide(s, line) {
  const st = line.slide && s.slides?.[line.slide.id]
  if (st) st.said = line.slide.was
}
// 중학생 집에서 고등학교 얘기가 흐를 때인가. 목표나 낸 원서가 있는 집과, 배정을 기다리는 중3 1월이다.
const highTalk = (s) => year(s) < 7 && s.turn < 83 && !!s.high && (!!s.high.aim || Object.keys(s.high.sent).length > 0 || s.turn === 82)
// 짝, 할머니, 이웃, 날씨 같은 살림 얘기. 초등과 중학교는 여덟 주, 고등학교는 두 주에 한 번 차례가 온다.
// 조짐이 보이는 동안과 무거운 일이 있던 주, 시험 주는 건너뛴다. 덜 나온 갈래부터 나와서 같은 사람 얘기가 잇달지 않는다.
const lifeGap = (s) => (early(s) ? 8 : 2)
// 가장 이야기가 될 만한 저녁 하나. 빠진 날과 막힌 날이 먼저다.
function nightLine(s, nights, fresh) {
  const told = nights
    .map((n) => ({
      n,
      score:
        // 바로 앞 몇 주에 이미 한 이야기(과외, 학원 …)는 뒤로 미룬다.
        (s.toldKinds || []).filter((k) => k === n.type).length * -0.45 +
        roll(s, 'told/' + s.week + n.day) + (n.out === -1 ? 0.9 : n.out === 2 ? 0.1 : n.out === 0 ? 0.25 : 0),
    }))
    .sort((a, b) => b.score - a.score)
  for (const { n } of told) {
    const line = feedLine(s, n.type, { ...n, hob: n.type === 'hobby' ? +splitSlot(n.key)[1] : null, when: examPhase(s), fresh })
    if (!line) continue
    s.toldKinds = [...(s.toldKinds || []), n.type].slice(-3)
    return line
  }
  return null
}
// 예고 없이 운 좋은 날. 주말 일상 한 줄과 자리를 바꿀 뿐, 멈추거나 새로 고르는 일은 없다.
// 수능 날의 행운이나 집안 형편으로 당첨 확률이 달라지지 않는다. 같은 주 저장을 다시 열어도 같은 날이다.
function luckyWeekend(s, before) {
  if (weekNo(s) - (s.flags.luckyAt ?? -99) < 36 || roll(s, 'weekend/' + s.week) >= (early(s) ? 0.38 : 0.08)) return false
  if (s.omen || s.hush > 0 || s.affair || s.crux || gloomy(s) || examPhase(s) != null || lastSprint(s) || finished(s) || year(s) >= 10) return false
  if (awayNow(s) || dormTerm(s) || absentNow(s) || (s.wake?.id === 'cast' && weekNo(s) - (s.wake.from ?? s.affairEnd) <= 12)) return false
  return !before || !(before.affair || before.slide || /quiet|uneasy|sulky|upset|tired|nag|awkward|cry/.test(before.face))
}
function lifeLine(s, nights = [], before = null) {
  if (s.omen || s.hush > 0 || examPhase(s) === 0 || weekNo(s) - (s.lifeAt ?? -9) < lifeGap(s)) return null
  const told = (s.lifeTold ||= {}),
    off = isVacation(s) ? 'vacation' : schoolOut(s) || (year(s) < 10 && !schoolToday(s)) ? 'sleep' : year(s) >= 10 ? 'morning' : 'school',
    kinds = ['partner', 'me', 'friend', 'weekend', 'neighbor', 'grandma', 'weather', 'town', off, schoolOut(s) || crux.away(s) ? 'sleep' : 'morning', s.week === 3 ? 'money' : 'sleep']
      .map((act) => [act, (told[act] || 0) + roll(s, 'life/' + s.week + act) * 1.6])
  // 새로 끼는 갈래는 지금까지 다른 갈래가 나온 만큼은 나온 것으로 친다. 고등학교에 가거나 예전 저장을 열었을 때 한꺼번에 몰리지 않는다.
  const usual = Math.floor(kinds.reduce((sum, [act]) => sum + (told[act] || 0), 0) / kinds.length),
    extra = { when: examPhase(s) },
    add = (act, share = 1) => kinds.push([act, (told[act] ??= usual * share) / share + roll(s, 'life/' + s.week + act) * 1.6])
  // 이번 주 저녁에 한 일. 학원부터 쉬는 날까지 한 갈래라 다른 갈래의 두 곱으로 나온다. 캠프나 기숙 학원에 가 있으면 뺀다.
  if (nights.length && !awayNow(s) && !(s.repeatMode === 3 && !s.sat)) add('night', 2)
  // 힘든 철에는 그 일이, 원서를 내서 들어간 고등학교에 다니는 동안에는 그 학교의 하루가 보인다.
  if (spellOf(s)) {
    add('spell', 0.5)
    Object.assign(extra, { spell: s.spell.id, phase: spellPhase(s) })
  }
  if (s.school && (schoolToday(s) || onField(s)) && (highKind(s) !== 'local' || cameFrom(s) || leftDay(s))) add('high')
  kinds.sort((a, b) => a[1] - b[1])
  if (luckyWeekend(s, before)) kinds.unshift(['lucky'])
  // 다시 키우는 집에서는 처음 보는 줄이 있는 갈래를 먼저 다 돌아본다. 하나도 없을 때만 본 줄이 나온다.
  for (const [act, fresh] of [...(s.flags.met?.length ? kinds.map(([act]) => [act, true]) : []), ...kinds.map(([act]) => [act, false])]) {
    const line = act === 'night' ? nightLine(s, nights, fresh)
      : act === 'lucky' ? feedLine(s, 'weekend', { lucky: true, fresh })
      : feedLine(s, act, { ...extra, fresh })
    if (!line) continue
    told[act] = (told[act] || 0) + 1
    s.lifeAt = weekNo(s)
    if (act === 'lucky') {
      s.flags.luckyAt = s.lifeAt
      line.lucky = true
    }
    if (act === 'town') s.townSeen = s.area
    return line
  }
  return null
}
// 앞 회차의 아이가 부모가 된 집에만 오는 이야기와 줄(stories-y.js, feed-y.js)이 한 해 넘게 비면 이름만 바꾼 첫 회차처럼 보인다.
// 세 달 동안 하나도 없었으면 그 주의 살림 얘기를 거기서 고른다.
// own 은 여느 집 줄(feed-home.js, feed-kid.js)에도 붙는다. 앞 회차에서 이어진 줄만 센다.
const kinRow = (r) => (kinRow.all ??= new Set([...linesN, ...linesY])).has(r)
const kinQuiet = (s) =>
  s.turn - Math.max(START, ...Object.keys(s.seen).filter((id) => kinTale({ id })).map((id) => s.seen[id]), ...Object.keys(s.feed).filter((i) => kinRow(feedLines[i])).map((i) => s.feed[i]))
function kinLine(s) {
  if (!nextKid(s) || s.hush > 0 || examPhase(s) === 0) return null
  // 무거운 일이 몇 달을 끄는 집에서도 여덟 달이 비면 한 줄은 나온다. 들뜬 줄은 feedLine 이 거른다.
  if (kinQuiet(s) < (affairHeavy(s) ? 8 : 3)) return null
  const acts = ['grandma', 'me', 'family', 'weekend', 'partner', 'friend', 'sleep', 'rest', 'study', isVacation(s) ? 'vacation' : 'academy', 'weather'],
    first = Math.floor(roll(s, 'kin/' + s.week) * acts.length),
    boarded = year(s) === 10 && s.repeatMode === 3 && !s.sat
  for (let i = 0; i < acts.length; i++) {
    const act = acts[(first + i) % acts.length]
    // 학원 얘기는 학원에 다니는 집에서만 한다. 기숙 학원에 간 아이는 집에서 자거나 공부하지 않는다.
    if (boarded && ['family', 'weekend', 'partner', 'sleep', 'rest', 'study'].includes(act)) continue
    const line = (act !== 'academy' || has(s, 'academy')) && feedLine(s, act, { when: examPhase(s), only: kinRow })
    if (line) return line
  }
  return null
}
// 학교에 못 가는 동안 지나간 가을 무대. 무대를 보러 가는 대신 그날 저녁을 한 줄로 적는다.
function stageOffLine(s) {
  if (s.flags.stageOff !== weekNo(s)) return null
  delete s.flags.stageOff
  const day = stageDayOf(s)
  if (year(s) > 6 || awaySchool(s)) return sceneLine(s, 'affair', { t: `오늘이 ${day.name} 날인데 {아이}은/는 ${awaySchool(s) ? '배움터에 갔다' : '학교에 안 갔다'}. 저녁에 담임 선생님이 반 사진을 보내 주셨다. {아이}은/는 ${awaySchool(s) ? '사진을 한 번 키워 보더니 아무 말도 안 했다' : '누가 어디 섰는지 하나씩 보다가 휴대폰을 엎어 놨다'}.`, place: 'room', who: 'child', face: 'quiet', run: 'phone', emote: '...' }, { affair: true })
  return sceneLine(s, 'affair', { t: `오늘이 ${day.name} 날인데 {아이}은/는 배가 아파서 학교에 못 갔다. 저녁에 담임 선생님이 반 사진을 보내 주셨다. 맨 뒷줄에 {아이} 자리를 하나 비워 두고 찍으셨다고 한다.`, place: 'room', who: 'child', face: 'quiet', run: 'phone', emote: '...' }, { affair: true })
}
// 나빠졌던 몸과 마음이 돌아온 주. [걱정한 값, 돌아온 값, 줄의 이름, 높을수록 나쁜가]
const healMarks = { 체력: [38, 50, '체력+'], 예민: [42, 30, '짜증+', true], 배우자: [53, 61, '짝체력+'], 피로: [60, 48, '피곤+', true], 스트레스: [60, 48, '스트레스+', true], 열정: [40, 54, '의욕+'] }
const healWords = {
  체력: '내 체력이 {앞값}에서 {값}으로/로 돌아왔다.',
  예민: '내 짜증이 {앞값}에서 {값}으로/로 줄었다.',
  배우자: '{짝} 체력이 {앞값}에서 {값}으로/로 돌아왔다.',
  피로: '{아이} 피곤함이 {앞값}에서 {값}으로/로 내려갔다.',
  스트레스: '{아이} 스트레스가 {앞값}에서 {값}으로/로 내려갔다.',
  열정: '{아이} 의욕이 {앞값}에서 {값}으로/로 올라왔다.',
}
function healWatch(s) {
  const lows = (s.flags.lows ||= {}),
    told = (s.flags.healAt ||= {}),
    now = weekNo(s)
  for (const [key, [bad, ok, mood, high]] of Object.entries(healMarks)) {
    const n = Math.round(s[key])
    if (high ? n >= bad : n <= bad) lows[key] = high ? Math.max(lows[key] ?? n, n) : Math.min(lows[key] ?? n, n)
    else if (lows[key] != null && (high ? n <= ok : n >= ok)) {
      if (now - (told[key] ?? -99) >= 20) s.flags.healed = { key, mood, was: lows[key], at: now }
      delete lows[key]
    }
  }
}
function healLine(s) {
  const h = s.flags.healed
  if (!h || s.omen || s.hush > 0 || affairLow(s) || awayNow(s) || examPhase(s) === 0) return null
  // 쓰러져서 누워 있던 달에 장바구니를 들고 뛰어다녔다고 하지 않는다.
  if (h.key === '체력' && (s.seen['h-flu'] === s.turn || s.turn - s.seen['w-sick-ward'] < 2)) return null
  delete s.flags.healed
  if (weekNo(s) - h.at > 6) return null
  const line = feedLine(s, 'mood', { mood: h.mood })
  if (!line) return null
  s.flags.healAt[h.key] = weekNo(s)
  // 돌아온 수는 달이 바뀐 뒤에 보여도 맞는 말이다.
  line.note = tell(s, healWords[h.key], { 앞값: h.was, 값: Math.round(s[h.key]) })
  line.healed = true
  return line
}
function otherLines(s, nights, must) {
  healWatch(s)
  const lines = [],
    put = (line) => line && lines.push(line)
  // 벌어진 채로 남은 일을 매듭짓는 줄. 다른 얘기에 밀려 철이 지나면 거짓말이 된다(looseends.js).
  if (put(looseEnds.line(s))) return lines
  if (dormTerm(s)) return dormLines(s)
  if (put(crux.firstWord(s))) return lines
  // 큰일이 다음 주에 터지는데 아직 조짐을 한 번도 못 본 집. 배치표나 다른 얘기보다 먼저 보여 준다.
  if (s.omen && !s.omen.used?.length && weekNo(s) + 1 >= s.omen.until && put(signLine(s))) return lines
  if (!must && put(healLine(s))) return lines
  if (!must && typeof beside !== 'undefined' && put(beside.line(s))) return lines
  if (!must && typeof hearts !== 'undefined' && put(hearts.summer(s))) return lines
  // 기숙사에 살던 고3은 수능 달에 짐을 싸서 집에 온다.
  if (s.turn === suneungMonth && s.week === 0 && highs[highKind(s)].dorm && put(feedLine(s, 'dormback'))) return lines
  // 수능만 보기로 한 집이 원서를 쓰기 전에 마음을 바꾸는 날. 원서 화면보다 먼저 나와야 한다(senior.js).
  if (put(seniorYear.turnLine(s))) return lines
  // 사귀는 아이가 있는 고3. 만나는 얘기가 고2에서 끊기지 않게 서너 달에 한 번 보인다. 뒤에 두면 다른 줄에 밀려 졸업할 때까지 한 번도 안 나온다. 그 주에만 나오는 위의 두 줄보다는 뒤다.
  if (!must && year(s) === 9 && month(s) > 4 && dating(s) && s.turn - (s.flags.loveLine ?? 0) > 2 && !s.omen && !(s.hush > 0) && !affairLow(s) && !awayNow(s) && examPhase(s) !== 0 && put(feedLine(s, 'love'))) {
    s.flags.loveLine = s.turn
    return lines
  }
  // 배치표의 불이 꺼지거나 켜진 주에는 그 얘기부터 한다.
  // 학교에 안 나가는 동안에는 배치표 얘기를 안 한다. 불은 냉장고에서 볼 수 있다.
  const off = crux.away(s)
  if (off) s.lampNews = null
  if (!off && typeof hangLine === 'function' && put(hangLine(s))) return lines
  if (!off && typeof rungLine === 'function' && put(rungLine(s))) return lines
  if (typeof lampLine === 'function' && put(lampLine(s))) return lines
  if (awayNow(s) && put(feedLine(s, 'away'))) return lines
  if (put(stageOffLine(s))) return lines
  // 아들이 안경을 맞춘 날. 다음 달 교복 그림에서 안경을 쓰고 있어서 그 전에 꼭 나와야 한다(backthen.js).
  if (typeof backThen !== 'undefined' && put(backThen.specsLine(s))) return lines
  if (typeof backThen !== 'undefined' && put(backThen.slumpLine(s))) return lines
  // 저절로 지나가는 큰일의 한 장면. 무슨 일이 있었는지와 어떻게 했는지, 두 줄이다.
  const tale = affairTale(s)
  if (tale) return tale
  // 몇 해 시킨 취미가 힘이 된 주. 도장이 찍히는 줄이라 다른 얘기에 밀리지 않는다(gifts.js).
  if (!must && examPhase(s) !== 0 && typeof gifts !== 'undefined' && put(gifts.line(s))) return lines
  // 초등과 중학교는 빨리 지나간다. 두 주에 한 번만 글이 나오고, 나와도 한 줄이다. 고등학교부터 찬찬히 본다.
  const young = early(s)
  // 이번 계절에만 고른 카드의 두 줄은 그 계절 안에 나와야 한다(onlys.js).
  if (!must && put(afterLine(s, (x) => x.id.startsWith('only-')))) return lines
  // 첫날 조사서에 답을 썼으면 첫 달 안에 그 말을 아이가 한 번 다시 꺼낸다.
  if (!must && s.turn <= START + 1 && put(firstSpring.echo(s))) return lines
  // 문자로 주고받은 말이나 답을 기다렸던 일을 아이가 다시 꺼낸다(buzz.js).
  if (!must && !s.omen && examPhase(s) !== 0 && put(buzz.line(s))) return lines
  // 여덟 달이 비었으면 조짐이 있는 주나 줄이 막 나온 주에도 한 줄 넣는다.
  if (!must && ((!s.omen && lineGap(s) > (young ? 3 : 1)) || (nextKid(s) && kinQuiet(s) >= 8)) && put(kinLine(s))) return lines
  // 못 막고 끝난 큰일이 그 뒤로 어떻게 됐는지 한 줄은 꼭 본다. 배움터에 다니는 동안에는 거기서 지낸 얘기가 먼저 온다.
  if (!must && examPhase(s) !== 0 && s.wake?.how === 'bad' && (!s.wake.used || awaySchool(s)) && put(wakeLine(s))) return lines
  // 걱정거리와 뒷이야기만 몇 달씩 이어지면 사는 집처럼 안 보인다. 한동안 안 나왔으면 그 주는 살림 얘기부터 한다.
  // 집에 새로 생긴 물건, 몇 해 지난 물건, 같이 사는 동물(things.js)
  // 기한이 끝난 약속은 두 달 안에 말한다. 뒤로 밀리면 몇 해 뒤에 막 일어난 일처럼 나온다.
  if (!must && s.ruleEnd && put(ruleLine(s))) return lines
  // 줄이 막 나온 집은 이번 주를 쉰다. 걸려 있는 큰일은 두 주(초등과 중학교는 네 주)마다, 전에 고른 일의 뒷모습은 두 주(초등과 중학교는 네 주)마다 한 줄씩 보인다.
  if (!must && examPhase(s) !== 0 && quietWeek(s)) {
    // 일이 터지기 전에 조짐을 한 번은 봐야 물어볼 수 있다. 아직 못 본 조짐은 쉬는 주에도 나온다.
    const unseen = s.omen && !s.omen.used?.length
    if (unseen || lineGap(s) > (early(s) ? 3 : 1)) put(affairLine(s))
    if (!lines.length && lineGap(s) > (early(s) ? 3 : 1)) put(afterLine(s))
    // 쉬는 주에는 아이를 본다. 맨 뒤에 두면 다른 줄에 밀려 여덟 해에 한두 번밖에 안 나온다.
    // 큰일이 걸려 있는 동안에는 그 일에 자리를 내준다.
    if (!lines.length && !s.affair && !s.omen) put(clueLine(s))
    if (s.hush > 0) s.hush--
    return lines
  }
  const calm = !must && examPhase(s) !== 0 && plainRest(s)
  // 여느 줄이 두 번 잇달았으면 이번에는 우리 집 일부터 본다.
  const ours = () => put(affairLine(s)) || put(clueLine(s, true)) || put(afterLine(s)) || put(wakeLine(s))
  if (!must && (calm || (s.plainRow || 0) > 1) && ours()) return lines
  // 원서 얘기를 피하는 일은 조짐이 뜬 지 한두 주 만에 터진다. 다른 줄이 앞서면 조짐을 못 본다.
  if (!must && s.omen?.id === 'susi' && !s.omen.used?.length && put(affairLine(s))) return lines
  if (!must && !(young && s.week % 2) && typeof homeThings !== 'undefined' && put(homeThings.line(s))) return lines
  if (!must && typeof gifts !== 'undefined' && put(gifts.echo(s))) return lines
  // 수능이 끝난 겨울에는 대학이 어떻게 됐는지가 두 주에 한 번쯤 보인다. 살림 얘기보다 뒤에 두면 차례가 안 온다.
  if (!(s.hush > 0) && year(s) === 9 && s.sat && s.turn >= 117 && !on(s, 'hired') && roll(s, 'result/' + s.week) < 0.55 && put(feedLine(s, 'result'))) return lines
  if (!must && !calm && put(lifeLine(s, nights))) return lines
  // 첫사랑이 있는 집에는 두 달에 한 번쯤 그 아이 얘기가 흐른다.
  if (!must && typeof hearts !== 'undefined' && put(hearts.line(s))) return lines
  // 지금 벌어진 큰일이 먼저고, 그다음이 몇 주 전에 고른 일의 뒷모습이다.
  if (put(affairLine(s))) return lines
  if (calm && s.hush > 0 && young) {
    if (s.hush > 0) s.hush--
    return lines
  }
  // 곧 올 이야기에서 떠올릴 단서는 그 이야기보다 먼저 보여야 한다.
  if (put(clueLine(s, true))) return lines
  // 초5 때 같이 놀던 넷의 소식과 내 얘기. 몇 달에 한 번이다(paths.js).
  if (typeof paths !== 'undefined' && put(paths.line(s))) return lines
  if (put(wakeLine(s)) || put(afterLine(s)) || put(clingLine(s))) return lines
  // 할 줄 모르던 것을 할 줄 알게 된 날. 이 줄에는 도장이 찍힌다.
  // 시험이 끝난 뒤에 문제집을 채점하지는 않는다.
  if (s.grown && finished(s)) s.grown = null
  // 모둠 과제로 싸우는 동안에는 과목이 재미있다는 말을 쉰다.
  if (s.grown && !(s.hush > 0) && !affairLow(s) && s.affair?.id !== 'group' && put(grownLine(s))) return lines
  if (put(ruleLine(s)) || put(fundLine(s)) || put(clueLine(s))) return lines
  // 무거운 일이 있던 주에는 그 집 공기부터 보인다. 농담도 자랑도 잠깐 쉰다.
  if (s.hush > 0) {
    const line = feedLine(s, 'hush')
    s.hush--
    if (put(line)) return lines
  }
  // 냉장고에 고등학교를 붙여 둔 집과 원서를 낸 집은 그 얘기가 저녁 얘기를 대신할 때가 있다. 다른 줄에 밀리는 주가 많아서 실제로는 한 해에 두어 번 나온다.
  if (highTalk(s) && roll(s, 'aim/' + s.week) < 0.3 && put(feedLine(s, 'aim', { when: examPhase(s) }))) return lines
  if (calm) return lines
  put(nightLine(s, nights))
  const m = month(s),
    when = examPhase(s),
    { bad, good } = moodsOf(s)
  // 시험 치는 주에는 시험 얘기를 빼놓지 않는다.
  if (when === 0 && put(feedLine(s, 'exam', { when }))) return lines
  if (young && lines.length) return lines
  // 힘든 철에는 열 주에 넷쯤 그 일이 보인다.
  if (
    spellOf(s) &&
    roll(s, 'spell/' + s.week) < 0.42 &&
    put(feedLine(s, 'spell', { spell: s.spell.id, phase: spellPhase(s) }))
  )
    return lines
  // 다니는 고등학교. 학교마다 하루가 다르게 보인다. 원서를 내서 들어간 학교는 학기 중에 한 달에 한 번쯤, 동네 학교는 세 달에 한 번쯤이다.
  // 일반고로 옮긴 뒤 한 해는 달라진 하루가 자주 보이고, 회사에 나가는 고3은 방학에도 회사의 하루가 보인다.
  if (
    s.school &&
    year(s) < 10 &&
    (onField(s) || (!isVacation(s) && !schoolOut(s))) &&
    !awaySchool(s) &&
    roll(s, 'high/' + s.week) < (highKind(s) !== 'local' || cameFrom(s) || leftDay(s) ? 0.36 : 0.12) &&
    put(feedLine(s, 'high', { when }))
  )
    return lines
  // 집안이 어떤지 보이는 줄. 걱정이 많을수록 자주 나온다.
  if (roll(s, 'mood/' + s.week) < Math.min(0.5, 0.1 + bad.length * 0.12 + (good.length ? 0.06 : 0))) {
    const pool = bad.length && (!good.length || roll(s, 'mood/side/' + s.week) < 0.8) ? bad : good,
      first = Math.floor(roll(s, 'mood/kind/' + s.week) ** 1.4 * pool.length)
    for (let i = 0; i < pool.length; i++)
      if (put(feedLine(s, 'mood', { mood: pool[(first + i) % pool.length] }))) return lines
  }
  // 사는 동네. 이사 온 첫 두 달 안에 한 번은 보이고, 그 뒤로는 두 달에 한 번쯤 나온다.
  if (roll(s, 'town/' + s.week) < (s.townSeen === s.area ? 0.12 : 0.4) && put(feedLine(s, 'town'))) {
    s.townSeen = s.area
    return lines
  }
  const others = [
    year(s) >= 10 ? 'morning' : isVacation(s) ? 'vacation' : !schoolToday(s) ? 'weekend' : 'school',
    when != null ? 'exam' : 'weather',
    s.board.some((k) => acts[splitSlot(k)[0]].out) && s.repeatMode !== 3
      ? { near: 'ride-me', work: 'ride-partner', info: 'ride-bus', us: 'ride-partner' }[s.role]
      : schoolOut(s) || crux.away(s)
        ? 'sleep'
        : 'morning',
    'partner',
    'me',
    'friend',
    'weekend',
    s.week === 3 ? 'money' : 'sleep',
    [1, 2, 5, 9].includes(m) ? 'grandma' : 'neighbor',
  ]
  if (when === 0 || roll(s, 'other/' + s.week) < 0.36 || !lines.length) {
    const first = when === 0 ? 1 : Math.floor(roll(s, 'other/kind/' + s.week) * others.length)
    for (let i = 0; i < others.length; i++)
      if (put(feedLine(s, others[(first + i) % others.length], { when }))) break
  }
  return lines
}
// 기숙사에 사는 아이의 학기 중. 평일에는 집에 없으니 평일 저녁의 집 이야기가 나오면 안 된다.
//   dorm      첫째 주와 셋째 주. 기숙사에서 온 전화, 빈 방, 급식 사진
//   dormhome  둘째 주와 넷째 주. 금요일에 집에 온 아이와 주말
//   high      그 학교의 하루(어느 주에나)
// 그 줄이 떨어지면 아이가 나오지 않는 어른들의 줄로 채운다.
const onlyGrown = (r) => adultsOnly.has(r.who) && !r.t.includes('{아이}'),
  // 주말에 온 아이한테 할 수 없는 말
  weekdayTalk = /학원|등교|하교|야자|셔틀|학교에? ?[가간갔갈]|학교에서 돌아|오늘 아침|아침마다|저녁마다|밤마다|날마다|매일|평일|[월화수목]요일|일주일째|[사이][흘틀]째|독서실|이번 달에만|늦게 들어온|차로 데려다|날 아침에|“자[.]”/,
  onlyWeekend = (r) => !weekdayTalk.test(r.t)
function dormLines(s) {
  const lines = [],
    put = (line) => line && lines.push(line),
    away = dormWeek(s),
    when = examPhase(s)
  // 아이가 집에 온 주에만 하는 얘기: 배치표, 어른에게 벌어진 큰일, 몇 주 전에 고른 일, 자란 날, 대학 통장
  if (!away) {
    const grownUps = (id) => affairs[id]?.who !== 'child',
      told = [
        rungLine,
        lampLine,
        (s) => grownUps(s.affair?.id ?? s.calm?.id ?? s.omen?.id) && affairLine(s),
        (s) => grownUps(s.wake?.id) && wakeLine(s),
        afterLine,
        fundLine,
        (s) => s.grown && !(s.hush > 0) && !affairLow(s) && grownLine(s),
        (s) => typeof paths !== 'undefined' && paths.line(s, onlyWeekend),
      ]
    for (const work of told) {
      const line = work(s)
      if (line && !weekdayTalk.test(line.text) && put(line)) return lines
    }
  }
  if (when !== 0 && typeof gifts !== 'undefined' && (put(gifts.line(s)) || put(gifts.echo(s)))) return lines
  if (typeof homeThings !== 'undefined' && put(homeThings.line(s))) return lines
  if (s.hush > 0) s.hush--
  const own = away ? ['dorm', 'high'] : ['dormhome', 'high']
  if (roll(s, 'dorm/' + s.week) < (away ? 0.36 : 0.3)) own.reverse()
  for (const act of own) if (put(feedLine(s, act, { when }))) return lines
  if (!away && put(feedLine(s, 'weekend', { only: onlyWeekend }))) return lines
  const grown = ['partner', 'me', 'neighbor', 'money', 'town', 'mood', 'grandma', 'weather'],
    first = Math.floor(roll(s, 'dorm/other/' + s.week) * grown.length),
    { bad } = moodsOf(s)
  for (let i = 0; i < grown.length; i++) {
    const act = grown[(first + i) % grown.length]
    if (put(feedLine(s, act, { only: onlyGrown, when, mood: pickOne(s, 'dorm/mood/' + s.week, bad) }))) return lines
  }
  return lines
}
// 멈추지 않고 화면 구석에 떴다 사라지는 종이: 시험 결과, 통지표, 키 재기
function weekSlips(s) {
  const slips = [],
    y = year(s),
    m = month(s),
    name = examName(s)
  if (name && s.week === examWeek(s) && typeof sitExam === 'function') {
    const slip = { kind: 'exam', ...sitExam(s, name) }
    // 큰 시험은 종이가 스쳐 지나가지 않는다. 화면을 멈추고 한 과목씩 뒤집어 본다.
    if (typeof examStops === 'function' && examStops(s, slip)) slips.marks = slip
    else {
      slips.push(slip)
      if (!finished(s)) s.examNews = examNewsLine(s, slip)
    }
  }
  if (trialDays[s.turn] === s.week && !s.trials.some((r) => r.turn === s.turn))
    slips.push({ kind: 'exam', ...sitTrial(s) })
  if (
    y >= 4 &&
    y < 7 &&
    s.week === 2 &&
    (m === 7 || m === 12) &&
    !(y === 4 && m === 7) &&
    typeof middleReport === 'function'
  )
    slips.push({ kind: 'report', ...middleReport(s) })
  if (y < 4 && s.week === 2 && (m === 7 || m === 1) && typeof elementaryNote === 'function')
    slips.push({ kind: 'note', title: '통지표에 적힌 말', text: tell(s, elementaryNote(s)) })
  if (
    y < 10 &&
    m === 3 &&
    s.week === 1 &&
    typeof heightMark === 'function' &&
    !s.heights.some((h) => h.turn === s.turn)
  )
    slips.push({ kind: 'height', ...heightMark(s) })
  return slips
}
// ── 멈추지 않은 시험의 점수 ──
// 화면이 멈추지 않는 시험도 봤다는 말과 점수는 흐르는 줄로 꼭 나온다. 잘 봤거나 못 봤으면 아이가 한마디 한다.
const examNewsLines = {
  // 사이가 멀어진 집에서 아이한테 시험이 어땠는지 물었을 때
  cold: [
    '{아이}한테 물었더니 한마디만 한다.',
    '시험 어땠냐고 했더니 {아이}이/가 휴대폰을 보면서 대답한다.',
    '{아이}은/는 성적표를 내밀고 방으로 들어가면서 말한다.',
    '밥 먹다가 시험 얘기를 꺼냈다. {아이}이/가 밥그릇만 보면서 말한다.',
    '더 물어보려는데 {아이}이/가 먼저 말을 자른다.',
  ],
  up: [
    '{아이}이/가 {시험}을/를 봤다. 평균 {평균}점으로 지난번보다 {차}점 올랐다. {오른}이/가 {오른점}점으로 제일 많이 올랐다.',
    '{시험} 점수가 나왔다. {아이} 평균은 {평균}점이다. 지난번보다 {차}점 높고, {오른}이/가 {오른차}점 올라 {오른점}점이다.',
    '{시험}이/가 끝났다. {아이} 평균이 {지난}점에서 {평균}점으로 올랐다. {오른}이/가 제일 많이 올라 {오른점}점이다.',
  ],
  down: [
    '{아이}이/가 {시험}을/를 봤다. 평균 {평균}점으로 지난번보다 {차}점 떨어졌다. {내린}이/가 {내린점}점으로 제일 많이 내려갔다.',
    '{시험} 점수가 나왔다. {아이} 평균은 {평균}점이다. 지난번보다 {차}점 낮고, {내린}이/가 {내린차}점 떨어져 {내린점}점이다.',
    '{시험}이/가 끝났다. {아이} 평균이 {지난}점에서 {평균}점으로 떨어졌다. {내린}이/가 제일 많이 떨어져 {내린점}점이다.',
  ],
  same: [
    '{아이}이/가 {시험}을/를 봤다. 평균 {평균}점으로 지난번과 거의 같다. {최고}은/는 {최고점}점, {최저}은/는 {최저점}점이다.',
    '{시험} 점수가 나왔다. {아이} 평균은 {평균}점이다. 지난번이 {지난}점이었으니 그대로인 셈이다. {최고} {최고점}점이 제일 높다.',
    '{시험}이/가 끝났다. {아이} 평균은 {평균}점으로 지난번과 비슷하다. 제일 낮은 건 {최저} {최저점}점이다.',
  ],
  // 견줄 지난 시험이 없는 첫 시험
  first: [
    '{아이}이/가 {시험}을/를 봤다. 평균은 {평균}점이다. {최고}이/가 {최고점}점으로 제일 높고 {최저}이/가 {최저점}점으로 제일 낮다.',
    '{시험} 점수가 나왔다. {아이} 평균은 {평균}점이다. 제일 잘 본 건 {최고} {최고점}점, 제일 못 본 건 {최저} {최저점}점이다.',
  ],
  // 많이 오른 과목과 많이 떨어진 과목이 하나씩 있는 날
  mixed: [
    '{아이}이/가 {시험}을/를 봤다. 평균은 {평균}점으로 지난번과 비슷한데 {오른}은/는 {오른차}점 오르고 {내린}은/는 {내린차}점 떨어졌다.',
    '{시험} 점수가 나왔다. {아이} {오른}이/가 {오른점}점으로 오른 대신 {내린}이/가 {내린점}점으로 떨어졌다. 평균은 {평균}점이다.',
  ],
  glad: [
    '“{오른}부터 봐. 찍은 거 하나도 없어.”',
    '“{오른} {오른점}점이면 치킨 먹어도 되는 거 아니야?”',
    '“나 {오른} 공부한 거 티 나지?”',
    '“{오른} 선생님이 나보고 요즘 무슨 일 있냐고 하셨어. 좋은 쪽으로.”',
    '“다음에도 이렇게 나올 거라고 기대하지는 마.”',
    '“{다른부모}한테는 내가 말할래. {나}은/는 아직 말하지 마.”',
  ],
  sad: [
    '“{내린}은/는 나도 왜 이렇게 나왔는지 모르겠어.”',
    '“{내린} 얘기는 내일 하면 안 돼?”',
    '“{내린} 틀린 거 다시 풀어 보니까 알겠어. 시험 볼 때는 왜 몰랐지.”',
    '“{내린}은/는 내가 공부한 데서 하나도 안 나왔어.”',
    '“다음 시험이 언제야? 나 이번 건 그냥 잊을래.”',
    '“괜찮냐고 묻지 마. 안 괜찮으니까.”',
  ],
  // 학교 시험은 버리고 수능만 보기로 한 집
  csatGlad: ['“버린 시험인데 왜 올랐지?”', '“수능이랑 겹치는 데만 풀었는데 이만큼 나왔어.”', '“찍은 게 맞은 거야. 좋아하지 마.”', '“수능 공부하던 게 나왔어. 따로 본 건 아니야.”'],
  csatSad: ['“버린 시험이라니까. 묻지 마.”', '“수능에 안 나오는 데는 그냥 찍었어.”', '“어차피 안 보기로 한 거잖아. 그래도 좀 심하긴 하다.”'],
  // 그 가운데 국어와 영어만은 보기로 한 집(stories-u.js 의 u-nosusi-late)
  twoGlad: ['“본다고 한 국어랑 영어는 올랐잖아. 나머지는 묻지 마.”', '“국어 지문이 읽은 데서 나왔어. 나머지는 그냥 찍었고.”'],
  twoSad: ['“두 과목만 본다고 했잖아. 나머지는 묻지 마.”', '“국어랑 영어는 보기는 봤어. 늦게 시작해서 별로 티가 안 나.”'],
}
// 학교에 안 가던 고등학생이 시험만 보고 온 날. 아이가 자랑하거나 투덜대지 않는다.
function awayExamLine(s, slip) {
  const n = Math.round(slip.diff ?? 0),
    tail = n >= 2 ? ' 지난번보다 {차}점 올랐는데 {아이}은/는 좋다는 말도 안 한다.' : n <= -2 ? ' 지난번보다 {차}점 떨어졌다. {아이}은/는 그럴 줄 알았다고 한다.' : ' 점수를 듣고도 {아이}은/는 고개만 끄덕였다.'
  return sceneLine(s, 'exam', { t: tell(s, '학교에 안 가던 {아이}이/가 {시험} 때는 교복을 입고 나갔다. 날마다 시험만 보고 바로 집에 왔다. 평균은 {평균}점이다.' + tail, { 시험: slip.name, 평균: Math.round(slip.mean), 차: Math.abs(n) }), place: 'room', who: 'child', face: 'quiet', run: 'rest', emote: '...' }, { marks: slip.turn })
}
function examNewsLine(s, slip) {
  if (crux.away(s)) return awayExamLine(s, slip)
  const { rows, diff } = slip,
    gap = (r) => r.diff ?? 0,
    by = (key) => [...rows].sort((a, b) => key(a) - key(b)),
    down = by(gap)[0],
    up = by(gap).at(-1),
    low = by((r) => r.score)[0],
    top = by((r) => r.score).at(-1),
    now = Math.round(slip.mean),
    way = diff == null ? 'first' : diff >= 2 && gap(up) > 0 ? 'up' : diff <= -2 && gap(down) < 0 ? 'down' : gap(up) >= 6 && gap(down) <= -6 ? 'mixed' : 'same',
    // 다 쓴 말은 처음부터 다시 돈다. 집마다 다른 데서 시작한다.
    next = (key) => {
      const list = examNewsLines[key].filter((t) => !(on(s, 'separate') && t.includes('{다른부모}')) && !(!hasSmart(s) && t.includes('휴대폰')) && !(dormTerm(s) && /부터 봐|티 나/.test(t)) && !(now < 60 ? /수능 공부하던 게/ : /찍은 게 맞은/).test(t)),
        id = 'exam/' + key,
        n = (s.count[id] = (s.count[id] || 0) + 1)
      // 앞의 아이한테 들은 말은 뒤로 미룬다.
      const fresh = unmetRows(s, 'exam', list),
        said = fresh[(n - 1 + Math.floor(roll(s, id, 0) * fresh.length)) % fresh.length]
      lineRead('exam', said)
      return said
    },
    mood = way === 'up' && (diff >= 4 || gap(up) >= 8) ? 'glad' : way === 'down' && (diff <= -4 || gap(down) <= -8) ? 'sad' : '',
    // 보기로 한 국어와 영어가 둘 다 올랐나
    two = csatOnly(s) && on(s, 'csatTwo') && (rows[0].diff > 0 && rows[2].diff > 0 ? 'twoGlad' : mood === 'sad' && 'twoSad'),
    said = mood && next(two || (csatOnly(s) ? (mood === 'glad' ? 'csatGlad' : 'csatSad') : mood)),
    // 멀어진 집에서는 아이가 먼저 말하지 않는다. 기숙사에 사는 아이는 전화로 말한다.
    tail = !said ? '' : s.신뢰 < 40 ? ` ${dormTerm(s) ? '{아이}한테 전화로 물었더니 한마디만 한다.' : next('cold')} ${said}` : dormTerm(s) ? ` 전화로 {아이}이/가 말했다. ${said}` : ` ${said}`
  return {
    act: 'exam',
    marks: slip.turn,
    text: tell(s, next(way) + tail, {
      시험: slip.name, 평균: now, 지난: diff == null ? now : now - diff, 차: Math.abs(diff ?? 0),
      오른: up.sub, 오른점: up.score, 오른차: gap(up), 내린: down.sub, 내린점: down.score, 내린차: -gap(down),
      최고: top.sub, 최고점: top.score, 최저: low.sub, 최저점: low.score,
    }),
    out: null,
    day: null,
    key: '',
    place: dormTerm(s) ? 'living' : 'desk',
    who: dormTerm(s) ? 'meOnly' : 'child',
    face: mood === 'glad' ? 'proud' : mood === 'sad' ? 'uneasy' : 'home',
    run: dormTerm(s) ? 'phone' : 'rest',
    emote: mood === 'glad' ? '♪' : mood === 'sad' ? '...' : '',
    light: '',
    moved: [],
  }
}
// 글 밑에 붙는 설명이 숫자까지 똑같으면 반년 안에는 다시 안 적는다. 달라진 것이 없는데 또 나오면 고장처럼 보인다.
function sameWhy(s, lines) {
  s.whySaid = (s.whySaid || []).filter(([, turn]) => s.turn - turn < 6)
  for (const l of lines) {
    if (!l.why) continue
    const mark = feedMark({ act: 'why', t: l.why })
    if (s.whySaid.some(([m]) => m === mark)) {
      delete l.why
      delete l.whyTone
      unsaySlide(s, l)
    } else s.whySaid.push([mark, s.turn])
  }
}
const weekNames = ['첫째 주', '둘째 주', '셋째 주', '넷째 주']
// 공부한 저녁은 월말 시간표가 아니라 그 주에 찍힌 표시로 센다.
// 표시의 합을 적기 전의 저장은 월말 시간표를 네 주로 환산한 값임을 함께 알린다.
function studyNights(s) {
  let total = 0, estimated = false
  const count = (row, board, weeks) => {
    if (Number.isInteger(row.studied) && row.studied >= 0 && row.studied <= weeks * 7) total += row.studied
    else if (weeks) {
      estimated = true
      total += (board || []).filter((k) => slotSubject(k) != null && splitSlot(k)[0] !== 'hobby').length * weeks
    }
  }
  for (const h of s.history) count(h, h.board, 4)
  if (s.meter) count(s.meter, s.board, s.meter.weeks)
  return { total, estimated }
}
// 한 주가 저절로 지나간다. 화면은 돌려받은 beat 를 순서대로 보여 주기만 한다.
function weekTick(s) {
  const before = snapshot(s),
    beat = { turn: s.turn, week: s.week, label: stamp(s) + ' ' + weekNames[s.week], month: null, story: null }
  // 수능이 끝난 다음 날부터는 학원 갈 저녁이 없다.
  if (finished(s) && s.board.some((k) => slotSubject(k) != null && splitSlot(k)[0] !== 'hobby'))
    s.board = planBoard(s)
  const passed = passWeek(s, true),
    now = runningCosts(s),
    meter = (s.meter ||= { weeks: 0, studied: 0, ...Object.fromEntries(Object.keys(now).map((k) => [k, 0])) })
  if (meter.studied != null) meter.studied += passed.nights.filter((n) => n.out != null && n.out !== -1).length
  for (const k of Object.keys(now)) meter[k] += now[k]
  meter.weeks++
  if (typeof betWeek === 'function') betWeek(s)
  beat.nights = passed.nights
  beat.power = round(passed.power)
  beat.slips = weekSlips(s)
  beat.lines = weekLines(s, passed.nights)
  // 아이가 보낸 문자. 일감 줄에 넣지 않으므로 날짜가 멈추지 않는다.
  beat.buzz = buzz.week(s)
  // 별 붙인 부탁이 거의 다 됐거나 모자란 달에는 그 사람이 먼저 말한다(asks.js).
  const asked = typeof asks !== 'undefined' && beat.lines.length < 2 ? asks.line(s) : null
  if (asked) beat.lines.push(asked)
  // 다짐 때문에 생긴 일은 할 말이 없는 주에 한 줄로 흐른다.
  const vowed = beat.lines.length || lineGap(s) < 3 ? null : vows.line(s)
  if (vowed) beat.lines.push(vowed)
  // 처음 위험한 선을 넘은 주에는 그 줄 밑에 무슨 뜻인지 적어 준다.
  if (beat.lines.length && !beat.lines.some((l) => l.why)) {
    const why = edgeNote(s, beat.lines)
    if (why) Object.assign(beat.lines.at(-1), why)
  }
  vows.week(s)
  countStreaks(s)
  // 세 달 결과의 그래프에 쓴다. 피곤함과 스트레스를 주마다 적고 열세 주만 남긴다.
  s.trace = [...(s.trace || []), [Math.round(s.피로), Math.round(s.스트레스)]].slice(-13)
  beat.moved = movedSince(s, before)
  s.week++
  if (s.week > 3) {
    if (s.turn >= lastTurn(s)) {
      s.week = 3
      if (!s.queue.some((q) => q.kind === 'end')) s.queue.push({ kind: 'end', week: 3 })
    } else {
      beat.month = closeMonth(s)
      heir.month(s)
    }
  } else backToDorm(s)
  if (beat.slips.marks) {
    // 기숙사에 있는 아이의 시험지는 집에 오는 주에 같이 편다.
    const task = { kind: 'marks', week: dormWeek(s) ? s.week + 1 : s.week, slip: beat.slips.marks }
    if (task.week > s.week) slipIn(s, null, task)
    else s.queue.unshift(task)
    if (s.stops?.length) s.stops[s.stops.length - 1]++
    beat.slips = [...beat.slips]
  }
  affairWeek(s)
  // 그 주의 다른 줄과 월말 셈, 이번 주에 끝난 큰일까지 친 값으로 적는다. 가족 판의 수와 글의 수가 다르면 안 된다.
  for (const l of beat.lines) if (l.slide) slideSettle(s, l)
  sameWhy(s, beat.lines)
  if (absentNow(s) && s.queue.some((q) => q.kind === 'stageday' && q.week <= s.week)) {
    s.queue = s.queue.filter((q) => q.kind !== 'stageday')
    s.flags.stageOff = weekNo(s)
  }
  // 다음 주에 무엇이 기다리는지 보고 나서 고비를 부른다. 그래야 다른 일과 한 주에 겹치지 않는다.
  const crisis = typeof findCrisis === 'function' ? findCrisis(s) : null
  if (crisis) {
    s.queue.unshift({ kind: 'story', id: crisis.id, week: s.week, crisis: true })
    // 고비도 멈춰 선 횟수에 넣는다. 그만큼 다음 달들이 조용해진다.
    if (s.stops?.length) s.stops[s.stops.length - 1]++
    beat.story = crisis.id
  }
  holdBack(s)
  // 고를 일이 몇 주째 없으면 하나를 세운다.
  if (typeof keepPace === 'function') keepPace(s)
  // 자라는 단계는 다른 일이 다 정해진 뒤에 센다. 고비가 온 주에는 미뤄야 한다.
  if (typeof grow !== 'undefined') grow.week(s, beat)
  return beat
}
// 방학이 끝나 아이가 기숙사로 돌아가는 주. 방학 동안 넣은 평일 학원과 가족 저녁은 더 못 한다.
function backToDorm(s) {
  if (!s.board.some((k, d) => dormShut(s, k, d))) return
  s.board = dormSeat(s, s.board)
  // 입학하는 3월에는 바로 계절 화면이 열리니 따로 말하지 않는다.
  if (s.turn === 84) return
  ;(s.papers ||= []).push({
    kind: 'note',
    title: '기숙사로 돌아간 아이',
    text: tell(s, '방학이 끝나서 {아이}이/가 기숙사로 돌아갔다. 평일 저녁에 하던 것은 주말로 옮기거나 기숙사에서 혼자 공부하는 저녁으로 바꿨다.'),
  })
}
const lessonCode = { academy: 1, tutor: 2, live: 3, study: 4, online: 0, self: 0 }
function representPlan(s) {
  const studied = s.board.filter((k) => slotSubject(k) != null && splitSlot(k)[0] !== 'hobby')
  const most = (list) => {
    const n = {}
    for (const x of list) n[x] = (n[x] || 0) + 1
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0]
  }
  const hobby = s.board.find((k) => k.startsWith('hobby:'))
  return {
    lesson: studied.length ? lessonCode[most(studied.map((k) => splitSlot(k)[0]))] : 5,
    subject: studied.length ? +most(studied.map((k) => slotSubject(k))) : s.affinity,
    hobby: hobby ? +splitSlot(hobby)[1] : s.board.includes('family') ? 7 : 0,
    drive: { near: 0, work: 1, info: 2, us: 1 }[s.role],
    intent: 0,
    pace: 1,
  }
}
// 마이너스 통장에는 한도가 있다. 끝까지 차면 비싼 수업부터 카드가 안 긁힌다.
const overdraft = (s) => [3000, 1500, 700][s.family.diff]
// 수업을 다 끊어도 다달이 모자라는 집. 이때는 집안 전체가 정할 일이 찾아온다.
const broke = (s) =>
  s.현금 < -overdraft(s) && !s.sat && !(year(s) === 10 && s.repeatMode === 3) && monthMoney(s, true).net < 0
// 한도를 한참 넘기면 월세가 밀린다. 더 싼 동네가 있는데도 버티면 집주인이 전화를 건다.
// 고3은 이사를 못 간다. 그해에는 집주인도 수능까지 기다려 준다.
const sunk = (s) =>
  s.현금 < -overdraft(s) * 1.5 && year(s) < 9 && towns.some((t) => t[2] < towns[s.area][2])
function cutLessons(s) {
  const names = []
  if (s.현금 >= -overdraft(s)) return names
  // 통장이 막혀 빈 저녁은 부모가 고른 시간표가 아니다. 다음 계절에 물려주지 않는다.
  delete s.flags.ownBoard
  for (let guard = 0; guard < 7 && (!names.length || monthMoney(s, true).net < 0); guard++) {
    const paid = s.board
      .map((k, day) => ({ k, day, cost: acts[splitSlot(k)[0]].paid ? slotCost(s, k) : 0 }))
      .filter((x) => x.cost > 0)
    if (!paid.length) break
    const top = paid.reduce((a, b) => (b.cost > a.cost ? b : a))
    names.push(slotName(s, top.k))
    s.board[top.day] = 'rest'
  }
  return names
}
// 해마다 3월에 두 사람 월급이 2.5퍼센트쯤 오르고, 물가를 따라 생활비도 는다. 남는 돈은 한 해에 3만 원쯤 커진다.
// 크게 느는 것은 승진이다. 형편이 넉넉한 집은 월급도 생활비도 더 많이 오른다.
const RISE = 38,
  MATE_RISE = 24,
  payUps = [
    [13, 8, 17],
    [9, 6, 12],
    [7, 4, 8],
  ]
function payday(s) {
  const [mine, theirs, prices] = payUps[s.family.diff],
    // 희망퇴직을 한 짝은 새로 구한 일의 월급이라 그대로다.
    other = on(s, 'jobless') ? 0 : theirs,
    up = mine + other
  s.salary[0] += mine
  s.salary[1] += other
  s.living += prices
  const ends = [
    '마트에 가면 오른 티도 안 난다.',
    '{짝}과/와 치킨 한 마리를 시켜 먹었다.',
    '월급 명세서를 냉장고에 붙였더니 {아이}이/가 제 용돈도 올려 달라고 한다.',
    '그래도 안 오른 것보다는 낫다.',
  ]
  const left = up - prices
  ;(s.papers ||= []).push({
    kind: 'note',
    title: '올해 월급이 올랐다',
    text: tell(
      s,
      (other ? `내 월급은 ${mine}만 원, {짝} 월급은 ${other}만 원 올랐다. ` : `내 월급이 ${mine}만 원 올랐다. `) +
        `물가도 올라서 생활비가 한 달에 ${prices}만 원 더 든다. ` +
        (on(s, 'separate') ? '' : ends[year(s) % ends.length] + ' ') +
        (left > 0 ? `다달이 ${left}만 원이 더 남는다.` : left < 0 ? `다달이 ${-left}만 원이 덜 남는다.` : '남는 돈은 그대로다.'),
    ),
  })
}
// 내가 ‘돈을 더 번다’를 골라 번 돈. 짝이 번 돈과 둘이 나간 주말 일은 넣지 않는다.
const earnedByMe = (s) => s.costs.내야근 ?? 45 * s.history.filter((h) => h.role === 'work').length
// 사이에 남은 일은 몇 해를 가고, 몸과 마음에 남은 일은 반년쯤 간다.
function wearRoots(s) {
  for (const k of Object.keys((s.root ||= {}))) s.root[k] *= k === '신뢰' || k === '부부' ? 0.985 : 0.74
}
function closeMonth(s) {
  const money = monthMoney(s),
    attended = s.meter?.studied,
    start = s.monthStart ?? s.현금
  s.meter = null
  ;(s.tended ||= { near: START, work: START, info: START, us: START })[s.role] = s.turn
  if (s.spell && soothing(s)) s.spell.care++
  wearRoots(s)
  adjust(s, '현금', money.net)
  s.debt = Math.max(0, s.debt - money.repay)
  s.costs.학비 += money.tuition + money.repeat
  s.costs.이동 += money.rides
  s.costs.여가 += money.play
  // 결말에서 누가 번 돈인지 나눠 말한다. 칸이 없던 예전 저장은 달마다 적어 둔 내 역할로 채운다.
  s.costs.내야근 = earnedByMe(s) + money.side
  s.costs.주말일 = (s.costs.주말일 || 0) + money.weekend
  s.costs.추가소득 += money.side + money.partnerSide + money.weekend
  tickRules(s)
  fundMonth(s, money.fund)
  const effect = {
    off: '짝체력+6',
    work: '짝체력-3 짝신뢰-1',
    study: '정보+1',
    care: '피로-2 짝신뢰+1',
    talk: '스트레스-2 짝신뢰+2',
  }
  applyEffects(s, effect[s.partner.mode])
  if (on(s, 'moonlight')) applyEffects(s, '체력-3 짝체력-3 신뢰-1')
  adjust(s, '정보', infoDrift(s, s.role, s.정보))
  // 승진과 이직은 이야기에서 깃발로 온다. 한 번만 월급에 더한다.
  if (s.flags.raise && !s.flags.raiseDone) {
    s.salary[0] += 22
    s.flags.raiseDone = true
  }
  if (s.flags.raise2 && !s.flags.raise2Done) {
    s.salary[1] += 18
    s.flags.raise2Done = true
  }
  // 승진 발표를 들은 다음 달 월급부터 오른다(stories-r.js 의 r-rise). 따로 살게 돼 발표 장면을 못 본 집도 이듬해 봄에는 오른다.
  if (s.flags.riseWin && !s.flags.riseDone && (['r-rise-win', 'r-rise-late'].some((id) => s.seen[id] === s.turn) || month(s) === 3)) {
    s.salary[0] += RISE
    s.flags.riseDone = true
  }
  // 두 번 떨어지면 승진 대신 월급만 조금 오른다.
  if (s.seen['r-rise-end'] === s.turn && !s.flags.riseDone) {
    s.salary[0] += 12
    s.flags.riseDone = true
  }
  if (s.flags.mateUp && !s.flags.mateUpDone) {
    s.salary[1] += MATE_RISE
    s.flags.mateUpDone = true
  }
  if (s.flags.small && !s.flags.smallDone) {
    s.보증금 = Math.max(0, s.보증금 - 600)
    s.flags.smallDone = true
  }
  for (const key of ['burnout', 'debt', 'separate']) if (on(s, key)) s.flags['past_' + key] = true
  if (s.현금 < 0) s.flags.past_debt = true
  s.plan = representPlan(s)
  const studied = s.board.filter((k) => slotSubject(k) != null && splitSlot(k)[0] !== 'hobby').length,
    rides = outNights(s)
  s.history.push({
    turn: s.turn,
    ...{ lesson: s.plan.lesson, hobby: s.plan.hobby, subject: s.plan.subject },
    net: money.net,
    cash: s.현금,
    change: s.현금 - start,
    tuition: money.tuition + money.repeat,
    ...(attended != null ? { studied: attended } : {}),
    hours: studied * 9 + rides * 3,
    travel: rides * 3,
    driver: rides ? s.plan.drive : -1,
    withMe: s.role === 'near' ? rides * 4 : 0,
    actions: [],
    // 계절을 정한 달만. 옛 기록의 agreed: false 는 거절로 세면 안 된다.
    agreed: s.since?.turn === s.turn && !!s.since.heard,
    ...(s.since?.auto ? { auto: true } : {}),
    ...(s.since?.turn === s.turn && s.since.parentDay ? { parentDay: s.since.parentDay } : {}),
    ...(s.since?.turn === s.turn && s.since.asked ? { asked: s.since.asked, chosen: s.since.chosen } : {}),
    dir: s.dir,
    role: s.role,
    board: [...s.board],
  })
  s.record.push({
    turn: s.turn,
    trust: s.신뢰,
    other: s.다른신뢰,
    stress: s.스트레스,
    diligence: s.성실,
    drive: s.열정,
    bond: s.부부,
    tired: s.피로,
  })
  s.lastPlan = { ...s.plan }
  const cut = cutLessons(s)
  if (cut.length) {
    s.flags.cutNames = [...new Set(cut)].slice(0, 3).join(', ')
    s.count.cut = (s.count.cut || 0) + 1
    // 세 번까지는 장면으로 겪고, 그 뒤로는 알림으로만 알려 준다.
    if ((s.count['h-limit'] || 0) < 3) s.due.push({ turn: s.turn + 1, id: 'h-limit' })
  } else if (broke(s) && s.turn - (s.seen['h-broke'] ?? -9) >= 6)
    s.due.push({ turn: s.turn + 1, id: 'h-broke' })
  vows.month(s)
  if (typeof asks !== 'undefined') asks.month(s)
  if (typeof gifts !== 'undefined') gifts.month(s)
  const closed = { turn: s.turn, stamp: stamp(s), ...money, cash: s.현금, cut }
  s.turn++
  s.week = 0
  if (month(s) === 3) payday(s)
  backToDorm(s)
  if (typeof checkLamps === 'function') checkLamps(s)
  if (typeof checkRung === 'function') checkRung(s)
  checkGrown(s)
  if (typeof closeDeed === 'function') {
    closeLateBet(s)
    closeDeed(s)
    closeOnce(s)
  }
  issueMonth(s)
  if (typeof childChoice === 'function') putChildNight(s)
  return closed
}
// 한 과목이 또래 사이에서 한 칸 올라선 달. 제일 높이 올라가 본 칸을 넘을 때만 센다. 한 달에 하나만 알린다.
function checkGrown(s) {
  // 새 학년마다 그때 자리에서 다시 잰다. 떨어졌다가 도로 올라온 달도 자란 날이다.
  if (!s.best || month(s) === 3) s.best = skills.map((_, k) => standing(s, k).level)
  if (finished(s) || s.grown) return
  const up = skills
    .map((_, k) => ({ sub: k, lv: standing(s, k).level }))
    .filter(({ sub, lv }) => lv > s.best[sub])
  if (!up.length) return
  const { sub, lv } = up.reduce((a, b) => (b.lv > a.lv ? b : a))
  s.best[sub] = lv
  s.grown = { sub, lv }
}
// 자란 날의 줄을 다 본 집에서 쓰는 말
const grewPlain = [
  '{아이}이/가 {과목} 공부를 하면서 콧노래를 불렀다. 요즘 재미가 붙은 것 같다.',
  '{아이}이/가 {과목} 숙제를 저녁 먹기 전에 다 끝내 놨다. 전에는 자정까지 붙들고 있던 거다.',
  '{과목} 선생님이 {아이}이/가 전보다 많이 늘었다고 하셨다. {아이}한테 말해 줬더니 자기도 안다고 한다.',
  '{아이}이/가 {과목}은/는 이제 좀 할 만하다고 한다. 그 말 한마디가 이렇게 반가울 수가 없다.',
]
function grownLine(s) {
  const { sub, lv } = s.grown,
    // 예고와 체고에서는 예체능이라고 하지 않고 실기라고 한다.
    name = sub === 5 && highKind(s) === 'art' ? '실기' : subjectName(sub),
    // 예체능에는 저녁마다 붙드는 숙제가 없고, 기숙사에 사는 아이가 숙제하는 건 못 본다.
    plain = sub === 5 || dormTerm(s) ? grewPlain.filter((t) => !t.includes('숙제')) : grewPlain
  const line = feedLine(s, 'grew', { sub, lv, again: true }) || {
    act: 'grew',
    text: tell(s, plain[((s.count.grewPlain = (s.count.grewPlain || 0) + 1) - 1) % plain.length], { 과목: sub === 5 && name !== '실기' ? ['미술', '음악', '체육'][artOf(s)] : name }),
    out: null,
    day: null,
    key: '',
    place: 'desk',
    who: 'child',
    face: 'proud',
    run: 'write',
    emote: '♪',
    light: '',
    moved: [],
  }
  s.grown = null
  return { ...line, grew: { sub, lv, name, word: standingWords[lv] } }
}
// 계절의 방향
const seasonLabel = (s) => grades[year(s)] + ' ' + seasons[seasonOf(s)]
function weakOrder(s) {
  // 국·수·영을 먼저, 뒤처진 과목일수록 앞으로
  return [0, 1, 2, 3, 4].sort(
    (a, b) =>
      s[skills[a]] - s[skills[b]] + ([1, 2, 0].includes(a) ? -4 : 0) - ([1, 2, 0].includes(b) ? -4 : 0),
  )
}
// 그 표로 세 달을 보내면 다섯 과목이 모두 얼마나 느나. 추천 시간표끼리만 견주려고 가볍게 센다.
function yieldOf(s, plan, dir = 'study') {
  const z = { ...s, flags: { ...s.flags }, week: 0, dir, board: arrangeWeek(plan) },
    five = skills.slice(0, 5)
  for (let i = 0; i < 12; i++) {
    z.turn = s.turn + Math.floor(i / 4)
    passWeek(z, false)
  }
  return sum(five.map((k) => z[k] - s[k]))
}
// 종합반에 다니는 아이의 주말 이틀. 방향에 따라 갈린다.
function repeatWeekend(s, dir) {
  const [a, b] = weakOrder(s),
    play = 'hobby:' + favoriteHobby(s)
  return {
    study: ['academy:' + a, 'self:' + b],
    balance: ['self:' + a, 'family'],
    like: [play, play],
    easy: ['rest', 'family'],
    save: ['self:' + a, 'self:' + b],
  }[dir]
}
const restNights = (board) => board.filter((k) => k === 'rest').length
// 학원비가 밀려 끊긴 저녁을 추천 시간표(plan)에서 모자란 만큼 채운다. 화면(season.js)과 자동 부모(mind.js)가 함께 쓴다.
function refillBoard(s, old, plan) {
  const left = plan.filter((k) => k !== 'rest'),
    take = (i) => (i < 0 ? '' : left.splice(i, 1)[0])
  old.forEach((k) => take(left.indexOf(k)))
  // 이미 배우는 과목보다 빠진 과목을 먼저 넣는다.
  const had = old.map(slotSubject),
    fits = (k, d) => !slotReason(s, k, d, s.board)
  let n = restNights(old) - restNights(plan)
  return old.map((k, d) => {
    if (k !== 'rest' || n < 1) return k
    const at = left.findIndex((x) => fits(x, d) && !had.includes(slotSubject(x))),
      got = take(at < 0 ? left.findIndex((x) => fits(x, d)) : at)
    if (got) n--
    return got || k
  })
}
// 세 달마다 내가 정한 취미가 먼저다(season.js). 안 정한 집은 아이가 바라는 것으로 한다.
const favoriteHobby = (s) =>
  s.hobbyPick || (s.wish && s.wish < 6 ? s.wish : s.temper.social ? 1 : [4, 2, 2, 5][mainTrack(s)])
// 수학, 영어, 국어는 이만큼 앞서 있어도 먼저 넣는다. 늘 이 셋만 넣으면 고3에 사회와 과학만 5등급으로 남는다.
const headStart = [3, 5, 4, 0, 0]
function planBoard(s, dir = s.dir) {
  const st = stage(s),
    weak = weakOrder(s),
    ok = comfort(s),
    hobby = 'hobby:' + favoriteHobby(s),
    free = s.repeatMode === 3 && st === 3
  // 냉장고에 다짐을 붙인 집은 추천부터 그 다짐을 지킨다(vows.js).
  if (highOf(s).dorm && !finished(s)) return vows.board(s, dormBoard(s, dir))
  if (year(s) === 9 && on(s, 'hired')) return jobBoard(dir, hobby)
  if (finished(s)) return ['hobby:1', 'rest', hobby, 'rest', 'family', 'hobby:1', 'family']
  const seat =
    st >= 2 && s.flags.classUntil >= s.turn && s.flags.classSubject != null
      ? 'live:' + s.flags.classSubject
      : ''
  // 더 처진 과목부터 넣는다. 다섯 과목을 한 번씩 넣고 나서야 겹친다.
  // 학원을 하나만 보내는 쉬엄쉬엄에서는 국영수 가운데 그때 가장 처진 과목을 보낸다.
  const need = [0, 1, 2, 3, 4].sort((a, b) => s[skills[a]] - headStart[a] - (s[skills[b]] - headStart[b])),
    order = [...new Set([...(dir === 'easy' ? weak.filter((k) => k < 3) : need), ...weak])],
    sub = (i) => order[i] ?? weak[(i - order.length) % weak.length]
  const lesson = (i) => (s.temper.social || s.현금 < 1500 || i % 2 ? 'academy:' : 'tutor:') + sub(i),
    alone = (i) => 'self:' + sub(i)
  let list
  if (free) {
    list = { study: 6, balance: 5, like: 4, easy: 3, save: 5 }[dir]
    list = [0, 1, 2, 3, 4, 5].slice(0, list).map((i) => 'self:' + [1, 0, 2, 4, 3, 1][i])
    if (dir === 'like') list.push(hobby)
  } else if (dir === 'study') {
    // 힘준다는 카드라 꽉 채운 표부터 내민다. 다만 지친 아이에게는 배우는 것보다 새는 것이 많아서,
    // 골고루 하는 표보다 덜 남겠으면 하루씩 숨을 틔운 표로 내려간다.
    const n = Math.min(5, ok + 1),
      few = (k) => [...Array(k).keys()].map(lesson),
      quiet = [hobby, 'family']
    const tries = [
      [...few(n), alone(n)],
      [...few(n), 'family'],
      [...few(n - 1), alone(n - 1), alone(0), 'family'],
      [...few(n - 1), alone(n - 1), ...quiet],
      [...few(n - 2), alone(n - 2), alone(0), ...quiet],
    ]
    const fair = yieldOf(s, planBoard(s, 'balance'), 'balance'),
      rows = tries.map((plan) => [plan, yieldOf(s, plan)])
    list = (rows.find(([, n]) => n >= fair) || rows.reduce((a, b) => (b[1] > a[1] ? b : a)))[0]
  } else if (dir === 'balance') {
    const n = Math.max(2, ok - 1)
    list = [...Array(n).keys()].map(lesson).concat([alone(n), 'family', hobby])
  } else if (dir === 'like') {
    const love = s.affinity === 5 || mainTrack(s) === 3 ? 5 : s.affinity
    list = ['academy:' + love, lesson(love === 1 ? 1 : 0), hobby, hobby, 'self:' + love, 'family']
  } else if (dir === 'easy') list = [lesson(0), alone(1), hobby, 'family']
  else list = ['online:1', 'online:2', alone(2), alone(3), hobby, 'family']
  const aim = aimBoard(s, dir)
  if (aim.length) list = leanTo(list, aim)
  if (seat && dir === 'study') {
    // 현강에서 듣는 과목은 학원에서 뺀다.
    const twin = list.findIndex((k) => lessonKind(k) && slotSubject(k) === s.flags.classSubject)
    list[twin < 0 ? 0 : twin] = seat
  }
  list = vows.board(s, cheaper(s, list), dir)
  // 학원 대신 인강을 듣는 집은 저녁을 거의 혼자 보낸다. 4일째부터는 친구와 하는 스터디로 돌린다.
  const lonely = () => list.filter((k) => /^(self|online)/.test(k)).length > 3
  for (let i = list.length - 1; !free && i >= 0 && lonely(); i--)
    if (list[i].startsWith('online')) list[i] = 'study:' + splitSlot(list[i])[1]
  return arrangeWeek(list)
}
// 냉장고에 붙은 목표 쪽으로 시간표를 기울인다(highs.js 의 aimBoard). 학원 수와 가족 저녁, 취미는 그대로 두고 무엇을 배우는지만 바꾼다.
function leanTo(list, aim) {
  const calm = list.filter((k) => ['family', 'rest', 'hobby'].includes(splitSlot(k)[0])),
    // 실기처럼 취미가 준비가 되는 목표면 원래 넣던 취미 자리를 그 취미에 준다.
    spare = aim.some((k) => k.startsWith('hobby')) ? calm.filter((k) => !k.startsWith('hobby')) : calm,
    seats = 7 - spare.length,
    lean = []
  let lessons = lessonCount(list)
  for (const [i, k] of [...aim, ...list.filter((k) => !calm.includes(k))].entries()) {
    if (lean.length >= seats || lean.length >= Math.max(aim.length, list.length - spare.length)) break
    if (lessonKind(k) && lessons-- < 1) continue
    // 목표에 두 번 적힌 저녁은 두 번 넣고, 원래 시간표에서는 안 겹치는 것만 데려온다.
    if (i < aim.length || !lean.includes(k)) lean.push(k)
  }
  return [...lean, ...spare]
}
// 기숙사에 사는 아이의 추천 시간표. 평일은 학교 자습실에서 혼자 하거나 친구와 모여 하고, 학원은 토요일에 하나, 일요일에는 셋이 저녁을 먹는다.
function dormBoard(s, dir) {
  const need = [0, 1, 2, 3, 4].sort((a, b) => s[skills[a]] - headStart[a] - (s[skills[b]] - headStart[b])),
    hobby = 'hobby:' + favoriteHobby(s),
    love = s.affinity === 5 || mainTrack(s) === 3 ? 5 : s.affinity,
    seat = s.flags.classUntil >= s.turn && s.flags.classSubject != null ? 'live:' + s.flags.classSubject : ''
  // 친구들과 모여 하는 공부는 한 저녁만 넣는다. 혼자 하는 것보다 더 남는다.
  const nights = ['self:' + need[0], 'self:' + need[1], 'study:' + need[0], 'self:' + need[2], 'self:' + need[3]]
  const [week, sat, sun] = {
    study: [nights, seat || 'academy:' + need[0], 'academy:' + need[1]],
    balance: [[...nights.slice(0, 4), hobby], 'academy:' + need[0], 'family'],
    like: [['self:' + love, nights[0], love < 5 ? 'study:' + love : nights[2], hobby, hobby], 'academy:' + love, 'family'],
    easy: [[nights[0], nights[1], hobby, 'rest', 'rest'], 'rest', 'family'],
    save: [[...nights.slice(0, 4), hobby], 'online:' + need[0], 'family'],
  }[dir] || [[...nights.slice(0, 4), hobby], 'rest', 'family']
  return cheaper(s, [...week, sat, sun])
}
// 회사에 뽑힌 고3의 추천 시간표. 대학 갈 공부가 끝나서 학원은 안 보낸다. 저녁에 책을 펴는 날은 회사에서 쓸 것을 본다.
const jobBoard = (dir, hobby) =>
  ({
    study: ['self:4', 'rest', 'self:4', hobby, 'self:1', 'hobby:1', 'family'],
    balance: ['self:4', 'rest', hobby, 'rest', 'family', 'hobby:1', 'family'],
    like: [hobby, 'rest', hobby, 'rest', 'hobby:1', hobby, 'family'],
    easy: ['rest', 'rest', hobby, 'rest', 'rest', 'hobby:1', 'family'],
    save: ['self:4', 'rest', hobby, 'rest', 'family', 'rest', 'family'],
  })[dir] || ['rest', 'rest', hobby, 'rest', 'family', 'hobby:1', 'family']
// 돈이 모자라면 학원부터 인강으로 바꾼다. 빠듯한 집은 반년 뒤에 300만 원이 남게 잡고, 명절과 보험료처럼 해마다 나가는 돈도 달마다 나눠서 셈한다.
// 그 돈을 빼먹으면 추천한 시간표대로만 보내도 여덟 해의 절반을 마이너스 통장으로 산다.
function cheaper(s, plan) {
  const list = [...plan],
    tight = s.family.diff === 2,
    floor = tight ? 300 : -150,
    bills = tight ? yearlyShare : 0
  while (
    list.some((k) => acts[splitSlot(k)[0]].paid) &&
    s.현금 + 6 * (monthMoney({ ...s, board: list }, true).net - bills) < floor
  ) {
    const i = list.findLastIndex((k) => acts[splitSlot(k)[0]].paid)
    list[i] = 'online:' + splitSlot(list[i])[1]
  }
  return list
}
// 힘든 저녁이 붙지 않게 요일에 놓는다. 현강은 주말, 가족 저녁은 일요일이다.
function arrangeWeek(list) {
  const days = Array(7).fill(null),
    order = [0, 2, 4, 1, 3, 5, 6]
  const rest = list.slice(0, 7)
  const take = (test, seats) => {
    for (const day of seats) {
      const i = rest.findIndex(test)
      if (i < 0) return
      if (days[day] == null) days[day] = rest.splice(i, 1)[0]
    }
  }
  take((k) => k.startsWith('live'), [5, 6])
  take((k) => k === 'family', [6, 5, 4])
  take((k) => lessonKind(k), order)
  take(() => true, [1, 3, 5, 0, 2, 4, 6])
  return days.map((k) => k || 'rest')
}
// '+academy:1' '-academy' '-academy:2' 'rest'. 이야기의 선택이 실제 저녁을 바꾼다.
// 글에 요일이 적힌 보기(boardDay)는 '+academy:2@0'처럼 요일이 붙어 온다(0 월 ~ 6 일). 그날 하던 일은 비우려던 요일로 옮긴다.
function changeBoard(s, ops, reserved = null) {
  const said = []
  for (const op of String(ops || '')
    .split(/\s+/)
    .filter(Boolean)) {
    if (op === 'rest') {
      let hard = -1
      s.board.forEach((k, i) => {
        if (acts[splitSlot(k)[0]].load > 0 && (hard < 0 || slotLoad(s, k) > slotLoad(s, s.board[hard])))
          hard = i
      })
      if (hard >= 0) {
        said.push(weekdays[hard] + '요일 ' + slotName(s, s.board[hard]) + ' 대신 쉬어요')
        s.board[hard] = 'rest'
      }
    } else if (op[0] === '-') {
      const what = op.slice(1),
        i = s.board.findLastIndex((k) => k === what || k.split(':')[0] === what)
      if (i >= 0) {
        said.push(weekdays[i] + '요일 ' + slotName(s, s.board[i]) + '을/를 그만둬요')
        s.board[i] = 'rest'
      }
    } else if (op[0] === '+') {
      const [what, on] = op.slice(1).split('@')
      let key = what
      if (['academy', 'tutor', 'live', 'study', 'online', 'self'].includes(key)) key += ':' + weakOrder(s)[0]
      if (key === 'hobby') key += ':' + favoriteHobby(s)
      if (key.startsWith('live') && !(s.flags.classUntil >= s.turn)) s.flags.classUntil = s.turn + 5
      const easy = ['rest', 'self', 'online', 'hobby', 'study', 'family', 'academy', 'tutor', 'live']
      const days = [...s.board.keys()]
        .filter((d) => !reserved?.has(d) && (!key.startsWith('live') || d > 4))
        .filter((d) => !slotReason(s, key, d))
        .sort((a, b) => easy.indexOf(splitSlot(s.board[a])[0]) - easy.indexOf(splitSlot(s.board[b])[0]))
      if (days.length && !slotReason(s, key, days[0])) {
        const free = days[0],
          day = on == null || s.board[+on] === key || slotReason(s, key, +on) ? free : +on,
          was = s.board[day]
        // 그날 하던 것이 제일 비우기 쉬운 저녁이면 그 자리에 바로 넣고, 아니면 자리를 맞바꾼다.
        const move = day !== free && easy.indexOf(splitSlot(was)[0]) > easy.indexOf(splitSlot(s.board[free])[0])
        if (move) s.board[free] = was
        s.board[day] = key
        said.push(weekdays[day] + '요일 저녁에 ' + slotName(s, key) + '이/가 생겼어요')
        if (move) said.push(weekdays[day] + '요일 ' + slotName(s, was) + '은/는 ' + weekdays[free] + '요일로 옮겼어요')
      }
    }
  }
  return said.map((line) => fixParticles(line))
}
// 이름표 없이 낱말에 바로 붙은 '을/를' 꼴을 풀어 준다.
const fixParticles = (line) =>
  String(line).replace(
    /([가-힣]+)(을\/를|이\/가|은\/는|과\/와|으로\/로)/g,
    (_, word, pair) => word + particle(word, pair),
  )
// 아이가 이번 계절에 바라는 것. 늘 공부에 좋은 쪽은 아니고, 늘 틀린 말도 아니다.
function wantedDir(s) {
  // 힘든 철에는 저한테 필요한 것을 아이가 먼저 말한다.
  const heavy = spellOf(s)
  if (heavy?.who === 'child') return heavy.help.dir[0]
  if (s.피로 >= 58 || s.스트레스 >= 60) return 'easy'
  const y = year(s),
    pool = ['like', 'like', 'like', 'balance', 'balance']
  if (s.피로 >= 44) pool.push('easy', 'easy')
  if (s.temper.competitive && s.열정 >= 64) pool.push('study')
  if (y >= 7 && s.열정 >= 58) pool.push('study')
  if (y >= 9) pool.push('study', 'study')
  if (s.현금 < 250 && y >= 5) pool.push('save')
  return pickOne(s, 'wishDir', pool)
}
const talkBase = (kind) => (typeof seasonTalk === 'undefined' ? [] : seasonTalk[kind] || [])
const talkMore = (kind) => (typeof moreTalk === 'undefined' ? [] : moreTalk[kind] || [])
const talkLines = (kind) => [...talkBase(kind), ...talkMore(kind)]
// 저장에 적어 두는 이름표. once.js 에 더한 말은 x 를 붙여, 앞 표에 줄이 늘어도 번호가 밀리지 않는다.
function talkId(kind, row) {
  const at = talkBase(kind).indexOf(row)
  return kind + (at < 0 ? 'x' + talkMore(kind).indexOf(row) : at)
}
// 한 번 한 말은 다른 말이 떨어질 때까지 다시 하지 않는다. 보기만 해서는 아무것도 바뀌지 않고, 계절을 정할 때 remember 가 적어 둔다.
function freshLine(s, kind, list) {
  const when = (r) => s.said?.[talkId(kind, r)] ?? -1,
    now = list.find((r) => when(r) === s.turn)
  if (now || !list.length) return now || null
  const oldest = Math.min(...list.map(when))
  return pickOne(
    s,
    'talk/' + kind,
    list.filter((r) => when(r) === oldest),
  )
}
const talkRow = (s, kind, test) =>
  freshLine(
    s,
    kind,
    talkLines(kind).filter((r) => (!r.st || r.st.includes(stage(s))) && test(r) && (!r.if || r.if(s))),
  )
const openRow = (s) => talkRow(s, 'open', (r) => r.season === seasonOf(s))
// 취미를 콕 집어 말하는 줄(hobby)은 이번 달에 하고 싶은 취미(wish)와 같을 때만 한다. 말로는 로봇인데 취미 칸에는 친구 얼굴이 붙으면 안 된다.
const wishRow = (s) => talkRow(s, 'wish', (r) => r.dir === s.wishDir && (!r.hobby || !s.wish || r.hobby.includes(s.wish)))
function remember(s, kind, row) {
  if (row) (s.said ||= {})[talkId(kind, row)] = s.turn
  return row
}
// 이번 계절에 내밀 방향 다섯 장. 한정 카드가 한두 장 있으면 지금 가장 덜 필요한 카드가 그만큼 자리를 내준다.
// 자리를 내준 카드는 한정 카드의 instead 에 적어, 화면이 말없이 지우지 않게 한다.
function seasonDirs(s) {
  const rows = Object.entries(childDirs).map(([key, d]) => {
    const board = planBoard(s, key)
    return { key, ...d, board, wished: key === s.wishDir, ...forecast(s, { dir: key, board }) }
  })
  // 가운데에 놓아야 휴대폰에서도 어느 카드를 보고 있든 옆에 걸려 보인다. 두 장이면 여느 카드 사이에 하나씩 끼운다.
  const gone = [],
    cards = (typeof onceOffers === 'function' ? onceOffers(s) : []).map((only, i) => {
      const { base, bad } = only,
        board = onceBoard(s, only),
        seat = onceSeat(s, rows, gone),
        [name, line, good] = ['name', 'line', 'good'].map((part) => tell(s, onceSay(s, only, part)))
      gone.push(seat)
      return {
        ...{ key: i ? 'once' + (i + 1) : 'once', only, base, name, line, good, bad, board, wished: false },
        instead: { key: seat, name: childDirs[seat].name },
        ...forecast(s, { dir: base, board, ...onceWith(s, only.key) }),
      }
    })
  const list = rows.filter((r) => !gone.includes(r.key))
  if (cards.length > 1) list.splice(1, 0, cards[0], list.splice(1, 1)[0], cards[1])
  else list.splice(2, 0, ...cards)
  return list
}
const needsSeason = (s) =>
  s.turn % 3 === 0 && s.seasonAt !== s.turn && !finished(s) && !(year(s) >= 9 && month(s) === 12 && !on(s, 'hired'))
// 계절을 여는 화면에 필요한 모든 것
function openSeason(s) {
  const money = monthMoney(s)
  return {
    label: seasonLabel(s),
    season: seasonOf(s),
    open: affairTalk(s, 'season') || tell(s, spellTalk(s) || openRow(s)?.t || '새 계절이다.'),
    spell: spellNote(s),
    troubles: troublesOf(s),
    wish: {
      dir: s.wishDir,
      text: tell(
        s,
        wishRow(s)?.t ||
          '“이번에는 ' +
            {
              study: '진짜 공부해 볼게.',
              balance: '지금처럼 하면 좋겠어.',
              like: '내가 좋아하는 거 더 하고 싶어.',
              easy: '조금만 쉬면 안 돼?',
              save: '학원 하나는 안 다녀도 돼.',
            }[s.wishDir] +
            '”',
      ),
    },
    report: s.since ? seasonReport(s) : null,
    dirs: seasonDirs(s),
    // since: 그 일을 못 챙긴 지 몇 달째인가
    roles: Object.entries(meRoles).map(([key, d]) => ({
      key,
      ...d,
      now: key === s.role,
      since: putOff(s, key),
    })),
    now: { dir: s.dir, role: s.role, board: [...s.board] },
    money,
  }
}
// 방향을 정한 그 자리에서 아이 마음이 움직이는 만큼. 화면이 미리 보여 주는 어림도 이 셈을 쓴다.
// once 는 이번 계절에만 고르는 카드의 이름이다. 아이가 반기는 카드면 바라던 것을 들어준 것과 같다.
function seasonHeart(s, { dir = s.dir, board, once = '' } = {}) {
  const only = once && typeof onceOf === 'function' ? onceOf(once) : null,
    plan = only ? onceBoard(s, only) : planBoard(s, dir),
    lessons = lessonCount(board?.length === 7 ? board : plan),
    // 이름만 아이가 바란 방향이고 학원은 더 늘었으면 들어준 게 아니다.
    heard = (only ? onceGlad(s, only) : dir === s.wishDir) && lessons <= lessonCount(plan) + 1,
    full = Math.max(0, lessons - comfort(s) - 1),
    toll = full && full + 1
  // 부탁을 한 번 넘긴 것은 그냥 지나간다. 같은 부탁을 연달아 두 번 넘기면 그때 크게 서운해한다(s.passedWish).
  const twice = !heard && s.passedWish === s.wishDir,
    [will, trust, stress] = heard ? [6, 2, 0] : twice ? [-9, -8, 6] : [0, 0, 0]
  const fx = Object.entries({ 의욕: will, 신뢰: trust - toll, 스트레스: stress + toll })
    .filter(([, n]) => n)
    .map(([k, n]) => k + (n > 0 ? '+' : '') + n)
    .join(' ')
  return { heard, full, fx, twice }
}
// 세 달에 한 과목이 몇 점씩 느나
const paceOf = (f) => mean(f.growth.slice(0, 5))
// 다시 정하기. 정하기 바로 전의 집을 통째로 줄에 선 일(item)에 넣어 둔다. 그 일이 끝나 줄에서 빠지면 함께 없어진다.
function holdSeason(s, item, pick) {
  Object.assign(item, { read: true, pick })
  const undo = structuredClone(s)
  Object.assign(item, { settled: true, undo })
}
function undoSeason(s, item) {
  const { undo } = item
  if (!undo) return false
  for (const k of Object.keys(s)) delete s[k]
  Object.assign(s, undo)
  return true
}
// 방향은 아이가 바란 대로인데 학원이 많을 때 아이가 하는 말. 지난 계절보다 학원이 는 집, 그대로인 집, 준 집이 다르다.
// 한 번 한 말은 그 판에서 다시 안 한다. 다 했으면 제일 오래전에 한 말부터 한다. s.flags.hollow 에 [말의 이름]을 적는다. 옛 저장에는 없다.
const hollowWords = {
  up: ['“말로만 들어준 거잖아. 학원은 더 늘었는데.”', '“들어준다며. 근데 왜 가는 데가 더 많아졌어?”', '“이름만 내 거고 시간표는 {나} 거네.”', '“해 준다고 해 놓고 학원을 더 넣으면 어떡해.”'],
  same: ['“말로만 들어준 거잖아. 학원은 그대로인데.”', '“그럼 뭐가 바뀐 거야? 가는 데는 똑같은데.”', '“좋다고 해 놓고 학원은 하나도 안 뺐네.”', '“지난번이랑 똑같이 다니라는 거잖아.”'],
  down: ['“줄기는 줄었네. 그래도 아직 많아.”', '“이거 빼 준 게 들어준 거야? 아직 이만큼 남았는데.”', '“조금 뺐다고 들어준 건 아니잖아.”'],
}
function hollowWord(s, more) {
  const kind = more > 0 ? 'up' : more < 0 ? 'down' : 'same',
    used = (s.flags.hollow ||= []),
    rank = (i) => used.lastIndexOf(kind + i),
    i = hollowWords[kind].map((_, n) => n).sort((a, b) => rank(a) - rank(b) || a - b)[0]
  used.push(kind + i)
  return tell(s, hollowWords[kind][i])
}
function setSeason(s, choice = {}) {
  remember(s, 'open', openRow(s))
  remember(s, 'wish', wishRow(s))
  if (s.since) {
    const { row, fit } = lookBack(s)
    remember(s, 'review', row)
    if (fit) s.known[fit.key] = fit.good ? 1 : -1
  }
  const offers = typeof onceOffers === 'function' ? onceOffers(s) : [],
    only = offers.find((c) => c.key === choice.once) || null,
    night = childNight(s)
  s.dir = only ? only.base : childDirs[choice.dir] ? choice.dir : s.dir
  takeRole(s, choice.role)
  const plan = only ? onceBoard(s, only) : planBoard(s, s.dir),
    hadLessons = lessonCount(s.board || [])
  s.board = allowed(s, choice.board?.length === 7 ? choice.board : plan)
  if (night) {
    s.board[night.day] = night.key
    s.flags.childKey = night.key
  }
  if (choice.hobby) s.hobbyPick = choice.hobby
  // 아이가 지금 제일 하고 싶어 하는 취미를 시켜 준 계절
  const wished = choice.hobby && choice.hobby === s.wish && s.board.includes('hobby:' + s.wish)
  // 첫봄 화면에서 직접 들은 말만 잇는다. 다시 정하면 holdSeason이 이 말도 함께 되돌린다.
  const first = wished && choice.idea && gifts.idea(s, choice.hobby)
  const promised = first && first.ask === choice.idea
  if (promised) s.flags.springIdea = first.ask
  s.seasonAt = s.turn
  // 마음이 움직이는 것과 카드값이 나가는 것까지 이 계절의 일로 친다.
  const before = snapshot(s),
    { heard, full, fx, twice } = seasonHeart(s, { dir: s.dir, board: s.board, once: only?.key }),
    spent = offers.length ? settleOnce(s, only?.key, offers, choice.hid) : null
  s.pace = paceOf(forecast(s))
  // 고른 한 번만 반영한다. 지난 계절 그대로 두기나 자동으로 넘기는 판에는 넣지 않는다.
  const day = s.since?.turn !== s.turn && !moments.delegated() && parentDays.get(s, choice.role, choice.parentDay),
    moved = joinedMoves(spent?.moved || [], applyEffects(s, fx), wished ? applyEffects(s, '의욕+3') : [], day ? parentDays.take(s, day) : []),
    mine = swapsOf(s, plan, choice.mine)
  s.since = {
    ...before, turn: s.turn, ...(mine.length ? { mine } : {}),
    ...(day ? { parentDay: day.key } : {}),
    ...(moments.delegated() ? { auto: true } : {}),
    ...(!only && Object.hasOwn(childDirs, s.wishDir) ? { asked: s.wishDir, chosen: s.dir, heard } : {}),
  }
  s.unheard = heard ? 0 : s.unheard + 1
  s.heardRow = heard ? (s.heardRow || 0) + 1 : 0
  s.passedWish = heard || twice ? '' : s.wishDir
  vows.look(s)
  if (heard) s.pledges++
  if (choice.keep) s.flags.keepUntil = s.turn + 11
  else s.flags.keepUntil = undefined
  const child = twice
    ? forks.hurt(s, true)
    : only
    ? tell(s, only.child)
    : heard && promised
    ? tell(s, '“' + first.reply + '”')
    : heard
    ? tell(
        s,
        remember(
          s,
          'yes',
          talkRow(s, 'yes', (r) => r.dir === s.dir),
        )?.t || '“진짜? 약속했다.”',
      )
    : s.dir === s.wishDir
      ? hollowWord(s, lessonCount(s.board) - hadLessons)
      : full && lessonCount(s.board) === 7
        ? ['“나 그럼 언제 놀아? …아, 안 노는 거구나.”', '“쉬는 날이 하루도 없네. 나 언제 쉬어?”', '“이거 다 다니면 학원 숙제는 언제 해?”', '“알았어. 다 하면 되잖아. 다 하면.”', '“주말도 없어? 그럼 나 머리는 언제 잘라?”', '“이렇게 써 놓으니까 진짜 많다. 이걸 내가 다 해?”'][Math.floor(s.turn / 3) % 6]
        : tell(
            s,
            remember(
              s,
              'no',
              talkRow(s, 'no', (r) => r.dir === s.dir),
            )?.t || '“…알았어. 어차피 정해 놓고 물어본 거잖아.”',
          )
  // 하루만 할 일을 고른 계절에는 짝이 그 얘기를 한다. 그 일에 할 말을 다 했으면 여느 계절처럼 대답한다.
  const dayWord = day && (!on(s, 'separate') || day.role === 'us') ? parentDays.answer(s, day) : '',
    partner = dayWord ? null : remember(
      s,
      'partner',
      talkRow(s, 'partner', (r) => r.role === s.role),
    )
  // 바라던 것을 들어준 계절에는 아이가 조건을 하나 걸기도 한다. 화면이 받아 주거나 거절한다.
  const offer = heard && !only && typeof betOffer === 'function' ? betOffer(s) : null
  if (offer && choice.bet != null) answerBet(s, offer, !!choice.bet)
  dropByBoard(s)
  return {
    ...{ heard, twice, moved, child, offer, only: only?.key || '' },
    partner: tell(s, dayWord || partner?.t || '“그래, 그렇게 해 보자.”'),
  }
}
// 같은 수치가 두 번 움직였으면 하나로 더해서 보여 준다.
function joinedMoves(...lists) {
  const all = {}
  for (const [k, n] of lists.flat()) all[k] = round((all[k] || 0) + n)
  return Object.entries(all).filter(([, n]) => n)
}
// 약속을 지킨 아이가 스스로 정해 둔 저녁 한 칸. 그 계절 동안은 부모가 바꾸지 못한다.
function childNight(s) {
  const at = s.flags.childPicks
  if (at == null || finished(s) || s.repeatMode === 3 || typeof childChoice !== 'function') return null
  if (at === s.turn && s.seasonAt !== s.turn) return { day: childDay, key: childChoice(s) }
  return at === s.seasonAt && s.flags.childKey ? { day: childDay, key: s.flags.childKey } : null
}
// 1년을 통째로 맡긴 집에서는 계절 화면이 열리지 않는다. 그래도 아이가 고른 저녁은 시간표에 들어간다.
function putChildNight(s) {
  if (s.flags.childPicks !== s.turn || s.seasonAt !== s.turn || finished(s) || s.repeatMode === 3) return
  s.flags.childKey = childChoice(s)
  s.board[childDay] = s.flags.childKey
  ;(s.papers ||= []).push({
    kind: 'note',
    title: tell(s, '토요일은 {아이}이/가 정했다'),
    text: tell(s, '{아이}이/가 약속을 지켜서 받은 상이다. 토요일 저녁은 ' + slotName(s, s.flags.childKey) + '. 바꾸기 없기.'),
  })
}
// 계절 중간에 저녁이나 내 일을 바꾼다. 말없이 학원을 늘리면 아이가 안다.
function changeCourse(s, choice = {}) {
  const before = lessonCount(s.board)
  takeRole(s, choice.role)
  if (choice.board?.length === 7) s.board = allowed(s, choice.board)
  const night = childNight(s)
  if (night) s.board[night.day] = night.key
  if (childDirs[choice.dir]) s.dir = choice.dir
  const more = lessonCount(s.board) - before
  const moved = applyEffects(s, courseToll(s, more))
  if (more < 0) s.flags.eased = s.turn
  vows.look(s)
  dropByBoard(s)
  return { moved, more }
}
// 학원을 다 끊은 이야기는 달 첫머리에 줄을 선다. 방금 학원을 도로 넣었으면 그 이야기는 거짓말이 되니 뺀다. 학원이 있어야 하는 이야기도 마찬가지다.
function dropByBoard(s) {
  s.queue = s.queue.filter((q) => {
    const e = q.kind === 'story' && !q.affair && !q.crisis && storyOf(q.id)
    return !e || !/lessonsOf|has\(s/.test(String(e.if || '')) || fits(s, e)
  })
}
// 학원을 뺐다 넣었다 해도 마음이 놓이는 것은 한 달에 한 번이다.
const courseToll = (s, more) =>
  more > 0
    ? `신뢰-${Math.min(4, 1 + more)} 스트레스+${Math.min(4, 1 + more)}`
    : more < 0 && s.flags.eased !== s.turn
      ? '스트레스-' + Math.min(3, 1 - more)
      : ''
// 지난 세 달을 되짚는다. 한 계절을 겪으면 무엇이 잘 맞는지 드러난다.
function lookBack(s) {
  const d = {
    피로: round(s.피로 - s.since.피로),
    스트레스: round(s.스트레스 - s.since.스트레스),
    신뢰: round(s.신뢰 - s.since.신뢰),
    의욕: round(s.열정 - s.since.열정),
    부부: round(s.부부 - s.since.부부),
    현금: Math.round(s.현금 - s.since.현금),
    과목합: round(sum(skills.map((k) => s[k] - s.since[k]))),
  }
  const type = ['academy', 'tutor', 'study', 'self', 'online', 'live'].find(
    (type) =>
      !s.known['fit:' + type] &&
      s.history.slice(-3).filter((h) => h.board?.some((k) => k.startsWith(type))).length >= 2,
  )
  return {
    d,
    row: freshLine(
      s,
      'review',
      talkLines('review').filter((r) => !r.if || r.if(s, d)),
    ),
    fit: type ? { key: 'fit:' + type, type, good: fitOf(s, type) >= 1.03 } : null,
  }
}
// 내 손으로 바꾼 저녁 하나하나를, 추천한 저녁 그대로 뒀을 때와 견준다. 세 달을 두 번 어림해 그 차이만 적는다.
// 세 달 동안 변한 것을 통째로 그 저녁 탓으로 돌리면, 놀게 해서 지쳤다는 엉뚱한 말이 된다.
function swapsOf(s, plan, mine) {
  const end = forecast(s, { board: s.board })
  // 견줄 것은 화면에 놓여 있던 저녁(was)이다. 다니던 시간표를 이어 가는 계절에는 새로 짠 추천과 다르다.
  return (mine || [])
    .map((m) => ({ ...m, was: m.was || plan[m.day] }))
    .filter(({ day, key, was }) => s.board[day] === key && was && was !== key)
    .map(({ day, key, was }) => {
      const board = s.board.map((k, d) => (d === day ? was : k)),
        rest = forecast(s, { board }),
        subs = [...new Set([key, was].filter((k) => !k.startsWith('hobby')).map(slotSubject))]
      const by = { 피로: end.after.피로 - rest.after.피로, 스트레스: end.after.스트레스 - rest.after.스트레스 }
      for (const i of subs) if (i != null) by[skills[i]] = round(end.growth[i] - rest.growth[i])
      return { day, key, was, by }
    })
}
// 여럿을 바꿨으면 가장 크게 달라진 저녁 하나만 말한다. 달라진 것이 작으면 아무 말도 하지 않는다.
function myEvening(s) {
  const than = '그대로 뒀을 때보다 '
  // unit: 점수에만 붙는 ‘점’. 그대로 뒀으면 거꾸로 움직였을 때는 더, 덜이 아니라 견준 말로 적는다.
  const words = (k, n, unit) => {
    const move = s[k] - s.since[k],
      up = move >= 0,
      size = Math.round(Math.abs(n)) + unit + '쯤 '
    if (up !== move - n >= 0) return than + size + (n > 0 ? '높다' : '낮다')
    return size + side(k, n, up)
  }
  const side = (k, n, up) => {
    if (!skills.includes(k)) return n > 0 ? (up ? '더 쌓였다' : '덜 풀렸다') : up ? '덜 쌓였다' : '더 풀렸다'
    return n > 0 ? (up ? '더 올랐다' : '덜 떨어졌다') : up ? '덜 올랐다' : '더 떨어졌다'
  }
  const tales = (s.since.mine || [])
    .filter(({ day, key, by }) => by && s.board[day] === key)
    .map(({ day, key, was, by }) => {
      const list = Object.entries(by)
        .map(([k, n]) => {
          const skill = skills.includes(k),
            size = Math.round(Math.abs(n)),
            name = skill ? subjectName(skills.indexOf(k)) + ' 점수' : { 피로: '피곤함', 스트레스: '스트레스' }[k]
          return { good: skill ? n > 0 : n < 0, big: skill ? size : size / 3, name, text: words(k, n, skill ? '점' : '') }
        })
        .filter((r) => r.big >= 1)
        .sort((a, b) => b.big - a.big)
      if (!list.length) return null
      const [first] = list,
        // 얻은 것과 잃은 것이 함께 있으면 둘 다 말한다.
        other = list.find((r) => r.good !== first.good),
        did = key === 'rest' ? '쉬게 했더니' : fixParticles(slotName(s, key) + '을/를 넣었더니')
      const text =
        `${weekdays[day]}요일에 ${slotName(s, was)} 대신 ${did} ${first.name}${particle(first.name, '이/가')} ${first.text}.` +
        (other ? ` ${other.name}${particle(other.name, '은/는')} ${first.text.startsWith(than) ? other.text.replace(than, '') : other.text}.` : '')
      return { n: first.big, text }
    })
    .filter(Boolean)
  return tales.length ? tales.reduce((a, b) => (b.n > a.n ? b : a)).text : ''
}
function seasonReport(s) {
  const { d, row, fit } = lookBack(s),
    grown = skills.map((k, i) => [i, round(s[k] - s.since[k])]).sort((a, b) => b[1] - a[1])
  return {
    ...d,
    // 그동안 낸 학원비와 다섯 과목이 모두 합쳐 오른 점수
    paid: Math.round(sum(s.history.filter((h) => h.turn >= s.since.turn).map((h) => h.tuition))),
    five: round(sum(skills.slice(0, 5).map((k) => s[k] - s.since[k]))),
    best: grown[0],
    worst: grown.at(-1),
    text: row ? tell(s, row.t) : '',
    mine: myEvening(s),
    deed: typeof deedLine === 'function' ? deedLine(s) : null,
    fit: fit && {
      ...fit,
      text: tell(
        s,
        '공부 방법으로는 ' +
          fixParticles(acts[fit.type].name + '이/가 ') +
          (fit.good ? '잘 맞는다.' : '잘 안 맞는 것 같다.'),
      ),
    },
  }
}
// 이사
function relocation(s, index, loan = false) {
  const to = towns[index],
    cost = nearby(s.area, index) ? 180 : 260,
    // 돌려받은 보증금으로 남은 대출부터 갚고, 모자라면 새로 빌린다.
    repaid = s.debt
  const balance = s.현금 + s.보증금 - repaid - to[1] - cost
  // 집을 비워 줘야 하는 달에는 모자라는 만큼을 할부로 나눠 갚게 해 준다. 대신 월세가 더 싼 곳만 된다.
  const must = on(s, 'evict')
  const room = must ? Infinity : Math.min(2600, Math.floor(to[1] * 0.65))
  const draw = loan ? Math.max(0, Math.min(room, 200 - balance)) : 0
  return {
    index,
    cost,
    repaid,
    draw,
    after: balance + draw,
    interest: Math.ceil(draw * 0.004),
    debt: draw,
    monthly: to[2] - housingCost(s),
    eligible:
      s.area !== index &&
      balance + draw >= 0 &&
      s.flags.moved !== s.turn &&
      (!must || to[2] < towns[s.area][2]),
  }
}
function relocate(s, index, loan) {
  const q = relocation(s, index, loan)
  if (!q.eligible) return false
  // 이사하면 단짝 이름이 바뀐다. 못 지키게 된 약속의 글은 그 전에 적어 둔다.
  const dropped = dropRules(s, 'town')
  leaveTown(s)
  // 회사가 있는 권역을 벗어난 집인지 적어 둔다. 직장 이야기와 줄(crises.js h-far-office, feed-home.js 끝)이 본다.
  s.flags.office ??= s.area
  if (nearby(s.flags.office, index)) delete s.flags.movedFar
  else s.flags.movedFar = s.turn
  s.debt = q.debt
  s.현금 = q.after
  s.area = index
  s.보증금 = towns[index][1]
  delete s.flags.lent
  delete s.flags.small
  delete s.flags.smallDone
  delete s.flags.rentCut
  // 보증금 대신 2년간 더 내는 월세는 전 집주인과 한 약속이다.
  delete s.flags.bump
  delete s.flags.bumpBy
  const was = s.schoolArea
  afterRelocation(s, index)
  // 초등과 중학교는 이사하면 전학이다. 고등학교는 먼 도시로 갈 때만 옮긴다.
  if (stage(s) < 2 || s.schoolArea !== was) {
    changeSchool(s)
    affairMoved(s)
  }
  applyEffects(s, '친구-9 피로+6 짝체력-8 체력-6')
  Object.assign(
    note(
      s,
      towns[index][0] + '에서 맞은 첫날',
      '이사비로 ' + q.cost + '만 원이 들었다. 짐이 덜 풀린 거실에서 짜장면을 시켜 먹었다.',
      'moving',
      true,
    ),
    { who: on(s, 'separate') ? 'me' : 'family', face: 'home' },
  )
  // 옛 동네에서 벌어지던 일은 두고 온다. 뒷이야기를 기다리던 사람에게는 그렇다고 말해 준다.
  // 집을 보러 왔던 이웃과 고치던 옛집 방문은 새 주소까지 따라올 수 없다. 전화 약속과 새 집에서 고친 방문의 뒷이야기는 남긴다.
  const left = [...s.queue, ...s.due].filter((d) => d.id && storyOf(d.id) && (['z-moved-neighbor', 'b-hinge'].includes(d.id) || !fits(s, storyOf(d.id))))
  s.queue = s.queue.filter((d) => !left.includes(d))
  s.due = s.due.filter((d) => !left.includes(d))
  const told = yarnMoved(s),
    cut = left.find((d) => d.from && d.id !== 'b-hinge') || (told && { from: told })
  if (cut)
    (s.papers ||= []).push({
      kind: 'note',
      title: '끝까지 못 들은 이야기',
      text: '‘' + cut.from.title + '’ 때 일이 그 뒤로 어떻게 됐는지는 이사를 와서 알 수가 없다.',
    })
  if (dropped.length)
    (s.papers ||= []).push({
      kind: 'note',
      title: '이사하면서 뗀 약속',
      text: '‘' + dropped.join('’, ‘') + '’ 종이는 냉장고에서 떼고 왔다. 전에 살던 동네에서 한 약속이라 여기서는 지킬 수가 없다.',
    })
  queueKey(s, 'z-moved', 1)
  // 최 실장은 이사 간 집에도 전화를 건다. 그 뒤로 다시 나와도 이상하지 않다.
  queueKey(s, 'z-moved-choi', 2)
  return true
}
