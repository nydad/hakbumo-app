'use strict'
// 가족의 상태와 셈에 쓰는 기본 표. 한 판은 초5 3월(24)부터 고3 2월(119)까지, 재수는 120부터다.
const START = 24
// 신뢰에 따라 다른 답을 들을 수 있는 때. 평소 의욕, 스트레스, 학습은 이 선 밖에서도 달라진다.
const trustLevels = { distant: 40, talk: 45, dinner: 60, close: 65, help: 72 }
const grades = ['초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '재수']
const skills = ['국어', '수학', '영어', '사회', '과학', '표현']
const patterns = [
  [0, 3, 5],
  [1, 4, 2],
  [4, 2, 1],
  [5, 0, 2],
]
// 그 학년 아이들의 보통 실력(9월 기준). 성적표의 말과 반 배정이 여기에서 나온다.
const gradeNorm = [26, 31, 36, 42, 47, 52, 56, 60, 64, 68, 72]
// 보통 실력은 한 해 동안 조금씩 오른다. 3월에 한꺼번에 올리면 하루아침에 아랫반이 된다.
function normOf(s) {
  const y = year(s),
    away = monthInSchool(s) - 6,
    next = gradeNorm[limit(y + Math.sign(away), 0, 10)]
  return gradeNorm[y] + ((next - gradeNorm[y]) * Math.abs(away)) / 12
}
// good 과 hard 는 시작 화면에 보인다. load 는 이 집에서 먼저 바닥나는 것:
// hope 기대가 주는 스트레스(초·중·고·재수), parents 두 어른의 체력, alone 아이 스스로 하는 힘
const presets = [
  {
    name: '넉넉한 집',
    tag: '학원비보다 주위 기대가 부담이다',
    line: '통장은 든든하다. 다들 이 집 아이는 잘할 거라고 믿는다.',
    good: '학원을 셋 다녀도 통장이 버텨요',
    hard: '다들 기대해서 아이 스트레스가 더 쌓여요',
    load: { hope: [3, 6, 12, 8], parents: 0, alone: -3 },
    salary: [470, 310],
    bank: 4500,
    // 학원을 셋 다녀도 고3까지 통장이 마이너스로 안 내려가게 맞춘 값이다. 이보다 크면 다달이 남는 돈이 맞벌이 집보다도 적어진다.
    base: 462,
    area: 3,
  },
  {
    name: '맞벌이 집',
    tag: '둘 다 회사에 다녀서 늘 바쁘다',
    line: '매달 조금은 남는다. 다만 저녁 여섯 시에 집에 있는 어른이 없다.',
    good: '아이가 혼자 하는 데 익숙해요',
    hard: '둘 다 바빠서 우리 부부 체력이 빨리 떨어져요',
    load: { hope: [0, 0, 0, 0], parents: -7, alone: 3 },
    salary: [330, 250],
    bank: 1800,
    base: 350,
    area: 0,
  },
  {
    name: '빠듯한 집',
    tag: '월급날이 오기 전에 통장이 빈다',
    line: '학원 하나 고르는 데도 일주일씩 걸린다. 그만큼 따져 보고 보낸다.',
    good: '아이가 자기 일을 알아서 챙겨요',
    hard: '학원 하나만 늘려도 통장이 비어요',
    load: { hope: [-1, -2, -2, -2], parents: -3, alone: 6 },
    salary: [280, 130],
    bank: 500,
    // 가끔이라도 돈을 더 벌거나 아끼면 마이너스인 달이 여덟 해에 열다섯 달을 안 넘고, 다 시키면 내내 마이너스이게 맞춘 값이다.
    base: 262,
    area: 0,
  },
]
// 이름, 보증금, 월세와 관리비, 큰 학원가까지 편도(분), 학교군, 고등학교, 한 줄, 학원가의 힘(0~1)
const towns = [
  [
    '은평구',
    2000,
    95,
    40,
    '서부',
    ['은평한빛고', '은평누리고'],
    '뒷산이 가깝고 저녁이 조용하다. 큰 학원가까지는 버스를 두 번 탄다.',
    0.35,
  ],
  [
    '대치동',
    6000,
    215,
    10,
    '강남서초',
    ['대치세움고', '도곡가온고'],
    '밤 열 시에도 학원 불빛으로 거리가 환하다. 그만큼 월세도 비싸다.',
    1,
  ],
  [
    '목동',
    4500,
    170,
    16,
    '강서양천',
    ['목동세움고', '신정가람고'],
    '단지를 나서면 바로 학원이다. 차 댈 데가 없어서 데리러 갈 때 애먹는다.',
    0.8,
  ],
  [
    '분당',
    4000,
    160,
    20,
    '성남',
    ['정자가람고', '수내가온고'],
    '아이는 징검다리를 건너 학원에 가고, 서울로 출근하는 부모는 버스에서 존다.',
    0.75,
  ],
  [
    '수성구',
    2500,
    125,
    15,
    '대구',
    ['수성가람고', '범어한빛고'],
    '큰길 하나 건너면 학원이다. 여름에는 그 길 건너기도 힘들게 덥다.',
    0.75,
  ],
  [
    '남해',
    500,
    55,
    65,
    '남해',
    ['남해바다고', '상주너른고'],
    '창문을 열면 바다다. 학원은 읍내에 두 곳이고 막차는 일찍 끊긴다.',
    0,
  ],
  [
    '해운대',
    3000,
    130,
    18,
    '부산',
    ['해운대누리고', '재송한빛고'],
    '바다 보러 온 사람들 틈으로 학원 버스가 지나간다.',
    0.6,
  ],
  [
    '중계동',
    3000,
    130,
    14,
    '북부',
    ['중계누리고', '불암한빛고'],
    '사거리마다 학원 간판이다. 아이들은 학원 앞에서 저녁을 먹는다.',
    0.8,
  ],
  [
    '평촌',
    3500,
    140,
    13,
    '안양',
    ['평촌가온고', '귀인누리고'],
    '웬만한 학원은 길 하나에 다 모여 있다. 시험 기간에는 떡볶이집도 만석이다.',
    0.75,
  ],
  [
    '둔산동',
    2200,
    110,
    14,
    '대전',
    ['둔산한빛고', '갈마세움고'],
    '길이 넓고 연구소 다니는 이웃이 많다. 과학 학원이 유난히 많다.',
    0.6,
  ],
  [
    '봉선동',
    2000,
    108,
    15,
    '광주',
    ['봉선누리고', '진월한빛고'],
    '단지 안에 작은 수학 교습소가 줄지어 있다. 한 다리 건너면 다 아는 사이다.',
    0.55,
  ],
  [
    '영통',
    2800,
    128,
    12,
    '수원',
    ['영통세움고', '망포누리고'],
    '아침에는 통근 버스가, 저녁에는 학원 버스가 같은 길에 줄을 선다.',
    0.7,
  ],
  [
    '송도',
    3200,
    135,
    18,
    '인천',
    ['송도가람고', '해돋이누리고'],
    '바다를 메워 만든 새 동네다. 공원이 넓고 겨울에는 바람이 세다.',
    0.6,
  ],
  [
    '세종',
    2300,
    112,
    20,
    '세종',
    ['새롬가온고', '도담한빛고'],
    '정부 청사를 따라 생긴 새 동네다. 옆집도 이사 온 지 얼마 안 됐다.',
    0.5,
  ],
  [
    '홍천',
    500,
    55,
    60,
    '홍천',
    ['홍천너른고', '화촌솔빛고'],
    '집 앞은 강이고 뒤는 산이다. 겨울이 길고 읍내에서 오는 막차는 일찍 끊긴다.',
    0,
  ],
]
// 이름, 한 달 값(만 원), 아이가 조르는 말
const hobbies = [
  ['쉬기', 0, '오늘은 그냥 누워 있으면 안 돼?'],
  ['친구랑 놀기', 3, '친구랑 떡볶이 먹고 조금만 놀다 와도 돼?'],
  ['과학 실험', 5, '과학관에서 본 거, 집에서도 해 보고 싶어.'],
  ['운동', 5, '나 운동장에서 딱 한 시간만 뛰고 올게.'],
  ['책 읽기', 1, '이 책 결말만 보고 잘게. 진짜 조금 남았어.'],
  ['그림과 영상', 8, '내가 만든 거 아직 안 끝났단 말이야.'],
  ['밀린 공부', 0, '틀린 거 나 혼자 다시 풀어 볼게.'],
  ['가족 나들이', 9, '우리 셋이 어디 간 지 진짜 오래됐다.'],
]
const seasons = ['봄', '여름', '가을', '겨울']
const monthsSaid = (n) => (n > 12 ? n + '개월' : ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'][n] + ' 달')
// ‘세 번’, ‘열세 번’처럼 단위 앞에 쓰는 말
const countSaid = (n) => (n > 0 && n < 40 ? (n === 20 ? '스무' : ['', '열', '스물', '서른'][Math.floor(n / 10)] + ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'][n % 10]) : String(n))
const limit = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x))
const round = (v) => Math.round(10 * v) / 10,
  sum = (arr) => arr.reduce((a, b) => a + b, 0),
  mean = (arr) => (arr.length ? sum(arr) / arr.length : 0)
const year = (s) => Math.floor(s.turn / 12),
  month = (s) => ((s.turn + 2) % 12) + 1,
  monthInSchool = (s) => s.turn % 12,
  stamp = (s) => grades[year(s)] + ' ' + month(s) + '월'
// 0 초등, 1 중학교, 2 고등학교, 3 재수
const stage = (s) => (year(s) < 4 ? 0 : year(s) < 7 ? 1 : year(s) < 10 ? 2 : 3)
const seasonOf = (s) => Math.floor(((s.turn % 12) + 12) / 3) % 4
const lastTurn = (s) => (year(s) >= 10 ? 131 : 119)
// 그 학년의 마지막 달(2월)
const deadline = (t) => Math.floor(t / 12) * 12 + 11
// 가족과 달, 사건의 조합으로 난수를 정한다. 화면을 다시 열어도 결과는 같다.
function randomAt(seed, key) {
  let h = seed | 0
  for (const ch of String(key)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function roll(s, key, t = s.turn) {
  return randomAt(s.seed, t + '/' + key)
}
function pickOne(s, key, pool, t = s.turn) {
  return pool[Math.floor(roll(s, key, t) * pool.length)]
}
// 거의 모든 집에 오는 날은 집마다 다른 일로 시작한다. 이야기의 faces 에 처음 꼴 말고 다른 꼴을 적는다. n 은 0 이 처음 꼴이다.
// 꼴에는 바뀌는 칸만 적는다. 달과 조건, 보기의 효과와 깃발과 이어지는 일은 그대로 남는다.
//   pick   보기 자리마다 바뀌는 칸. null 이면 그 보기를 그대로 쓴다. 안에 적은 risk 와 miss 도 바뀌는 칸만 적는다
//   after  보기마다 몇 주 뒤에 돌아오는 줄. 안 적은 자리에는 afterBook 의 줄이 온다
//   again  두 번째로 겪는 집의 보기(again.js), gift  아이가 나서는 보기(giftpicks.js). true 면 거기 적힌 대로, 칸을 적으면 그것만 바꿔 쓴다. 없으면 안 나온다
//   if     이 꼴로 와도 되는 집
//   sameThing  true 면 처음 꼴에서 집에 남던 물건(things.js)이 이 꼴에서도 남는다
const faceMade = new WeakMap()
function faceStory(e, n) {
  const f = n > 0 && e?.faces?.[n - 1]
  if (!f) return e
  if (!faceMade.has(f)) {
    const { if: _, pick = [], after = [], again, gift, ...rest } = f,
      mix = (p, own) => (own ? { ...p, ...own, ...(p.risk ? { risk: { ...p.risk, ...own.risk } } : {}), ...(p.miss ? { miss: { ...p.miss, ...own.miss } } : {}) } : p)
    faceMade.set(f, { ...e, ...rest, worn: { n, after, again, gift }, pick: e.pick.map((p, i) => mix(p, pick[i])) })
  }
  return faceMade.get(f)
}
// 앞의 아이 때 본 계절 카드는 뒤로 미룬다. 처음 보는 것은 1, 본 것 가운데서는 오래전에 본 것이 조금 더 크다.
// 표는 겪은 이야기와 같은 자리(flow.js 의 meetStory)에 본 차례대로 적힌다. 표가 없는 옛 저장에서는 모두 1이다.
const unmetWeight = (s, mark) => {
  const met = s.flags?.met || [],
    at = met.indexOf(mark)
  return at < 0 ? 1 : 0.01 + 0.09 * (1 - at / met.length) ** 2
}
const parents = (s) => (s.family.mom ? ['엄마', '아빠'] : ['아빠', '엄마'])
const indexMax = (arr) => arr.indexOf(Math.max(...arr)),
  mainTrack = (s) => indexMax(s.interests)
const trackText = (s) => ['글과 사회', '수학과 과학', '생명과 건강', '그림과 운동'][mainTrack(s)]
// 같은 학년 아이들과 견준 실력을 말로 옮긴다.
const standingWords = ['많이 처졌어요', '조금 처졌어요', '보통이에요', '꽤 잘해요', '아주 잘해요']
function standing(s, sub) {
  const gap = s[typeof sub === 'number' ? skills[sub] : sub] - normOf(s)
  const level = gap < -13 ? 0 : gap < -5 ? 1 : gap < 6 ? 2 : gap < 15 ? 3 : 4,
    k = typeof sub === 'number' ? sub : skills.indexOf(sub),
    // 고등학생부터는 모의고사 등급이 부모가 제일 잘 알아듣는 말이다. 수능을 봤으면 그 등급이 남는다.
    grade = k >= 0 && k < 5 && stage(s) > 1 && (s.sat || s.mock?.at(-1))?.scores?.[k]?.grade
  return { level, gap: round(gap), word: grade ? (s.sat ? '수능 ' + grade + '등급' : '모의고사 ' + grade + '등급쯤') : standingWords[level] }
}
function note(s, title, body = '', place = 'living', keep = false) {
  const entry = { turn: s.turn, title, body, place, stamp: stamp(s) }
  s.log.unshift(entry)
  s.log = s.log.slice(0, 180)
  if (keep) s.album.push(entry)
  return entry
}
function adjust(s, key, d) {
  if (!Object.hasOwn(s, key) || typeof s[key] !== 'number' || !Number.isFinite(d))
    throw Error('알 수 없는 효과 ' + key)
  const before = s[key]
  s[key] =
    key === '현금'
      ? Math.round(before + d)
      : key === '대학통장'
        ? Math.max(0, Math.round(before + d))
        : limit(before + d)
  return round(s[key] - before)
}
// 이미 높은 수치는 같은 일로 더 올리기 어렵다. 사이와 의욕은 66부터 조금씩 덜 오르고, 75를 넘으면 무엇이든 뚝 떨어져서
// 90 위에서는 한 번에 1씩만 오른다. 내려가는 폭은 어디에서나 그대로다. 입시 정보도 많이 알수록 새로 들을 말이 적다.
const climbFrom = { 신뢰: 66, 다른신뢰: 66, 부부: 66, 열정: 66, 자율: 75, 성실: 75, 집중: 75, 친구: 75 }
const climbRate = (x, from) => (x < from ? 1 : x < 75 ? 1 - (x - 66) / 30 : Math.max(0.17, 0.7 - (x - 75) * 0.04))
// 한 칸씩 밟아 올라간다. 74에서 11을 받아도 처음 폭 그대로 85까지 뛰지 않는다.
function risen(s, key, n) {
  const from = climbFrom[key]
  if (!from || n <= 0 || s[key] + n <= from) return n
  let x = s[key]
  for (let left = n; left > 0 && x < 100; left--) x += Math.min(1, left) * climbRate(x, from)
  return Math.max(Math.min(n, 0.6), round(x - s[key]))
}
// 과목 실력도 그렇다. 70점까지는 좋은 일 하나로도 오르지만, 그 위로는 갈수록 덜 올라서 90점에서는 3분의 1만 남는다.
const learnedRate = (x) => limit(1 - (x - 70) * 0.034, 0.25, 1)
const soften = (s, key, n) =>
  n <= 0
    ? n
    : key === '정보'
      ? Math.max(0.5, round(n * (1 - s.정보 / 125)))
      : skills.includes(key) && key !== '표현'
        ? round(n * learnedRate(s[key]))
        : risen(s, key, n)
// '신뢰+3 현금-5' 를 반영하고 실제로 움직인 만큼을 돌려준다.
const interestNames = ['인문', '자연', '의약', '예술']
function applyEffects(s, text) {
  const moved = []
  for (const [key, n] of readEffects(text)) {
    if (['시간', '부모시간', '동반시간'].includes(key)) continue
    if (interestNames.includes(key)) {
      s.interests[interestNames.indexOf(key)] += n
      moved.push([key, n])
    } else moved.push([key, adjust(s, key, soften(s, key, n))])
  }
  return moved
}
// 이름 주사위에 나오는 이름. 2015년에 태어난 아이 이름 1~200위를 순위대로 적었다(namechart.kr/chart/2015, 2026-12-25 확인).
// 글에서 다른 말로 읽히는 산, 봄, 사랑, 하나, 가을, 별은 뺐다. 직접 쓰면 이 이름도 된다.
const givenNames = [
  `민준 서준 하준 도윤 주원 예준 준우 지호 지후 준서 시우 도현 현우 서진 연우 우진 선우 지훈 수현 건우 유준 시윤 정우 윤우 현준
  민재 승우 승현 지환 유찬 승민 진우 지우 민성 은우 재윤 시원 준영 지원 우빈 준혁 시현 태윤 윤호 한결 시후 민우 시온 은찬 민찬
  지완 지한 지안 이안 민호 재민 태양 지율 재원 수호 지성 서우 하진 성준 주안 현서 태민 승준 은호 하율 윤성 윤재 하람 준호 재현
  율 이준 태현 시완 준수 준 예성 성민 성현 민규 건 민혁 주호 우현 준희 은성 정민 시율 도훈 태준 승호 동현 가온 규민 성빈
  하랑 예찬 주환 시환 세현 민석 승원 지오 다온 강민 하민 주완 현수 재준 온유 준성 서후 원준 서율 승윤 호준 정후 찬영 윤 민서
  시훈 태율 우주 범준 준후 도영 우성 세준 정현 수혁 윤찬 건희 라온 도율 연준 지혁 도원 현 도준 현성 지민 승찬 승빈 동하 주한
  재하 지운 성윤 하윤 이현 민수 윤후 유건 민건 현승 재희 승후 현민 민기 주현 찬 도진 경민 주혁 태경 찬우 연호 태영 시호 정훈
  강우 정원 주영 우찬 태훈 지용 서원 수민 찬희 서윤 현진 상현 유현 찬율 영준 시헌 이든 한율 동윤 효준 건호 은준 단우 여준`,
  `서윤 서연 지우 지유 하윤 서현 민서 하은 지아 다은 채원 윤서 수아 지윤 지민 소윤 은서 소율 예린 지안 예원 수빈 예은 시은 지원
  하린 주아 연서 채은 유나 윤아 지율 하율 서은 예나 서아 예서 수연 서영 채윤 유진 서율 예진 아인 연우 민지 다인 수민 시연 소은
  가은 수현 시아 유주 나윤 하연 서하 예지 다연 세아 아린 다윤 아윤 현서 서진 주하 서우 유빈 소민 승아 채아 다온 민아 시현 서희
  윤하 다현 나은 소연 세은 예빈 가온 지은 세연 지현 시윤 윤지 민주 은채 아영 나연 라희 소현 가윤 민채 채린 지온 혜원 하영 도연
  유정 유하 연아 지수 은솔 아현 윤슬 하늘 예슬 보민 설아 채민 예림 하랑 정원 수진 주은 수인 지연 나현 한별 예주 소희 다솜 태희
  민정 은유 재인 다희 소이 시온 지효 다빈 채연 아라 현아 현지 라엘 태은 민하 하진 규리 수지 리아 예솔 가현 유라 은별 가연 유림
  효주 다율 유리 은우 은지 하람 세인 승연 주연 혜린 태린 태연 라윤 연재 라임 보미 나율 주원 유민 슬아 리원 서원 민경 서인 율
  고은 지호 루아 은재 다혜 세빈 다원 소영 도희 지혜 재이 세영 정윤 수정 나경 채율 서빈 은수 소원 도은`,
].map((names) => names.split(/\s+/))
// 숫자가 아닌 셈(NaN)은 저장할 때 null 이 된다. 있던 칸이 그렇게 깨지면 그 칸만 새 집의 값으로 채운다. 하나 때문에 집을 통째로 못 열면 안 된다.
// 새 집에서도 비어 있는 칸(null)은 무엇이 들어 있어도 그대로 둔다. nearFrom 은 가까이 있다가 떠나면 비운다.
const kindOf = (v) => (Array.isArray(v) ? 'list' : v === null ? 'none' : Number.isNaN(v) ? 'nan' : typeof v)
function healSave(z, fresh) {
  for (const [k, v] of Object.entries(fresh)) {
    if (v === null || k === 'nearFrom' || z[k] === undefined) continue
    if (kindOf(z[k]) !== kindOf(v)) z[k] = v
    // 겹쳐 담긴 숫자(정과 서운함, 고단한 날 수)도 같다.
    else if (kindOf(v) === 'object') for (const [n, w] of Object.entries(v)) if (typeof w === 'number' && z[k][n] === null) z[k][n] = w
  }
  z.queue = (z.queue || []).filter((q) => q && typeof q === 'object')
}
// 새 칸이 생기기 전에 저장한 집도 빠진 칸 없이 이어서 한다.
function mendSave(z) {
  const fresh = makeFamily({ ...z.family, name: z.name, area: z.area }, z.seed),
    before21 = z.affairs === undefined,
    before31 = z.clues === undefined,
    beforeHighs = z.high === undefined
  if (z.grow === undefined && typeof grow !== 'undefined') grow.adopt(z)
  healSave(z, fresh)
  for (const k of Object.keys(fresh)) if (z[k] === undefined) z[k] = fresh[k]
  if (typeof asks !== 'undefined') asks.restore(z)
  // 나중에 생긴 성향은 그 집의 씨앗으로 정한다. 언제 열어도 같은 아이다.
  z.temper = { ...fresh.temper, ...z.temper }
  // 겪은 이야기 목록은 여러 곳에서 글자로 견준다. 깨진 칸이 하나라도 있으면 졸업하는 날 멈춘다.
  if (z.flags.met != null) z.flags.met = [z.flags.met].flat().filter((id) => typeof id === 'string')
  // 새 판에서 없어진 이야기가 차례를 기다리고 있으면 ‘이어하기’가 열리지 않는다. 그것만 뺀다.
  if (typeof storyOf === 'function' && Array.isArray(z.queue)) z.queue = z.queue.filter((q) => q?.kind !== 'story' || storyOf(q.id))
  if (before21 && typeof adoptAffairs === 'function') adoptAffairs(z)
  // 옛 저장에서 알아낸 것은 지금 기준으로 고쳐 적는다.
  if (before31 && typeof likes === 'function') for (const k of Object.keys(z.known)) if (!k.includes(':')) z.known[k] = likes(z, k)
  // 고등학교 칸이 없던 저장이면 벌써 쓴 자사고 원서를 옮겨 적는다.
  if (beforeHighs && typeof mendHigh === 'function') mendHigh(z)
  if (typeof mendShortTrips === 'function') mendShortTrips(z)
  // 진로 희망서를 두고 다툰 직후에 저장한 옛 판은 같은 주의 대화가 그대로 남아 있다.
  if (z.turn < z.cruxMute?.until && typeof hushQueue === 'function' && z.queue.some((q) => q.kind === 'story' && crux.clashes(z, q.id))) hushQueue(z)
  // 수시 등록을 기다리다 성탄절 약속이 1월로 밀린 옛 저장. 아직 그 주라면 등록 순서 뒤에 되돌린다.
  if (z.turn === 117 && z.week === 3 && z.offers?.length && z.seen['e-proof'] === 116 && z.seen['e-sea'] == null && typeof fits === 'function') {
    const trip = z.due.find((d) => d.id === 'e-sea' && d.turn === 118 && d.from?.turn === 116 && d.tries === 1)
    if (trip && !z.queue.some((q) => q.id === trip.id) && !atCamp(z) && fits(z, storyOf(trip.id))) {
      z.due = z.due.filter((d) => d !== trip)
      slipIn(z, null, { kind: 'story', id: trip.id, week: z.week, from: trip.from })
    }
  }
  return z
}
function makeFamily(options, seed) {
  const cfg = { girl: 1, mom: 0, diff: 1, random: false, ...options }
  if (cfg.random) {
    cfg.diff = Math.floor(randomAt(seed, 'home') * 3)
    cfg.girl = +(randomAt(seed, 'child') > 0.5)
    cfg.mom = +(randomAt(seed, 'parent') > 0.5)
  }
  const level = presets[cfg.diff],
    r = (k) => randomAt(seed, 'born/' + k)
  const given = String(cfg.name || '')
    .replace(/[^가-힣a-zA-Z]/g, '')
    .slice(0, 6)
  const area =
    Number.isInteger(cfg.area) && towns[cfg.area]
      ? cfg.area
      : cfg.random
        ? Math.floor(r('town') * towns.length)
        : level.area
  const s = {
    version: 3,
    family: { girl: +cfg.girl, mom: +cfg.mom, diff: +cfg.diff },
    seed,
    name: given || givenNames[+cfg.girl][cfg.random ? Math.floor(r('name') * givenNames[+cfg.girl].length) : 0],
    // 아이의 성격. 화면에는 처음부터 다 보여 주지 않는다. 겪으면서 알게 된다.
    temper: {
      social: r('e') > 0.5,
      detail: r('s') > 0.5,
      reason: r('t') > 0.5,
      order: r('j') > 0.5,
      sensitive: r('sensitive') > 0.58,
      competitive: r('match') > 0.5,
      resilient: r('rest') > 0.55,
      fresh: r('fresh') > 0.5,
      candor: r('candor') > 0.5,
    },
    aptitude: limit(1 + (r(1) - r(2)) * 0.09, 0.92, 1.08),
    affinity: Math.floor(r(3) * 6),
    interests: Array.from({ length: 4 }, (_, i) => Math.floor(r('want' + i) * 6)),
    salary: [...level.salary],
    living: level.base,
    area,
    현금: level.bank,
    대학통장: 0,
    fund: null,
    // 형편보다 비싼 동네에서 시작하면 모자란 보증금은 할머니가 빌려주신다. 이사 나올 때 돌려드리는 돈이다.
    보증금: Math.min(towns[area][1], towns[level.area][1]),
    debt: 0,
    체력: 78,
    배우자: 77,
    부부: 65,
    예민: 14,
    정보: 8,
    신뢰: 64,
    다른신뢰: 66,
    열정: 68,
    피로: 24,
    스트레스: 21,
    집중: 56,
    자율: 45,
    친구: 55,
    성실: 52,
    행운: 12,
    turn: START,
    week: 0,
    // 저녁 일곱 칸(월~일)과 이번 계절의 방향
    board: [],
    dir: 'balance',
    role: 'near',
    nearFrom: START,
    // 네 가지 일을 저마다 마지막으로 챙긴 달. 오래 미루면 탈이 난다.
    tended: { near: START, work: START, info: START, us: START },
    // 이야기에서 든 정과 서운함. 천천히 옅어진다.
    root: { 신뢰: 0, 부부: 0 },
    // 지금 지나는 힘든 철과, 챙겨서 넘었는지(1) 모르고 지났는지(-1)
    spell: null,
    spells: {},
    // 지금 벌어진 이어지는 일과 다 겪은 일들의 끝, 멈추지 않으면 내려가는 수치, 몇 주 뒤에 돌아올 줄 (affairs.js)
    affair: null,
    affairs: {},
    // 여덟 해 동안 올 큰일의 달력, 지금 보이는 조짐, 일마다 숨은 속사정 (affairs.js)
    affairPlan: null,
    omen: null,
    truths: {},
    slides: {},
    after: [],
    // 냉장고 배치표: 내 욕심을 붙인 칸, 켜진 맨 윗칸, 지금 방향으로 세 달에 느는 점수
    magnet: 4,
    lamp: null,
    lampNews: null,
    pace: 1.5,
    // 고1 때 아이가 책상 앞에 붙인 대학
    goal: null,
    seasonAt: -1,
    since: null,
    wishDir: 'like',
    unheard: 0,
    queue: [],
    due: [],
    seen: {},
    count: {},
    topics: [],
    // names 는 친구 이름을 짓는 법이다(words.js 의 soundsLike 와 castName). 옛 저장은 1이거나 없어서 부르던 이름이 그대로다.
    flags: { names: 4, ...(towns[area][1] > towns[level.area][1] ? { lent: towns[area][1] - towns[level.area][1] } : {}) },
    streak: { tired: 0, stress: 0, cold: 0, low: 0, worn: 0, wornPartner: 0, rift: 0, red: 0, good: 0 },
    // 부모가 고른 방식의 횟수와, 겪어 보고 알게 된 아이의 반응
    style: {},
    known: {},
    // 지금까지 본 단서와 드러난 성향(nature.js)
    clues: {},
    cluesTold: [],
    natures: {},
    // 고등학교 입시: 아이 마음, 냉장고에 붙은 목표, 낸 원서, 다달이 나가는 돈(highs.js)
    high: { want: null, hope: null, aim: null, from: null, prep: 0, log: [], sent: {}, fee: null, low: false, left: null },
    feed: {},
    album: [],
    log: [],
    history: [],
    record: [],
    keepsakes: [],
    heights: [],
    marksLog: [],
    trials: [],
    residences: [],
    recommendations: [],
    schoolArea: null,
    school: '',
    commute: ruralTown(area) ? 28 : 12,
    subjects: [],
    joints: [],
    crossTerms: [],
    registered: null,
    academic: [],
    grades: [],
    marks: [],
    mock: [],
    sat: null,
    offers: [],
    picks: [],
    regular: [],
    pending: [],
    outcomes: [],
    portfolio: 0,
    review: 0,
    credits: 0,
    attendance: 0,
    examPractice: 0,
    aid: 0,
    repeatFee: 0,
    repeatMode: 0,
    holiday: null,
    holidayHistory: [],
    pledges: 0,
    broken: 0,
    life: '',
    admission: '',
    choice: null,
    achievements: [],
    end: null,
    // 앞 회차에서 이어진 집이면 그 아이. kind 는 second(둘째를 키우는 집)나 next(그 아이가 부모가 된 집)다. (heir.js)
    elder: options?.elder ?? null,
    // 냉장고에 붙인 다짐 [{ key, broke }] (vows.js)
    vows: [],
    // 집에 남은 물건 [{ id, turn }] 과 같이 사는 동물 (things.js)
    things: [],
    pet: null,
    // 아이가 보낸 문자 [{ id, turn, back }] (buzz.js)
    buzz: [],
    // 직접 찍은 사진 [{ id, turn, shots, best }] (snaps.js)
    snaps: [],
    // 첫사랑 { id, step, turn … } (hearts.js)
    heart: null,
    // 몸에 붙은 힘에서 고른 쪽과 이미 보여 준 단계, 이번 계절에 시킬 취미 (gifts.js)
    gifts: {},
    giftSeen: {},
    // 자라는 단계와 경험치, 골라 둔 카드 (grow.js)
    grow: { lv: 1, xp: 0, run: 0, kept: {} },
    hobbyPick: 0,
    // 올해 식구들의 부탁과 지난 해의 도장 (asks.js), 반 배정 (klass.js), 해마다의 현관 (yearturn.js)
    asks: null,
    askLog: [],
    klass: null,
    door: [],
    // 이미 쓴 예고와 반만 한 말 (tease.js)
    teased: [],
    half: null,
    partner: { mode: 'care', label: '저녁 챙기기', line: '' },
    // 옛 파일이 읽는 한 달의 대표값. 저녁 시간표에서 달마다 다시 만든다.
    plan: { lesson: 0, subject: 1, hobby: 0, drive: 0, intent: 0, pace: 1 },
    lastPlan: null,
    costs: { 학비: 0, 이동: 0, 여가: 0, 추가소득: 0 },
  }
  const start = [32, 28, 27, 29, 29, 34]
  skills.forEach((k, i) => (s[k] = start[i] + Math.floor(r('skill' + i) * 7) + (i === s.affinity ? 5 : 0)))
  s.interests[[0, 1, 0, 0, 2, 3][s.affinity]] += 4
  if (typeof metStories === 'function') s.flags.met = metStories()
  return s
}
// 둘째를 키우는 집, 앞 회차의 아이가 부모가 된 집. 이야기의 조건에서 쓴다.
const elderKid = (s) => s.elder?.kind === 'second'
const nextKid = (s) => s.elder?.kind === 'next'
// 앞 회차의 결말에서 회사가 아닌 데서 일하던 내가 부모가 된 집. 이야기 속의 나는 회사에 다니므로 그 사이를 한 줄로 잇는다.
const hadJob = (s) => nextKid(s) && !!s.elder.job && !/회사|공장|은행|연구원/.test(s.elder.job)
