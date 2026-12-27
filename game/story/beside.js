'use strict'
// 사이가 좋은 집에서만 오는 날. 나와 아이 사이가 12주 연속 72 이상이면, 누군가 지친 주에 아이가 먼저 나선다.
//   beside.line(s)   이번 주에 그런 날이 왔으면 흐르는 줄 하나. 한 학년에 한 번까지다
// 움직이는 만큼은 하루 푹 쉰 정도다. 시험 점수는 건드리지 않는다.
const beside = (() => {
  const weeks = 12,
    young = (s) => stage(s) < 2,
    grown = (s) => stage(s) > 1,
    rides = (s) => grown(s) && lessonCount(s.board) > 0 && !isVacation(s) && year(s) < 10
  const days = [
    {
      key: '체력', is: (s) => s.체력 <= 42, fx: '체력+7',
      rows: [
        { t: '저녁에 소파에 잠깐 누웠는데 눈을 떠 보니 아홉 시다. 설거지가 다 되어 있다. “내일 아침에 먹을 쌀도 씻어 놨어. 그건 좀 알아줘야 돼.” {아이}이/가 밥솥 눈금까지 보여 줬다.', place: 'kitchenNight', who: 'me', face: 'proud', run: 'talk', light: 'night' },
        { t: '“오늘 저녁은 내가 할게.” {아이}이/가 달걀 네 개를 깼는데 두 개는 껍데기째 들어갔다. 골라내면서 먹었다. 앉아서 받아먹는 밥이 얼마 만인지 모르겠다.', place: 'dinner', who: 'me', face: 'home', run: 'talk' },
        { t: '장을 보고 오는데 {아이}이/가 길모퉁이에 나와 있다. 무거운 봉지를 뺏어 들고 앞장서서 걷는다. “{나} 요즘 오다가 두 번 쉬더라. 다 봤어.”', place: 'street', who: 'me', face: 'home', run: 'walk' },
        { t: '토요일 아침에 늦은 줄 알고 벌떡 일어났다. 알람이 꺼져 있다. 식탁에 식빵 두 장이랑 우유, {아이} 글씨로 쓴 쪽지가 있다. ‘토요일임. 다시 누우시오.’', place: 'kitchen', who: 'meOnly', run: 'rest', light: 'day' },
        { t: '데리러 나가려고 겉옷을 입는데 현관문이 열렸다. {아이}이/가 버스를 타고 먼저 왔다. “이제 안 나와도 돼. {나}은/는 그 시간에 좀 자.”', place: 'door', who: 'me', face: 'home', run: 'talk', light: 'night', if: rides },
        { t: '빨래를 개려고 앉았는데 {아이}이/가 바구니를 끌어갔다. 수건은 다 세모로 접어 놨다. 왜 세모냐고 물으니 그게 더 빨리 끝난단다. 나는 옆에서 누워 있었다.', place: 'living', who: 'me', face: 'giggle', run: 'talk' },
        { t: '집에 오니 욕조에 따뜻한 물이 받아져 있다. {아이}이/가 문밖에서 말했다. “30분 동안 아무도 안 부를 거야.” 28분이 되니까 문 앞에서 발소리가 났다.', place: 'door', who: 'me', face: 'proud', run: 'talk', light: 'night' },
        { t: '저녁에 약을 먹으려고 일어나는데 {아이}이/가 물컵을 들고 서 있다. “아까부터 기침하더라.” 다 먹을 때까지 안 가고 컵을 도로 받아 갔다.', place: 'living', who: 'me', face: 'home', run: 'talk', light: 'night' },
      ],
    },
    {
      key: '예민', high: true, is: (s) => s.예민 >= 40, fx: '짜증-7',
      rows: [
        { t: '별것 아닌 일로 큰소리를 냈다. 방에 들어갔던 {아이}이/가 요구르트를 들고 도로 나왔다. “이거 먹고 다시 말해 봐. 이번엔 작게.” 웃느라 다시 말할 것도 없었다.', place: 'living', who: 'me', face: 'giggle', run: 'talk' },
        { t: '냄비 뚜껑을 세게 내려놨더니 {아이}이/가 옆에 와서 파를 다듬는다. 아무 말도 안 하다가 다 다듬고 나서야 물었다. “오늘 누가 그랬어?”', place: 'kitchen', who: 'me', face: 'quiet', run: 'talk' },
        { t: '{아이}이/가 내 손을 끌고 밖으로 나갔다. 동네를 두 바퀴 도는 동안 {아이} 혼자 떠들었다. 집에 올 때쯤엔 내가 뭐 때문에 화가 났는지 생각이 안 났다.', place: 'street', who: 'me', face: 'cheer', run: 'walk' },
        { t: '냉장고에 ‘{나} 짜증 쿠폰’ 세 장이 붙어 있다. 한 장 쓰면 {아이}이/가 30분 동안 말을 잘 듣는단다. 뒤집어 보니 오늘까지만 쓸 수 있다.', place: 'fridge', who: 'me', face: 'giggle', run: 'talk', if: young },
        { t: '짜증 섞인 말이 먼저 나갔다. {아이}이/가 가방을 내려놓고 물을 한 잔 떠다 줬다. “물 마시고 해. 나도 맨날 그러잖아.” 컵을 다 비울 때까지 옆에 서 있었다.', place: 'kitchen', who: 'me', face: 'home', run: 'rest', if: grown },
      ],
    },
    {
      key: '스트레스', high: true, is: (s) => s.스트레스 >= 56, fx: '스트레스-7 의욕+2',
      rows: [
        { t: '“나 요즘 좀 힘들어.” {아이}이/가 먼저 말했다. 설거지하는 내 옆에 서서 30분을 얘기했다. 물은 진작 잠갔는데 그릇 하나를 들고 계속 들었다.', place: 'kitchenNight', who: 'me', face: 'quiet', run: 'talk', light: 'night' },
        { t: '하기 싫은 걸 {아이}이/가 종이에 적어 왔다. 열한 개다. 하나씩 읽어 주더니 세 개는 제 손으로 지웠다. “말하고 나니까 이건 좀 괜찮네.”', place: 'living', who: 'me', face: 'home', run: 'talk' },
        { t: '{아이}이/가 신발도 안 벗고 말했다. “오늘 진짜 별로였어. 나 좀 안아 줘.” 현관에 한참 서 있었다. 떨어지면서 하는 말이 “됐다. 밥 뭐야?”', place: 'door', who: 'me', face: 'shy', run: 'rest' },
        { t: '자려고 누웠는데 {아이}이/가 베개를 들고 왔다. “오늘만.” 불을 끄고도 한참 얘기하다가 말하던 도중에 잠들었다. 무슨 얘기였는지는 반만 알아들었다.', place: 'room', who: 'me', face: 'sleepy', run: 'talk', light: 'night', if: young },
        { t: '밤 열한 시에 {아이}이/가 라면을 두 개 끓였다. 하나는 내 거란다. “걱정도 둘이 하면 반씩이지.” 걱정하던 얘기는 세 젓가락쯤 하고 말았다.', place: 'kitchenNight', who: 'me', face: 'home', run: 'talk', light: 'night', if: grown },
      ],
    },
  ]
  // 줄 밑에 붙는 말. 얼마나 나아졌는지 화면의 수와 같은 수로 적는다.
  const notes = {
    체력: '내 체력이 {앞값}에서 {값}으로/로 올랐다.',
    예민: '내 짜증이 {앞값}에서 {값}으로/로 줄었다.',
    스트레스: '{아이} 스트레스가 {앞값}에서 {값}으로/로 내려갔다.',
  }
  const close = (s) => (s.streak?.close || 0) >= weeks && s.신뢰 >= trustLevels.help
  function line(s) {
    const did = s.flags.beside || {}
    if (!close(s) || did.year === year(s) || finished(s) || s.omen || s.affair?.id === 'cast' || s.hush > 0 || affairHeavy(s) || awayNow(s) || dormTerm(s) || on(s, 'closed') || examPhase(s) === 0) return null
    const day = days.find((d) => d.is(s))
    if (!day) return null
    const said = did.said || [],
      ready = day.rows.filter((r) => (!r.if || r.if(s)) && !said.includes(feedMark({ act: 'beside', t: r.t })))
    if (!ready.length) return null
    const row = pickOne(s, 'beside/' + day.key, unmetRows(s, 'beside', ready)),
      was = Math.round(s[day.key]),
      { if: _, ...scene } = row,
      made = sceneLine(s, 'beside', { ...scene, fx: day.fx, emote: '♥' })
    lineRead('beside', row)
    s.flags.beside = { year: year(s), said: [...said, feedMark({ act: 'beside', t: row.t })] }
    return { ...made, note: tell(s, '사이가 좋은 덕분에 ' + notes[day.key], { 앞값: was, 값: Math.round(s[day.key]) }), beside: true }
  }
  return { line, days, weeks, close }
})()
