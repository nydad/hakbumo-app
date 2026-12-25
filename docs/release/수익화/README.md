# 광고와 결제, 나중에 한꺼번에

2026년 12월 25일에 게임에서 **광고와 결제를 모두 뺐다.** 게임의 완성도부터 챙기고, 돈 받는 일은 나중에 한 번에 한다.
지금 게임에는 광고 도구도 결제 도구도 광고 번호도 없다. 인터넷 없이 처음부터 끝까지 무료다.

## 어디에 남아 있나

광고와 결제가 붙어서 시험까지 통과한 마지막 판에 `monetization-ready` 라는 표를 달아 두었다.

```sh
git show monetization-ready:game/screen/shop.js      # 광고와 결제를 맡던 파일
git diff monetization-ready -- game/screen build android ios   # 그 뒤에 무엇이 달라졌나
```

통째로 되돌리지 않는다. 그 뒤에 고친 게임이 사라진다. 아래 파일만 하나씩 옮긴다.

| 되살릴 것 | 표에 있는 파일 |
| --- | --- |
| 광고, 결제, 사는 창 | `game/screen/shop.js`, `game/style/shop.css` |
| 부르는 자리 | `yearly.js` 의 `yearEndView`(학년 끝 전면 광고), `flow.js` 의 `elseOpen`(보상형), `game.js` 의 `save`·`render`·`menuView`, `start.js` 의 첫 화면 단추, `sound.js` 의 `rest` |
| 늦게 온 보상 | `moments.js` 의 `state`, `owe`, `claim`, `settled` 와 이것을 부르는 `start.js`, `books.js` |
| 앱 틀 | `package.json` 의 `@capacitor-community/admob` 9.1.2 와 `@capgo/native-purchases` 9.0.1, `AndroidManifest.xml`, `build.gradle` 의 `admob_app_id`, `gradle.properties`, 아이폰 `Info.plist` 의 광고 번호 |
| 내보내기 전 검사 | `build/app.mjs` 의 `planOf`, `preflight`, `left` |
| 시험 | `tests/shop.mjs`, `tests/shop-edge.mjs`, `tests/whatif.mjs`, `tests/preflight.mjs`, `tests/phone.mjs` 의 가짜 광고와 가짜 가게 |
| 글 | `store/privacy.html`, `store/설문답안.md`, `store/등록글.md`, `store/정할것.md` |

앱 정보는 이제 `game/screen/info.js` 가 맡는다. 되살릴 때 `shop.js` 의 `about` 은 가져오지 않는다.

## 그때 정해 둔 것

- 저절로 나오는 광고는 학년이 끝날 때 한 번, 초5부터 고2까지. ‘다르게 했다면?’은 한 학년에 한 번은 그냥, 두 번은 스스로 광고를 보고.
- ‘광고 없애기’ 3,300원, 출시 2주는 2,200원. 가장 비슷한 게임의 값과 같다.
- 까닭과 셈은 [수익설정.md](수익설정.md), 광고 조사는 [ads.md](ads.md), 값 조사는 [price.md](price.md), 환불 글은 [환불안내.md](환불안내.md)에 있다.
- 다시 생각할 것: 학년 끝 광고를 ‘초5의 {아이}’ 앞에 둘지 뒤에 둘지. 앞에 두면 가장 좋은 장면을 광고가 막는다.

## 만든 사람이 할 일

- [x] 안드로이드 애드몹 앱 ID: `ca-app-pub-2015975338841897~7347805577`
- [ ] 애드몹의 앱 이름을 ‘자식농사 1회차’로 고친다. 앱 ID 는 그대로 쓴다
- [ ] 광고 단위 둘: 전면 `year_end`, 보상형 `what_if`(보상 이름 peek, 수량 1)
- [ ] 스토어에 상품 `remove_ads` 만들기
- [ ] 사업자등록, 게임제작업 등록, 통신판매업 신고([law-tax.md](../law-tax.md))
- [ ] 진짜 휴대폰에서 광고, 사기, 되찾기, 환불을 해 본다

처음에 무료로 낸 앱은 유료 앱으로 못 바꾼다. 앱 안에서 파는 것은 나중에 더할 수 있다.
