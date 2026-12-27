// 화면에 나온 모든 글(이야기, 보기, 결과, 매주 줄)을 그 순간 그 집의 형편과 맞춰 본다.
//   node tests/facts.mjs            씨앗이 정해진 집들을 굴린다(1분쯤)
//   node tests/facts.mjs --part 1/3 집을 나눠서 굴린다
// 걸리면 글의 조건을 고친다. 읽어 보고 맞는 글이면 아래 fine 에 그 글의 한 구절과 까닭을 적는다.
import { engine as e, familyOf, policyOf, ways } from './engine.mjs'

const homes = 45,
  asked = process.argv.includes('--part') ? process.argv[process.argv.indexOf('--part') + 1] : '1/1',
  [part, parts] = (/^(\d+)\/(\d+)$/.exec(asked) || []).slice(1).map(Number),
  names = Object.keys(ways),
  flat = (v) => (Array.isArray(v) ? v.map(flat).join(' ') : v && typeof v === 'object' ? flat(v.text ?? v.t ?? '') : String(v ?? '')),
  // 지난 일이나 남의 일을 말하는 글은 지금 형편과 달라도 된다.
  told = /지난|작년|예전|그때|어릴 때|초등학교 때|중학교 때|몇 해|여름에|겨울에|끊|안 다니|안 보내|그만두|알아보|전단|빌/
