'use strict'
// 화면에 나가는 글은 모두 tell()을 거친다. 이름표를 사람 이름으로 바꾸고 조사를 받침에 맞춘다.
// 뒤에 붙은 괄호와 따옴표는 소리 내어 읽지 않는다.
const spoken = (word) =>
  String(word)
    .trim()
    .replace(/(\([^)]*\)|[”’"'」』》\]\s])+$/, '')
    // ‘미적분Ⅰ’의 로마 숫자는 1, 2로 읽는다.
    .replace(/Ⅰ$/, '1')
    .replace(/Ⅱ$/, '2')
// 영어 이름은 우리말로 적었을 때의 받침을 따른다. Jack은 잭, Scott은 스콧, David는 데이비드다.
const latinTail = (word) =>
  /^[A-Z0-9]+$/.test(word) ? /[LMNR]$/.test(word) : /([lmn]|ng|[aeiou](t|tt|k|ck|p|b|bb|c|g)|[aeiouy][lmn]{1,2}e)$/i.test(word)
const hasTail = (text) => {
  const word = spoken(text),
    code = word.charCodeAt(word.length - 1)
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 > 0
  return /\d$/.test(word) ? /[013678]$/.test(word) : latinTail(word)
}
const tailIsRieul = (text) => {
  const word = spoken(text),
    code = word.charCodeAt(word.length - 1)
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 === 8
  return /[178]$/.test(word) || /(l|[aeiouy]ll?e)$/i.test(word)
}
// 짝이 하나뿐이면('이') 받침이 있을 때만 붙인다.
function particle(word, pair) {
  const [closed, open = ''] = pair.split('/')
  if (closed === '으로') return hasTail(word) && !tailIsRieul(word) ? closed : open
  return hasTail(word) ? closed : open
}
// 우리말에서 받침 있는 이름은 이야기 속에서 '서윤이'가 된다. 부를 때만 '서윤아'다.
const calledName = (name) => (hasTail(name) && /[가-힣]$/.test(name) ? name + '이' : name)
const friendNames = [
  ['도윤', '시우', '준서', '지안'],
  ['하린', '소율', '나은', '채원'],
]
// 단짝 이름이 넷뿐이면 몇 판 만에 같은 친구가 또 온다. 새로 시작한 집(flags.names 3부터)은 여덟 가운데 고른다.
const moreFriends = [
  ['하람', '우진', '은찬', '연준'],
  ['아윤', '세아', '보민', '시은'],
]
const friendPool = (s) => [...friendNames[s.family.girl ? 1 : 0], ...(s.flags?.names >= 3 ? moreFriends[s.family.girl ? 1 : 0] : [])]
const crushNames = [
  ['서아', '유나', '다인'],
  ['은우', '이안', '태오'],
]
// 우리 아이와 헷갈리는 이름. 첫 글자가 같으면(채은과 채원) 끝 글자만 다른 이름이 된다.
// flags.names 가 없는 옛 저장은 그동안 부르던 이름이 바뀌지 않게 똑같은 이름만 뺀다.
const soundsLike = (s, n) => n === s.name || (!!s.flags?.names && n[0] === s.name[0])
function otherName(s, pool, key) {
  const names = pool.filter((n) => !soundsLike(s, n))
  return names[Math.floor(randomAt(s.seed, 'name/' + key) * names.length)]
}
// 절교한 채로 끝난 달을 차례대로. 두 번 절교한 집은 앞의 달이 partedBefore 에 남는다(affairs.js 의 partNow).
const partings = (s) => [...(s.flags?.partedBefore || []), s.flags?.parted].filter((t) => t != null)
// 전학한 달을 덮어쓰면 두 번째 전학부터 중간 학교에서 사귄 친구가 옛 사진에서도 바뀐다.
function changeSchool(s) {
  const last = s.flags.newSchool
  if (last === s.turn) return
  for (const x of s.after || []) x.beforeSchool ??= buddyName(s)
  if (last != null) (s.flags.schoolsBefore ||= []).push(last)
  if (s.seen?.['a-assign'] === s.turn) s.flags.movedAfterAssignment = true
  s.flags.newSchool = s.turn
  // 2월에 옮긴 집은 새 학교에서 다음 반을 다시 정한다.
  delete s.klass
}
// 초6 배정과 이사가 같은 달이면 달 숫자만으로는 순서를 알 수 없다.
const routeChanged = (s) => !!s.flags.movedAfterAssignment || s.flags.newSchool > s.seen['a-assign']
// 전학을 가면 단짝이 새로 생긴다. 옛 동네 단짝의 이야기를 할 때만 {옛친구}라고 적는다.
const oldBuddy = (s) => otherName(s, friendPool(s), 'buddy'),
  // 전학을 가거나(newSchool) 절교한 채로 끝나면(parted) 그 뒤의 단짝은 새로 사귄 아이다.
  buddyAt = (s, turn) => {
    const gone = [oldBuddy(s)],
      next = (pool, when) => otherName(s, pool.filter((n) => !gone.includes(n)), 'buddy/' + when)
    for (const when of [...(s.flags?.schoolsBefore || []), s.flags?.newSchool, ...partings(s)].filter((t) => t != null && t <= turn).sort((a, b) => a - b))
      // 이름이 넷뿐인 옛 저장은 전학과 절교가 겹치면 남는 이름이 없다. 그때만 뒤에 더한 이름에서 고른다.
      gone.push(next(friendPool(s), when) ?? next(moreFriends[s.family.girl ? 1 : 0], when) ?? gone.find((n) => n !== gone.at(-1)))
    return gone.at(-1)
  }
const buddyName = (s) => buddyAt(s, s.turn)
// 전 학교를 말할 때는 맨 처음 만난 친구와 구분한다. 첫 전학 전 절교한 친구와 화해하는 줄은 원래 이름을 쓴다.
const previousBuddy = (s) => s.flags?.schoolsBefore?.length ? buddyAt(s, s.flags.newSchool - 1) : oldBuddy(s)
// 지금 단짝이 나중에 사귄 아이인가. 이런 집에서는 ‘초등학교 때부터’ 같은 말을 안 쓴다.
const newBuddy = (s) => buddyName(s) !== oldBuddy(s)
// 지난 일을 돌아보는 글에서는 그 일이 있던 달의 단짝을 부른다. 뒤에 단짝이 바뀌어도 그 일은 그 아이와 있던 일이다.
// 그달에 절교까지 했으면 절교하기 전의 단짝이다.
const friendAt = (s, turn = s.turn) => calledName(buddyAt(s, partings(s).includes(turn) && turn < s.turn ? turn - 1 : turn)),
  // 그달의 단짝과 나중에 절교했나
  partedSince = (s, turn) => partings(s).some((t) => t >= turn && friendAt(s, turn) === calledName(buddyAt(s, t - 1)))
// 큰일마다 나오는 다른 아이 둘. 일이 바뀌면 이름도 바뀐다.
const castNames = [
  ['지호', '현준', '승민', '태윤', '재민', '윤호', '성빈', '건우', '정후'],
  ['예나', '지유', '수아', '민서', '가은', '유진', '서영', '다은', '혜원'],
]
// 이름이 아홉이면 큰일 넷 뒤에 앞에서 친해진 아이 이름이 처음 보는 아이한테 또 붙는다. 새로 시작한 집(flags.names 4부터)은 열셋 가운데 고른다.
const moreCast = [
  ['병찬', '경호', '진성', '종민'],
  ['주희', '세미', '미나', '효정'],
]
const castName = (s, n) => {
  // 우리 아이와 첫 글자가 같으면(지우와 지유) 글에서 누가 누구인지 헷갈린다.
  const side = s.family.girl ? 1 : 0
  let names = [...castNames[side], ...(s.flags?.names >= 4 ? moreCast[side] : [])].filter((x) => x[0] !== s.name[0])
  const now = affairNow(s),
    began = (id) => s.seen?.[affairs[id]?.open] ?? Infinity
  if (s.flags?.names >= 2) return freshPair(s, now, names, began)[n]
  // 전학 오기 전 학교에서 부딪힌 아이가 새 학교에 또 있으면 안 된다(affairs.js 의 affairMoved 가 적는다). 남는 이름이 모자라면 예전처럼 고른다.
  const faces = (began(now) > s.flags?.newSchool && s.flags.oldFaces) || [],
    fresh = names.filter((x) => !faces.includes(x)),
    apart = faces.length > 0 && fresh.length > 1
  if (apart) names = fresh
  // 앞의 큰일 둘에서 나온 아이는 뺀다. 신고한 아이가 다음 해에 스터디를 같이 하자고 하면 말이 안 된다.
  const before = Object.keys(s.affairs || {})
    .filter((id) => id !== now && began(id) < began(now) && !(apart && began(id) <= s.flags.newSchool))
    .sort((a, b) => began(a) - began(b))
    .slice(-2)
  for (const id of before) {
    const pair = castPair(s, id, names)
    const rest = names.filter((x) => !pair.includes(x))
    if (rest.length > 1) names = rest
  }
  return castPair(s, now, names)[n]
}
// 앞의 모든 큰일에 나온 아이를 뺀다. 이름이 모자라면 오래전에 나온 아이부터 다시 쓰고, 끝내 틀어진 아이는 맨 나중에 쓴다.
// 다투고 갈라선 아이가 두 해 뒤에 처음 보는 단짝으로 나오면 말이 안 된다.
const nameless = ['left', 'accused', 'night', 'debt', 'sick', 'ai', 'hakwon', 'voice', 'granny', 'floor', 'susi', 'fee', 'rival']
// 심부름을 시키던 일(boss)은 둘째 아이도 우리 애를 신고했거나 같이 당한 아이라 둘 다 맨 나중으로 보낸다.
const freshPair = (s, now, names, began) => {
  const met = {},
    // 전학 오기 전 학교에서 부딪힌 아이는 새 학교에서 맨 나중에 쓴다(affairs.js 의 affairMoved).
    gone = (id, x) => began(id) > s.flags.newSchool && !!s.flags.oldFaces?.includes(x),
    pairOf = (id) => {
      const rank = (x) => (gone(id, x) ? 1000 : (met[x] ?? -1)),
        left = [...names].sort((a, b) => rank(a) - rank(b)),
        fresh = left.filter((x) => rank(x) < 0)
      return castPair(s, id, fresh.length > 1 ? fresh : left.slice(0, 2))
    }
  Object.keys(s.affairs || {})
    .filter((id) => id !== now && !nameless.includes(id) && began(id) < began(now))
    .sort((a, b) => began(a) - began(b))
    .forEach((id, i) => pairOf(id).forEach((x, k) => (met[x] = Math.max(met[x] ?? 0, (k === 0 || id === 'boss') && s.affairs[id] === 'bad' ? i + 100 : i))))
  return pairOf(now)
}
const castPair = (s, id, names) => {
  const from = Math.floor(randomAt(s.seed, 'cast/' + id) * names.length)
  return [0, 1].map((k) => names[(from + k) % names.length])
}
// 짝사랑이 퍼진 일(leak)의 그 애는 첫사랑으로 여러 해 이어지는 아이와 다른 아이다. 예전부터 있던 장갑 이야기(hearts.js 의 gloves)만 같은 아이로 이어진다.
const crushName = (s) => {
  const pool = crushNames[s.family.girl ? 1 : 0],
    name = otherName(s, pool, 'crush')
  if (![affairAside, s.affair?.id, s.omen?.id].includes('leak') || typeof hearts === 'undefined' || hearts.is(s, 'gloves')) return name
  return pool.find((n) => n !== name && !soundsLike(s, n))
}
// 이웃도 이사를 가면 바뀐다. 카레 사진을 보고 따라 이사 온 집만 옛 이웃 그대로다.
// 소식을 전해 주는 이웃집 아이는 집마다 다른 이름이다. flags.names 가 3보다 작은 옛 저장은 부르던 이름(민준) 그대로 부른다.
const neighborNames = ['민준', '선우', '규민', '동현', '세준', '기범', '창민', '형준']
const neighborOf = (s, key, not) => {
  const names = neighborNames.filter((n) => n !== not && !soundsLike(s, n))
  return names[Math.floor(randomAt(s.seed, 'name/' + key) * names.length)]
}
const firstNeighbor = (s) => (s.flags?.names >= 3 ? neighborOf(s, 'neighbor') : soundsLike(s, '민준') ? '현우' : '민준')
const formerNeighbor = (s) => s.flags?.neighborsBefore?.at(-1) ?? firstNeighbor(s)
const neighborFollowed = (s) => s.seen?.['z-moved-neighbor'] != null && s.seen['z-moved-neighbor'] >= (s.flags?.moved ?? 0)
const neighborName = (s) => {
  const old = firstNeighbor(s), before = s.flags?.neighborsBefore
  if (s.flags?.moved == null) return old
  if (neighborFollowed(s)) return formerNeighbor(s)
  // 첫 이사와 옛 저장에서는 이미 들은 이름을 지킨다. 다음 이사부터는 전에 만난 이웃과 겹치지 않게 한다.
  if (before?.length > 1)
    return otherName(s, neighborNames.filter((n) => !before.includes(n)), 'neighbor/' + s.flags.moved) ??
      neighborOf(s, 'neighbor/' + s.flags.moved, before.at(-1))
  return s.flags?.names >= 3 ? neighborOf(s, 'neighbor/new', old) : ['현우', '건우'].find((n) => n !== old && !soundsLike(s, n))
}
function leaveTown(s) {
  const neighbor = neighborName(s)
  for (const x of s.after || []) x.beforeMove ??= neighbor
  // 첫 이사를 이미 마친 옛 저장도 원래 옆집 이름은 안다.
  ;(s.flags.neighborsBefore ||= s.flags.moved == null ? [] : [firstNeighbor(s)]).push(neighbor)
  s.flags.moved = s.turn
}
// 이웃 아이는 옛 학교에 그대로 있고 우리 아이만 전학한 집(affairs-a.js 의 leftMoved). 이사하면서 전학한 집은 이웃도 새로 만난다.
const neighborApart = (s) => s.flags?.newSchool != null && s.flags.newSchool !== s.flags.moved
// 반 단톡방이나 반 모임에서 말하는 엄마. 전학한 집의 새 반에는 {이웃} 엄마가 없다.
// 학부모 모임이 갈라진 뒤에도 다시 말을 틀 때(w-moms-later)까지는 {이웃} 엄마에게 묻지 않는다.
const classMom = (s) => (neighborApart(s) || (s.affairs?.moms === 'bad' && s.seen?.['w-moms-later'] == null) ? '반 엄마' : '{이웃} 엄마')
function subjectBy(s, best) {
  const core = [0, 1, 2, 3, 4].map((i) => [s[skills[i]] ?? 0, i])
  core.sort((a, b) => (best ? b[0] - a[0] : a[0] - b[0]))
  return skills[core[0][1]]
}
const raisedByMom = (s) => s.elder?.mom == null || !!s.elder.mom,
  grewElsewhere = (s) => !!townShort(s.elder?.area) && s.elder.area !== s.area
const nameTags = {
  // 앞 회차에서 키운 아이. {첫째}는 이름, {형}은 둘째가 부르는 말이다. 둘째를 키우는 집에서만 쓴다.
  첫째: (s) => (s.elder ? calledName(s.elder.name) : '첫째'),
  첫째이름: (s) => s.elder?.name || '첫째',
  // 앞 회차의 결말에서 내가 하던 일. 회사에 다니는 부모의 이야기와 어긋나지 않게 예전 일로만 적는다(heir.js 의 hadJob).
  첫일: (s) => s.elder?.job || '회사원',
  형: (s) => (s.elder?.girl ? (s.family.girl ? '언니' : '누나') : s.family.girl ? '오빠' : '형'),
  // 앞 회차의 아이가 부모가 된 집에서 나를 키운 분, 곧 앞 회차의 나다. {내부모}는 내가 부르는 말, {집어른}은 ‘할머니’나 ‘할아버지’, {다른어른}은 그 짝이다.
  // {동네어른}은 아이가 부르는 말이다. 그냥 ‘할머니’라고 하면 {짝}네 할머니와 헷갈려서 ‘은평구 할머니’나 ‘외할머니’로 적는다.
  // {이맘때}는 지금 아이의 학년이던 때의 나다(backthen.js).
  이맘때: (s) => grades[year(s)] + ' 때',
  내부모: (s) => (raisedByMom(s) ? '엄마' : '아빠'),
  집어른: (s) => (raisedByMom(s) ? '할머니' : '할아버지'),
  다른어른: (s) => (raisedByMom(s) ? '할아버지' : '할머니'),
  동네어른: (s) => (grewElsewhere(s) ? townShort(s.elder.area) + ' ' : s.family.mom ? '외' : '친') + (raisedByMom(s) ? '할머니' : '할아버지'),
  // 나와 같이 자란 앞앞 회차의 아이. {형제}는 내가 부르는 말, {이모}는 우리 아이가 부르는 말이다.
  형제: (s) => (s.elder?.sib?.girl ? (s.family.mom ? '언니' : '누나') : s.family.mom ? '오빠' : '형'),
  이모: (s) => (s.elder?.sib?.girl ? (s.family.mom ? '이모' : '고모') : s.family.mom ? '외삼촌' : '큰아빠'),
  아이: (s) => calledName(s.name),
  이름: (s) => s.name,
  나: (s) => (s.family.mom ? '엄마' : '아빠'),
  다른부모: (s) => (s.family.mom ? '아빠' : '엄마'),
  짝: (s) => (s.family.mom ? '남편' : '아내'),
  // 남해와 홍천은 군이라 구청이 없다. 세종은 시청 밑에 구가 없다.
  구청: (s) => (countryside(s) ? '군청' : s.area === 13 ? '시청' : '구청'),
  딸: (s) => (s.family.girl ? '딸' : '아들'),
  친구: (s) => calledName(buddyName(s)),
  // 한 반이어야 말이 되는 이야기에 나오는 친구. 단짝과 반이 갈린 해에는 옆자리 아이가 대신 나온다(klass.js).
  반친구: (s) => {
    const row = typeof klass === 'undefined' ? null : klass.buddyIn(s)
    return calledName(row && !row.same ? castName(s, 1) : buddyName(s))
  },
  친구이름: (s) => buddyName(s),
  // 우리 집 냉장고를 처음 연 날의 단짝. 그 뒤로 전학을 가도 이 아이 이야기는 이 아이 이야기다.
  단짝: (s) => calledName(buddyAt(s, s.seen?.['f-fridge'] ?? s.turn)),
  옛친구: (s) => calledName(previousBuddy(s)),
  초대한친구: (s) => calledName(s.flags?.invitedPal?.name ?? previousBuddy(s)),
  // 절교한 채로 멀어진 단짝. 그 일이 끝난 뒤의 글에서만 쓴다.
  // 두 번 절교한 집에서는 지금 읽는 큰일에서 멀어진 아이다.
  멀어진친구: (s) => {
    const at = s.seen?.[affairs[affairAside]?.bad]
    return calledName(buddyAt(s, (partings(s).includes(at) ? at : (s.flags?.parted ?? s.turn + 1)) - 1))
  },
  // 지금 벌어진 큰일에서 부딪히는 아이와, 그 사이에 낀 아이
  상대: (s) => calledName(castName(s, 0)),
  셋째: (s) => calledName(castName(s, 1)),
  그애: (s) => calledName(crushName(s)),
  그애이름: (s) => crushName(s),
  이웃: (s) => calledName(neighborName(s)),
  이웃이름: (s) => neighborName(s),
  동네: (s) => townShort(s.area),
  학교: (s) => s.school || '고등학교',
  // 중학교 때 냉장고에 적어 붙인 고등학교. 영재학교 발표를 기다리는 동안에는 과학고가 아니라 그 학교다(highs.js 의 aimNote 와 같다).
  목표학교: (s) => {
    const kind = s.high?.aim,
      gift = s.high?.sent?.gift
    return kind ? highName(s, kind === 'sci' && gift && gift.in == null ? 'gift' : kind) : '가고 싶은 고등학교'
  },
  // 일반고로 옮긴 집의 전에 다니던 고등학교
  옛학교: (s) => {
    const kind = s.high?.left?.[1] ?? (s.flags?.leftJasa != null ? 'jasa' : ''),
      sent = s.high?.sent
    return kind ? highName(s, kind === 'sci' && sent?.gift?.in ? 'gift' : kind === 'work' && !sent?.work?.in && sent?.job?.in ? 'job' : kind) : '전에 다니던 학교'
  },
  // 고1 봄에 아이가 책상 앞에 붙인 대학과, 그 옆에 붙인 조금 가까운 대학
  목표: (s) => colleges[goalOf(s)].title,
  가까운목표: (s) => colleges[nearGoal(s)].title,
  약한과목: (s) => subjectBy(s, false),
  강한과목: (s) => subjectBy(s, true),
  친정: (s) => (s.family.mom ? '친정' : '본가'),
  시댁: (s) => (s.family.mom ? '시댁' : '처가'),
}
const townShort = (i) =>
  ['은평구', '대치동', '목동', '분당', '수성구', '남해', '해운대', '중계동', '평촌', '둔산동', '봉선동', '영통', '송도', '세종', '홍천'][i]
// 짝을 적지 않은 '{짝}이었다'도 받침을 보고 '아내였다'로 바로잡는다.
const tagPattern =
  /\{([가-힣]+)\}(?:(이에요\/예요|이랑\/랑|으로\/로|이네\/네|이야\/야|이라\/라|이다\/다|이\/가|은\/는|을\/를|과\/와|아\/야)|(이었|이에요|이예요|이고|이지|이면|이든|이나|이니|이잖|이야(?!기)|이네|이라|이랑|이다)(?!\/))?/g
const openEnd = { 이었: '였', 이에요: '예요', 이예요: '예요' }
// extra 는 그 자리에서만 쓰는 이름표다. 예: tell(s, '{과목} 학원', { 과목: '수학' })
// 기차역도 지하철역도 없는 동네에서는 터미널이나 정류장에서 만난다. 시골집과 세종이 같이 쓴다.
const stopWords = [
  ['지금 역 앞이에요', '지금 터미널 앞이에요'],
  ['그럼 역 앞에서 봐', '그럼 터미널 앞에서 봐'],
  ['역 앞까지 같이', '터미널 앞까지 같이'],
  ['역 앞 벤치에 앉았다가', '터미널 앞 벤치에 앉았다가'],
  ['역에서 받은 5만 원', '터미널에서 받은 5만 원'],
  ['갈아타는 역에서', '갈아타는 정류장에서'],
  ['역까지 차로 데리러', '정류장까지 차로 데리러'],
  ['역 앞에서 기다린다', '정류장에서 기다린다'],
  ['역 앞에서 {아이}을/를 기다리다가', '정류장에서 {아이}을/를 기다리다가'],
]
// 남해 집은 방파제 앞, 홍천 집은 산 밑의 마당 있는 집이다. 베란다도 엘리베이터도 경비실도 없어서, 아파트를 두고 쓴 글은 그 집에서 이렇게 읽는다.
// 할머니 댁, 회사, 병원, 학교의 엘리베이터는 그대로 둔다. 통째로 아파트 얘기인 글은 여기서 바꾸지 않고 그 집에 안 보낸다.
const yardWords = [
  ...stopWords,
  ['베란다를 두 번 닦았다', '마당을 두 번 쓸었다'],
  ['베란다 상자', '창고 상자'],
  ['베란다에서 나온 내 옛날', '창고에서 나온 내 옛날'],
  ['베란다로', '마당으로'],
  ['베란다가', '마당이'],
  ['베란다를', '마당을'],
  ['베란다는', '마당은'],
  ['베란다랑', '마당이랑'],
  ['베란다와', '마당과'],
  ['베란다', '마당'],
  ['아파트 모임에', '마을 모임에'],
  ['안 오는 아파트 뒤쪽에서만', '안 오는 마을 회관 뒤쪽에서만'],
  ['둘이 아파트 입구까지', '둘이 마을 입구까지'],
  ['아파트 뒤 내리막', '마을 회관 뒤 내리막'],
  ['아파트만 두 바퀴', '동네만 두 바퀴'],
  ['옆 동 놀이터까지', '동네 놀이터까지'],
  ['옆 건물 계단에서', '마을 회관 계단에서'],
  ['계단에 대고 물었더니 공원이라는 소리만 올라왔다', '등에 대고 물었더니 공원이라는 소리만 들렸다'],
  ['데리고 내려왔다가 둘이 바퀴에 바람만 넣고 올라왔다', '데리고 나왔다가 둘이 바퀴에 바람만 넣고 들어왔다'],
  ['같이 내려가서 자전거에', '같이 나가서 자전거에'],
  ['관리비 고지서', '전기 요금 고지서'],
  ['관리비가 더는 안 줄어서', '전기 요금이 더는 안 줄어서'],
  ['월세와 관리비', '월세와 공과금'],
  ['월세, 관리비, ', '월세, 전기 요금, '],
  ['관리비, 보험료', '전기 요금, 보험료'],
  ['관리비 낼 돈이 빠듯하다', '월세 낼 돈이 빠듯하다'],
  ['관리비', '수도세'],
  ['엘리베이터에서 만난 같은 반 엄마가', '버스에서 만난 같은 반 엄마가'],
  ['어제 엘리베이터에서 방귀', '어제 버스에서 방귀'],
  ['나도 엘리베이터를 기다리는 동안', '나도 버스를 기다리는 동안'],
  ['열지 말고 밑에서 손 한번', '열지 말고 대문 앞에서 손 한번'],
  ['나도 창문을 올려다보는 버릇이', '나도 창문부터 보는 버릇이'],
  ['위층이 쿵쿵거려서', '옆집 개가 자꾸 짖어서'],
  ['셋이 분리수거장까지 몇 번을 날랐다', '셋이 마을 재활용 모으는 데까지 몇 번을 날랐다'],
  ['분리수거장', '재활용장'],
  ['첫 주에는 지하철을 타고', '첫 주에는 시외버스를 타고'],
  ['경비 아저씨 옆에', '가게 아저씨 옆에'],
  ['경비 아저씨가 나서서', '가게 아저씨가 나서서'],
  ['우리 아파트 계단을 오르내린다. 간 김에 내 택배도 들고 올라왔다', '우리 집 앞 방파제를 오르내린다. 온 김에 내 택배도 들고 왔다'],
  ['엘리베이터에서 만났다. 둘 다 “더우시죠” 하고는 층수만 봤다', '버스 정류장에서 만났다. 둘 다 “더우시죠” 하고는 버스 오는 쪽만 봤다'],
  ['우리 아파트 자리가', '우리 동네 자리가'],
  ['아파트 자리가', '동네 자리가'],
  ['아파트를 한 바퀴 도니', '방파제를 한 바퀴 도니'],
  ['그냥 아파트를 한 바퀴 돌았다. 우리 동 앞', '그냥 동네를 한 바퀴 돌았다. 우리 집 앞'],
  ['똑같은 이마로 엘리베이터에 탔다', '똑같은 이마로 대문을 나섰다'],
  ['아파트 두 동 건너에서', '두 집 건너에서'],
  ['엘리베이터 문이 닫힐 때 보니 {친구}', '대문을 닫으면서 보니 {친구}'],
  ['엘리베이터 거울만 보면 앞머리를 만진다. 사람이 타면', '현관 거울만 보면 앞머리를 만진다. 사람이 오면'],
  ['엘리베이터 거울을', '현관 거울을'],
  ['다음 날 엘리베이터 문이 열리자 {아이}이/가 냅다', '다음 날 대문 앞에서 옆집 아저씨를 보자마자 {아이}이/가 냅다'],
  ['엘리베이터 문이 닫히는데 {이웃}', '버스 문이 닫히는데 {이웃}'],
  ['우리 층도 아니었다. 계단으로 두 층을 걸어 올라갔다', '우리 정류장도 아니었다. 두 정거장을 걸어서 왔다'],
  ['내가 타 있으면 다음 엘리베이터를', '내가 타 있으면 다음 버스를'],
  ['웃는 소리가 1층까지', '웃는 소리가 골목 끝까지'],
  ['{그애}이/가 1층에서 손을', '{그애}이/가 대문 앞에서 손을'],
]
const flatWord = /베란다|아파트|경비 아저씨|엘리베이터|1층|우리 층|역 앞|역에서|역까지 차로|옆 동 놀이터|옆 건물 계단|계단에 대고|바퀴에 바람만|같이 내려가서 자전거|관리비|밑에서 손 한번|위층이 쿵쿵|분리수거장|첫 주에는 지하철/
// 홍천에는 바다가 없다. 방파제가 나오는 두 줄만 먼저 바꾸고 나머지는 같은 표를 쓴다.
const hillWords = [
  ['우리 아파트 계단을 오르내린다. 간 김에 내 택배도 들고 올라왔다', '우리 집 뒤 산길을 오르내린다. 온 김에 내 택배도 들고 왔다'],
  ['아파트를 한 바퀴 도니', '둑길을 끝까지 갔다 오니'],
  ...yardWords,
]
// 세종에는 지하철이 없다. 아파트는 그대로 두고 타는 것만 버스로 읽는다. ‘지하철역 표지판’ 같은 일 이름은 안 바꾼다.
const railTails = { 을: '를', 이: '가', 은: '는', 에서: '에서', 로: '로' }
const railTold = (text) =>
  /지하철|역 앞|역에서|역까지 차로/.test(text)
    ? stopWords.reduce((t, [from, to]) => t.replaceAll(from, to), text).replace(/지하철(을|이|은|에서|로)(?![가-힣])/g, (_, tail) => '버스' + railTails[tail])
    : text
// 송도는 바다를 메운 평지라 산도 언덕도 강도 없다. 그런 데를 오가는 글은 그 집에서 공원과 바람으로 읽는다.
const shoreWords = [
  ['둘이 뒷산에 갔다. 내려오는 길에', '둘이 공원에 갔다. 돌아오는 길에'],
  ['둘이 뒷산에 올라간다', '둘이 공원을 끝까지 걷는다'],
  ['뒷산에 간 첫 주에는', '공원에 간 첫 주에는'],
  ['뒷산에 올라가 소원을', '해돋이공원에 가서 소원을'],
  ['둘이 강가에 다녀왔다', '둘이 공원에 다녀왔다'],
  ['강가에 돗자리를', '공원에 돗자리를'],
  ['강가에서 {짝}', '공원에서 {짝}'],
  ['언덕에서 미끄러졌다', '모퉁이에서 미끄러졌다'],
  ['오르막에서는 둘 다 내려서 끌고 올라갔다', '맞바람이 셀 때는 둘 다 내려서 끌고 갔다'],
  ['자전거로 내리막을 내려오는', '자전거로 지하 주차장 길을 내려오는'],
  ['아파트 뒤 내리막이라는', '지하 주차장 내리막이라는'],
  ['학교 앞 내리막에서', '학교 앞 횡단보도에서'],
  ['개천에 거품이', '공원 물길에 거품이'],
  ['언덕 없는 데', '바람 안 부는 데'],
  ['“언덕이 왜?”', '“바람이 왜?”'],
  ['학교가 언덕 위잖아. 여름마다 등이 다 젖어.” 여름 교복을 두 벌 더', '학교는 가는 길에 바람이 너무 세. 겨울마다 귀가 얼어.” 귀마개를 두 개나'],
  ['마트 갈 때도 언덕 피해서', '마트 갈 때도 바람 피해서'],
  ['“평지로 가면', '“안 춥게 가면'],
  ['이번에도 오르막길부터', '이번에도 바람부터'],
  ['언덕 없는 학교가', '바람 덜 부는 학교가'],
  ['언덕 있는 학교는', '바람 센 학교는'],
  ['언덕이 있는지만', '바람이 센지만'],
]
const shoreTold = (text) => (/뒷산|강가|언덕|오르막|내리막|개천|평지로/.test(text) ? shoreWords.reduce((t, [from, to]) => t.replaceAll(from, to), text) : text)
const yardTold = (s, text) =>
  flatWord.test(text) ? (s.area === 5 ? yardWords : hillWords).reduce((t, [from, to]) => t.replaceAll(from, to), text) : text
// 방 하나를 줄여 옮긴 집(h-broke)의 부부는 거실 책장 뒤에서 잔다. 이 집에는 안방이 없다. 긴 말부터 바꾼다.
const nookWords = [
  ['안방을 내드리고 나는 거실에서', '책장 뒤 자리를 내드리고 나는 소파에서'],
  ['안방을 내드리고 나는 거실에', '책장 뒤 자리를 내드리고 나는 소파 밑에'],
  ['안방을 내드리고 우리가 거실에서', '책장 뒤 자리를 내드리고 우리가 소파 밑에서'],
  ['안방까지 내주고 우리는 거실에서', '책장 뒤 자리까지 내주고 우리는 소파 밑에서'],
  ['안방 문을 열어 준다', '서랍장을 보여 준다'],
  ['하필 안방 변기는 어제 막혔다', '이 집에는 화장실이 하나뿐이다'],
  ['안방 변기가 막혀서', '화장실이 하나뿐이라'],
  ['안방으로 도망쳐서 문틈', '{아이} 방으로 도망쳐서 문틈'],
  ['거실과 안방을', '제 방과 거실을'],
  ['안방을 돈다', '거실을 돈다'],
  ['안방 앞', '거실 책장 앞'],
  ['안방 문을 열었다', '거실 책장을 두드렸다'],
  ['안방 문을 열고', '책장 옆으로 와서'],
  ['안방 문을 닫고', '책장 뒤에서'],
  ['안방 문', '거실 책장'],
  ['안방 스위치', '거실 스위치'],
  ['안방 구석', '거실 구석'],
  ['안방 침대', '우리 이불'],
  ['안방 서랍', '거실 서랍'],
  ['안방 옷장', '옷장'],
  ['안방 장롱', '장롱'],
  ['안방 화장실', '화장실'],
  ['안방으로', '책장 뒤로'],
  ['안방이', '책장 뒤가'],
  ['안방은', '책장 뒤는'],
  ['안방을', '책장 뒤를'],
  ['안방과', '책장 뒤와'],
  ['안방', '책장 뒤'],
]
// 할머니 댁이나 아랫집의 안방, 시험 상으로 안방을 걸던 이야기는 그대로 둔다.
const otherRoom = /할머니 댁 안방|아기|안방 준다|안방을 내준다|안방은 됐|안방도 별거|안방을 받|천둥만 치면 베개/
const nookTold = (text) => (text.includes('안방') && !otherRoom.test(text) ? nookWords.reduce((t, [from, to]) => t.replaceAll(from, to), text) : text)
// 우리 아이가 반장인 해에는 반장 엄마가 나거나 {짝}이다. 그 해의 글에는 같은 반 엄마가 대신 나온다.
const leadTold = (s, text) =>
  text.includes('반장') && s?.seen && thisGrade(s, 'c-burger')
    ? text.replaceAll('반장 엄마', '같은 반 엄마').replaceAll('반장네', '같은 반 친구네')
    : text
function tell(s, text, extra = null) {
  const raw = leadTold(s, String((typeof text === 'function' ? text(s) : text) ?? '')),
    home = s?.flags?.small ? nookTold(raw) : raw,
    body = !s ? home : s.area === 12 ? shoreTold(home) : !railless(s) ? home : countryside(s) ? yardTold(s, home) : railTold(home)
  return body.replace(tagPattern, (whole, tag, pair, stem) => {
    const word = extra?.[tag] ?? nameTags[tag]?.(s)
    if (word == null) return whole
    if (stem) return word + (hasTail(word) ? stem : (openEnd[stem] ?? stem.slice(1)))
    return word + (pair ? particle(word, pair) : '')
  })
}
// 이야기의 조건과 글에서 함께 쓰는 짧은 물음
const has = (s, slot) =>
  (s.board || []).some((k) => k === slot || (!slot.includes(':') && k.split(':')[0] === slot))
const lessonKind = (key) => ['academy', 'tutor', 'live'].includes(key.split(':')[0])
const lessonCount = (board) => board.filter(lessonKind).length
const lessonsOf = (s) => lessonCount(s.board || [])
// 학원이나 과외를 한 달이라도 시켜 본 집인가. 처음부터 안 보낸 집의 빚은 학원비 탓이 아니다.
const everTaught = (s) => lessonsOf(s) > 0 || s.count?.cut > 0 || (s.history || []).some((h) => lessonCount(h.board || []) > 0)
// 학교에 나가는 주인가. 학교에서 벌어지는 줄은 방학과 재수하는 해에 나오지 않는다.
const classWeek = (s) => year(s) < 10 && !isVacation(s) && !schoolOut(s)
// 붙은 대학이 있는 집인가. 재수해서 붙은 겨울에 아직 못 붙은 집처럼 말하는 줄을 거른다.
const hasCollege = (s) => !!s.offers?.length || s.registered != null || juniorWon(s)
// 성취도를 시험지, 학기 성적표와 집에서 하는 대화에서 똑같이 읽는다.
const scoreLetter = (score) => (score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'E')
// 시험지를 만든 뒤에만 이번 달 점수를 읽는다. 지난 시험이나 학기 성적을 대신 쓰지 않는다.
const thisExam = (s) => {
  const slip = s.marksLog?.at(-1)
  return slip?.turn === s.turn ? slip.rows || [] : []
}
const roughExam = (rows) => rows.some((r) => r.score < 75 && (r.band == null || r.band >= 3))
const goodExam = (rows) => rows.some((r) => r.score >= 85 || (r.band != null && r.band <= 2))
// 성적표에 찍힌 내신 등급의 평균. 성적표가 없으면 0이다.
const recordedGrade = (s) => mean((s.academic || []).flatMap((r) => r.rows.map((q) => q.band).filter(Boolean)))
const on = (s, flag) => {
  const v = s.flags?.[flag]
  return v === true || (typeof v === 'number' && v >= s.turn) || (flag === 'jobless' && jobHunting(s))
}
// 한 달만 쉬기로 한 집(w-sick-work 의 첫째 보기)은 그달과 다음 달까지 본다.
const onWorkLeave = (s) => on(s, 'onLeave') || (on(s, 'sickRest') && s.turn <= s.seen['w-sick-work'] + 1)
// 끝난 뒤에 보기를 다시 물어볼 이야기만 자리 번호를 남긴다. 다른 보기가 끼어들었거나
// 뜻대로 되지 않은 날은 원래 보기를 실행한 날로 치지 않는다. 옛 저장은 같은 달의 기록과 대조한다.
function pastChoice(s, id) {
  const turn = s.seen?.[id]
  if (turn == null) return -1
  const kept = s.storyAnswers?.[id]
  if (kept?.turn === turn) return kept.i
  // 다른 꼴로 겪은 날은 그 꼴의 제목과 보기로 찾는다.
  const story = storyOf(id) && faceTale(s, storyOf(id))
  if (typeof story?.title !== 'string') return -1
  const title = tell(s, story.title)
  const log = (s.log || []).find((r) => r.turn === turn && r.title === title) ||
    s.album?.find((r) => r.turn === turn && r.title === title)
  if (!log?.body) return -1
  // 일지에 적을 때는 대사만 있는 보기의 바깥따옴표를 뺀다. 따옴표가 남은 옛 기록도 읽는다.
  return story.pick.findIndex((p) => {
    if (p.risk || typeof p.say !== 'string') return false
    const said = tell(s, p.say)
    return log.body.startsWith(bareSay(said) + ' → ') || log.body.startsWith(said + ' → ')
  })
}

// 제 폰이 있는 아이인가. 폴더폰도 된다. 폰이 없던 집은 중2 봄에 산다(course.js 의 phoneLine). 사는 줄이 나오기 전에는 없는 것으로 치고, 5월부터는 어느 집이나 있는 것으로 친다.
const hasCell = (s) => on(s, 'phone') || on(s, 'folder') || s.turn >= 62
// 카톡이 되는 휴대폰이 있나
const hasSmart = (s) => on(s, 'phone') || s.turn >= 62
// 이번 학년에 겪은 이야기인가
const thisGrade = (s, id) => s.seen?.[id] != null && Math.floor(s.seen[id] / 12) === Math.floor(s.turn / 12)
// 반 단톡방에 글을 쓰는 아이인가. 사진 놀림을 못 막은 집(affairs-l.js 의 w-meme-bad)의 아이는 단톡방에서 나와 그 학년에는 다시 안 들어간다.
const inClassChat = (s) => hasSmart(s) && !thisGrade(s, 'w-meme-bad')
// 희망퇴직한 {짝}은 새 회사 첫 월급날(f-newcard)이 올 때까지 쉬는 중이다. 뒷이야기가 밀리면 월급이 반으로 주는 여섯 달보다 길어진다.
const jobHunting = (s) =>
  s.seen?.['f-threepm'] != null && [...(s.due || []), ...(s.queue || [])].some((d) => ['f-apron', 'f-library', 'f-newcard'].includes(d.id))
// 학교 시험은 버리고 수능만 보기로 한 집. 고2 때(d-bet)나 고3 봄(u-nosusi)에 정하고, 여름에 풀거나 9월 원서 앞에서 마음을 바꾼다(senior.js 의 turned).
const csatOnly = (s) => on(s, 'jeongsi') && year(s) < 10 && s.turn < 115
// 시골집에서 옛 동네 엄마가 옆집으로 이사 온 뒤(z-moved-neighbor)로는 우리를 모르는 이웃이 앞집뿐이다.
const sideDoor = (s) => (countryside(s) && neighborFollowed(s) ? '앞집' : '옆집')
// 수시 원서를 한 칸만 쓰겠다던(u-nosusi) 아이가 아무 말 없이 여섯 칸을 채워 온 집인가. 6월에 셋이 원서 얘기를 한 집(u-june)은 벌써 안다.
const boxFilled = (s) => on(s, 'oneBox') && s.seen['u-june'] == null
// 아이 생일은 10월이다. 생일 이야기는 한 해에 하나만 온다. 11월까지 오는 것이 있어서 지난달도 본다.
const birthdayTold = (s, id) => ['s-party', 'n-birthday', 'b-gift', 'c-daypass', 'h-birthday'].some((k) => k !== id && s.turn - s.seen[k] < 2)
// 결혼기념일은 10월이다. 이달에 벌써 그 얘기가 나왔거나 곧 나오나. 내리막의 줄은 무슨 말을 했는지 안 남아서 나온 때만 본다.
const weddingTold = (s) =>
  s.seen['f-anniversary'] === s.turn ||
  s.queue.some((q) => q.id === 'f-anniversary') ||
  s.slides?.couple?.told >= s.turn * 4 ||
  Object.keys(s.feed || {}).some((i) => s.feed[i] === s.turn && /결혼기념일/.test(feedLines[i]?.t))
// 효과 글: '신뢰+3 현금-5'. 이야기에서는 화면 이름을, 코드에서는 예전 이름을 쓴다.
const effectAlias = {
  의욕: '열정',
  기분: '열정',
  피곤: '피로',
  짜증: '예민',
  꾸준: '성실',
  스스로: '자율',
  운: '행운',
  짝신뢰: '다른신뢰',
  짝체력: '배우자',
  돈: '현금',
  수리: '수학',
  언어: '국어',
  탐구: '과학',
}
const statNames = {
  열정: '{이름} 의욕',
  피로: '{이름} 피곤함',
  스트레스: '{이름} 스트레스',
  성실: '{이름} 꾸준함',
  집중: '{이름} 집중력',
  자율: '{이름} 스스로 하기',
  친구: '{이름} 친구 사이',
  신뢰: '{이름} ♥ 나 사이',
  다른신뢰: '{이름} ♥ {짝} 사이',
  부부: '우리 부부 사이',
  체력: '내 체력',
  예민: '내 짜증',
  배우자: '{짝} 체력',
  행운: '수능 날 운',
  정보: '입시 정보',
  현금: '통장',
  대학통장: '대학 통장',
  국어: '국어',
  수학: '수학',
  영어: '영어',
  사회: '사회',
  과학: '과학',
  표현: '예체능',
  인문: '글과 사회에 관심',
  자연: '수학과 과학에 관심',
  의약: '생명과 건강에 관심',
  예술: '예체능에 관심',
}
const badWhenHigh = ['피로', '스트레스', '예민']
function readEffects(str) {
  return [...String(str || '').matchAll(/([가-힣]+)([+-]\d+(?:\.\d+)?)/g)].map(([, k, n]) => [
    effectAlias[k] || k,
    Number(n),
  ])
}
const statName = (s, key) => tell(s, statNames[key] || key)