// 읽어 보고 맞다고 확인한 글. [글의 한 구절, 까닭]
const fine = [
  ['귤 모자', '제주도에서 쓰는 모자다'],
  ['목도리까지 그려', '쪽지에 그린 그림이다'],
  ['선풍기라면서', '모터로 만든 장난감이다'],
  ['너네 집 선풍기 다음으로', '초5 때 고쳐 준 선풍기 얘기다'],
]
const rules = [
  ['채워지지 않은 자리가 있다', (s, t) => /[{}]|undefined|NaN|\[object/.test(t)],
  [
    '이름 뒤의 조사가 틀렸다',
    (s, t, x) =>
      new RegExp('(^|[^가-힣])' + x.name + (e.hasTail(x.name) ? '(는|가|를|와|랑|야|네)' : '(은|이|을|과|이랑|아|이네)') + '(?=[ ,.?!”’]|$)').test(t),
  ],
  [
    '제 폰이 없는데 제 폰을 쓴다',
    (s, t, x) => !e.hasCell(s) && new RegExp(x.name + '(이|이가|가)? (휴대폰|폰)(을|이|에|만|으로)|' + x.name + '한테서 (문자|카톡)').test(t) && !told.test(t) && !/사 (달|주)|갖고 싶/.test(t),
  ],
  [
    '계절이 안 맞는다',
    (s, t) => {
      const m = e.month(s)
      return ((m === 12 || m <= 2) && /모기|에어컨|수박|매미|반팔|선풍기/.test(t)) || (m >= 5 && m <= 9 && /붕어빵|귤|눈사람|패딩|첫눈|목도리|핫팩/.test(t)) ? !told.test(t) : false
    },
  ],
  ['학원을 한 번도 안 다녔는데 다니는 말을 한다', (s, t, x) => !x.taught && new RegExp('학원비(를|도) (내|냈|결제)|' + x.name + '(이|이가|가)? 학원 (가방|숙제|차)').test(t) && !told.test(t)],
  [
    '사는 동네에 없는 것이 나온다',
    (s, t, x) => {
      // 놀러 간 곳, 할머니 댁, 회사와 병원의 일은 우리 동네가 아니어도 된다.
      if (/^(w-trip|h-work|r-rise|s-parking)/.test(x.at) || told.test(t) || /할머니 댁|여행|놀러|바다 보러|회사|병원|서울|부산|제주|휴가|교실|학교/.test(t)) return false
      const flat = /엘리베이터|베란다|관리실|층간|윗집|아랫집/, sea = /방파제|갈매기|선착장|갯벌|고깃배/
      return (
        (e.countryside(s) && flat.test(t)) ||
        (e.railless(s) && /지하철(?!역 표지판)/.test(t)) ||
        (s.area !== 5 && s.area !== 6 && s.area !== 12 && sea.test(t)) ||
        (!e.countryside(s) && /우리 집 마당|읍내 학원|마을 회관/.test(t))
      )
    },
  ],
  ['걸어서 다니는 고등학교인데 학교에서 버스를 타고 온다', (s, t) => s.turn >= 84 && s.commute === 12 && !s.sat && /야자[^.]*버스|막차에서 (또 )?잠들|나 종점이야|눈앞에서 버스를 놓쳤/.test(t) && !told.test(t)],
  ['학교에 가는 주인데 아직 방학이라고 한다', (s, t) => e.classWeek(s) && /이대로 개학하면|방학하고 밤낮이/.test(t) && !told.test(t)],
  ['팔에 깁스를 했는데 두 팔로 하는 일을 한다', (s, t, x) => s.affair?.id === 'cast' && new RegExp('(업고|끝까지 뛰었|자전거를 (탔|타고 나))').test(t) && !told.test(t)],
  ['진로로 싸워 존댓말만 하는데 웃으며 얘기한다', (s, t) => s.cruxMute && /새벽까지 얘기했는데/.test(t)],
  ['몇 달째 학원이 없는데 학원에 돈을 내거나 특강에 다닌다', (s, t, x) => x.bare > 2 && /교재비를 어제|특강 시간표가|학원 앞에서 {아이}/.test(t) && !told.test(t)],
  ['기차역이 없는 동네에서 기차를 탄다', (s, t, x, at) => /^매주 줄/.test(at) && e.countryside(s) && /기차를 [^.]*탔|내릴 역/.test(t) && !told.test(t)],
  ['방학 첫날이나 절반이라는 말이 그때가 아닌데 나온다', (s, t) => {
    const m = e.month(s)
    return (/(?<!다음 )방학 첫날(?!처럼)/.test(t) && ![7, 12].includes(m) && !(m === 8 && s.week < 1)) || (/방학이 벌써 절반|방학이 절반/.test(t) && ![1, 8].includes(m)) ? !told.test(t) : false
  }],
  ['대학이 정해진 집에서 결과를 기다린다', (s, t) => e.hasCollege(s) && /대학 얘기를 꺼내는 애는 없|발표를 기다리|합격 예측을 돌/.test(t) && !told.test(t)],
  ['시험이 없던 달에 시험을 망쳤다고 한다', (s, t, x, at) => /^매주 줄/.test(at) && !s.sat && /시험을 망쳤다던/.test(t) && !(s.marksLog?.at(-1)?.turn === s.turn && s.marksLog.at(-1).diff < 0)],
  ['동창 모임을 그만둔 집에서 동창 모임에 나간다', (s, t) => !s.sat && s.turn >= 96 && e.pastChoice(s, 'd-gosam') === 1 && /동창 모임(에서|에 (갔|나갔))/.test(t)],
  ['시험이 없는 때에 시험이 코앞이라고 한다', (s, t) => e.examPhase(s) == null && e.year(s) < 9 && /시험이 코앞|시험이 다음 주/.test(t) && !told.test(t)],
  ['일을 줄이고 여섯 시에 나오는 집인데 둘 다 야근이라고 한다', (s, t) => [1, 2].includes(e.pastChoice(s, 'h-work-1')) && /둘 다 야근/.test(t)],
  ['차로 데려다주는 집인데 아침에 버스를 탄다', (s, t, x, at) => at === '매주 줄 morning' && s.turn < 84 && [...(s.due || []), ...(s.queue || [])].some((d) => d.id === 'a-bus') && /버스/.test(t)],
]
if (!/^\d+\/\d+$/.test(asked) || part < 1 || part > parts || parts > homes) {
  console.log(`--part 는 1/3 처럼 적는다(나누는 수는 ${homes}까지): ${asked}`)
  process.exit(1)
}
const bad = new Map()
let seen = 0,
  grown = 0
for (let i = part - 1; i < homes; i += parts) {
  const { options, seed } = familyOf(i + 900),
    s = e.startFamily({ ...options, name: ['서윤', '지우'][i % 2] }, seed),
    base = policyOf(names[i % names.length]),
    // bare 는 저녁표에 학원과 과외, 강의가 하나도 없이 지난 달 수
    x = { name: s.name, taught: false, bare: 0, turn: s.turn }
  const look = (z, t, at) => {
    if (!t) return
    seen++
    if (fine.some(([part]) => t.includes(part))) return
    x.at = at
    for (const [why, off] of rules)
      if (off(z, t, x, at)) {
        const key = why + ' · ' + at
        if (!bad.has(key)) bad.set(key, e.stamp(z) + ' ' + (z.week + 1) + '주 | ' + t.slice(0, 200))
      }
  }
  const pick = (z, v) => {
    x.taught ||= (z.board || []).some((k) => /^(academy|live|tutor)/.test(k))
    look(z, flat([v.title, v.text, v.lines]), v.id)
    const open = v.picks.filter((p) => !p.why),
      p = open[Math.floor(e.roll(z, 'facts/' + v.id + i, 0) * open.length)],
      item = z.queue.find((q) => q.kind === 'story' && q.id === v.id)
    if (p && item) {
      const c = structuredClone(z)
      look(z, p.say + ' ' + flat(e.choose(c, structuredClone(item), p.i)?.then), v.id + ' 결과')
    }
    return p?.i ?? base.pick(z, v)
  }
  for (let g = 0; s.turn < 119 && g < 9000; g++) {
    x.taught ||= (s.board || []).some((k) => /^(academy|live|tutor)/.test(k))
    const it = e.current(s)
    if (it?.kind === 'end') break
    if (it) {
      e.autoItem(s, it, { ...base, pick })
      continue
    }
    if (s.turn !== x.turn) {
      x.turn = s.turn
      x.bare = (s.board || []).some((k) => /^(academy|live|tutor|online)/.test(k)) ? 0 : x.bare + 1
    }
    const z = { ...s }
    for (const l of e.weekTick(s).lines || []) {
      look(z, l.text, '매주 줄 ' + l.act)
      // 휴직한 동안에는 내가 회사에 앉아 있는 줄이 안 나온다.
      if ((z.flags.onLeave === true || z.flags.onLeave >= z.turn) && l.place === 'office' && l.who !== 'partnerOnly') bad.set('휴직한 집인데 회사에 있다 · ' + l.act, e.stamp(z) + ' | ' + l.text.slice(0, 200))
      // 끝난 큰일의 뒷줄은 세 달 안에만 온다. 때를 기다리는 줄(wait)만 더 늦게 와도 된다.
      const r = l.act === 'wake' && e.affairs[z.wake?.id]?.wake?.[z.wake.how]?.[(s.wake?.used || 0) - 1]
      if (r && !r.wait && e.weekNo(z) - z.affairEnd > 12) bad.set('끝난 지 오래된 큰일의 뒷줄이다 · ' + z.wake.id, e.stamp(z) + ' | ' + l.text.slice(0, 200))
    }
  }
  grown++
}
for (const [k, t] of bad) console.log('✕ ' + k + '\n    ' + t)
console.log(`${bad.size ? '실패' : '통과'} · 집 ${grown} · 화면에 나온 글 ${seen} · 어긋난 글 ${bad.size}`)
if (bad.size) process.exit(1)
