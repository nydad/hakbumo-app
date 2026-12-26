# 그림 규격

새 그림을 더할 때 따르는 그림체, 인물 설정, 파일 규격이다. 넣은 뒤에는 `python3 tools/art_check.py` 로 검사하고 등록한다.

## 그림체와 인물

### 본보기로 열어 볼 그림

모두 `game/assets/` 에 있다. 새 그림을 만들 때마다 해당하는 줄의 그림을 열어 보고 참조로 함께 넣는다.

| 무엇을 그릴 때 | 본보기 |
| --- | --- |
| 딸과 아들 | [kids](../game/assets/kids.webp), [home](../game/assets/home.webp), [quiet](../game/assets/quiet.webp) |
| 부모 | [family](../game/assets/family.webp) 윗줄, [momdad1](../game/assets/momdad1.webp), [momdad3](../game/assets/momdad3.webp) |
| 이웃, 의사, 할머니 | [people1](../game/assets/people1.webp), [people2](../game/assets/people2.webp) |
| 친구와 좋아하는 아이 | [buddy](../game/assets/buddy.webp), [crush](../game/assets/crush.webp) |
| 어른이 된 아이 | [grown](../game/assets/grown.webp), [years](../game/assets/years.webp) 아랫줄 |
| 온몸 그림 | [mini-girl1](../game/assets/mini-girl1.webp), [mini-girl2](../game/assets/mini-girl2.webp), [mini-girl3](../game/assets/mini-girl3.webp), [mini-boy1](../game/assets/mini-boy1.webp), [mini-boy2](../game/assets/mini-boy2.webp), [mini-boy3](../game/assets/mini-boy3.webp), [mini-parents2](../game/assets/mini-parents2.webp) |
| 우리 집 | [daily](../game/assets/daily.webp) 1~4번, [house](../game/assets/house.webp), [dream](../game/assets/dream.webp) 4번, [after](../game/assets/after.webp) 2번, 텔레비전과 스탠드는 [season](../game/assets/season.webp) 5번 |
| 교복 | 중학교는 [kids](../game/assets/kids.webp) 3번 칸(흰 셔츠, 베이지 니트 조끼, 남색 줄무늬 넥타이)과 [moments3](../game/assets/moments3.webp) 1번, 5번(남색 재킷 소매). 고등학교는 `kids` 4번 칸 |
| 동네와 장소 | [places](../game/assets/places.webp), [town](../game/assets/town.webp), [season](../game/assets/season.webp) |
| 얼굴 없는 장면 | [moments](../game/assets/moments.webp), [moments4](../game/assets/moments4.webp), 생활 물건은 [moments9](../game/assets/moments9.webp)부터 [moments11](../game/assets/moments11.webp)까지, 바다 여행은 [moments6](../game/assets/moments6.webp)과 [moments7](../game/assets/moments7.webp), [cards](../game/assets/cards.webp) |
| 작은 물건 | [rooms](../game/assets/rooms.webp), [icons](../game/assets/icons.webp) |

### 바뀌지 않는 인물 설정

새 표정과 옷에서도 머리, 안경, 소품은 그대로다. 또래 가운데 별 머리핀과 동그란 안경은 플레이어의 아이만 쓴다. 친구나 좋아하는 아이에게는 그리지 않는다. 그림별 프롬프트가 따로 적은 것(`elder` 3번의 묶은 머리, `second` 의 하얗게 센 머리)만 예외다.

| 인물 | 늘 같은 것 | 나이에 따라 |
| --- | --- | --- |
| 딸 | 노란 별 머리핀(화면에서 왼쪽 관자놀이), 앞머리, 짙은 갈색 머리, 안경 없음 | 초5, 초6은 어깨 길이 머리. 중학생은 높은 포니테일. 고등학생부터 긴 생머리. 스물다섯쯤에는 물결진 긴 머리에 작은 진주 귀걸이(`grown`) |
| 아들 | 살짝 헝클어진 짧은 짙은 갈색 머리 | 초5, 초6은 안경 없음. 중학생부터 얇고 동그란 테 안경. 고등학생부터 가운데로 가른 앞머리에 같은 안경 |
| 엄마 | 진주 귀걸이 | 젊을 때는 어깨까지 오는 굵은 웨이브, 적갈색 카디건, 크림색 터틀넥. 중년에는 짧은 웨이브에 흰머리 한 가닥, 얇은 붉은 테 안경, 주황 카디건, 크림색 블라우스 |
| 아빠 | 짙은 눈썹, 웨이브 진 짧은 머리 | 젊을 때는 청록 셔츠에 흰 티, 안경 없음. 중년에는 흰머리 한 가닥, 얇고 동그란 테 안경, 남색 카디건, 체크 셔츠 |
| 단짝 | 딸의 단짝은 밝은 밤색 단발(초등 때는 양 갈래). 아들의 단짝은 아주 짧은 머리와 볼의 반창고 | 새로 그리는 친구는 단짝과 한눈에 달라야 한다 |

### 공통 프롬프트

모든 프롬프트는 **[공통] + [종류] + 그림별 프롬프트** 차례로 이어 붙인다. [인물]은 `worried` `icon-front` `feature` `winter` `examcrowd` `bowed` `uniform` `elder` `second` `grow` 에만 [종류] 앞에 붙인다. 친구나 좋아하는 아이의 그림(`pals-girl` `pals-boy` `crush2`)에 붙이면 별 머리핀이 따라 나오니 붙이지 않는다.

`icon-front` `feature` `troubles` `pets` `noodles` 는 그림별 프롬프트에 판의 모양까지 적혀 있어 [종류]가 없다. `things1` `things2` 는 20, 21번 절의 앞부분이 [종류]를 대신한다. 앞뒤 말이 어긋나면 그림별 프롬프트를 따른다.

[공통]

```text
STYLE: detailed 16-bit era pixel art for a Korean family life-sim game, drawn by the same hand as the attached reference sheets. Clearly visible square pixels (one art pixel is about 2 px at sheet size, exactly as fine as in the attached references), dark plum outline (#20121c to #3a2830), warm key light from the upper left, copper highlights in brown-black hair, skin base #fcc195, rich saturated colour, soft cel shading with very little dithering. Contemporary South Korea. Everyone is an original character, not a likeness of any real person. Students wear ordinary, modest, fully covering everyday clothes.
AVOID: text, letters, numbers, logos, brand shapes, school crests, watermark, readable signs or screens, border lines or gaps between cells, blurry or smooth vector rendering, 3D rendering, photo texture, extra fingers, broken glasses, revealing clothes.
```

[인물]

```text
CHARACTERS (never change hair, glasses, hairpin or earrings):
DAUGHTER: yellow star hairpin at the temple on the viewer's left, bangs, dark brown hair, no glasses. Age 11 to 12 shoulder-length hair; age 13 to 15 high ponytail; age 16 to 20 long straight hair; about 25 long, softly waved hair and small pearl earrings.
SON: slightly messy short dark brown hair. Age 11 to 12 no glasses; age 13 to 15 thin round glasses; age 16 and older the same thin round glasses with a parted fringe.
YOUNG MOTHER: thick wavy hair to the shoulders, pearl earrings, reddish-brown cardigan, cream turtleneck. MIDDLE-AGED MOTHER: short wavy hair with one white streak, thin red-framed glasses, pearl earrings, orange cardigan, cream blouse.
YOUNG FATHER: short wavy hair, thick eyebrows, teal shirt over a white T-shirt, no glasses. MIDDLE-AGED FATHER: the same hair with one white streak, thin round glasses, navy cardigan, checked shirt.
```

[종류: 인물, 가슴 위] `worried` `pals-girl` `pals-boy` `winter` `bowed` `uniform` `elder` `crush2` `second`

```text
SHEET: 4 columns x 2 rows, 8 separate bust portraits, each centred in its own equal cell, transparent background. Three-quarter view facing the viewer's right, cut at mid-chest, torso touching the bottom edge of the cell, at least 8 px of empty space above the hair, nothing crossing into a neighbouring cell. Head size and head position match reference "home": the top of the hair about 20 px below the top of the cell. Where the sheet prompt below states another view or shows hands, follow the sheet prompt.
```

[종류: 온몸] `examcrowd` `grow`

```text
SHEET: 4 columns x 2 rows, 8 separate full-body chibi figures about 2.5 heads tall, transparent background, same chunky pixel size as reference "mini-girl1". All feet stand on one common baseline 20 px above the bottom of each cell. At least 8 px free on the left and right of every cell, nothing crossing into a neighbouring cell, no cast shadow, no floor.
```

[종류: 장소와 장면] `meals` `house2` `outside` `cards2` `moments5`

```text
SHEET: 3 columns x 3 rows of full-bleed 16:9 pixel-art scenes, no gaps and no border lines between cells, every cell a complete picture of its own. Never show a face. Where people appear, show only hands or backs, and hide the hair of the main figures with hoods, hats or scarves so gender cannot be told. All screens, papers, labels and signs are blank shapes.
```

## 규격

| 종류 | 한 칸 | 꼭 지킬 것 |
| --- | --- | --- |
| 인물 4×2 | 443.5×443.5 | RGBA. 빈 곳은 완전히 투명. 몸통이 칸 바닥에 닿는다. 머리 위 8px 이상 비움. 옆 칸을 침범하지 않음 |
| 온몸 4×2 | 443.5×443.5 | RGBA. 발이 칸 바닥에서 20px 위에 있고 여덟 칸의 발 높이가 같다. 좌우 8px 이상 비움 |
| 장소와 장면 3×3 | 557.3×313.7 | RGB. 투명한 곳 없음. 칸 사이에 선이나 여백 없음 |
| 세로 장면 4×2 | 450×800 | RGB. 위와 같다 |
| 한 장짜리 장면 `noodles` | 1672×941 | RGB. 칸을 나누지 않고 판 전체가 그림 한 장이다 |
| 물건과 동물 | 192×192 | RGBA. 바닥이 칸 아래에서 10px 위. 좌우 6px 이상 비움 |

- 파일 하나는 1,000KB 를 넘지 않는다. 처음에는 WebP 품질 95 안팎으로 저장하고(무손실은 거의 다 1,000KB 를 넘는다), 줄이는 일은 5장의 명령에 맡긴다. 스토어 그림 두 장은 명령이 줄이지 않으니 직접 1,000KB 아래로 맞춘다.
- 칸의 크기가 딱 떨어지지 않는 판이 있다. 칸의 시작은 `반올림(칸 번호 × 판 너비 ÷ 칸 수)` 이다. 1774 판의 세로 경계는 0, 444, 887, 1330, 가로 경계는 0, 444 이고, 1672×941 판의 세로 경계는 0, 557, 1115, 가로 경계는 0, 314, 627 이다.
- 투명 배경을 바로 못 만들면 `#FF00FF` 단색 배경으로 뽑아 지운다. 외곽선에 분홍색이 남지 않게 한다.
- 크기를 바꿀 때는 점을 그대로 늘리거나 줄이는 방식(nearest neighbour)만 쓴다. 흐리게 늘리면 도트가 뭉개진다.
- 한 번에 여덟 칸이나 아홉 칸이 잘 안 나오면 한 줄이나 한 칸씩 뽑아 정해진 크기의 판에 붙여도 된다. 그때는 칸끼리 점의 크기, 선의 굵기, 얼굴 크기를 맞춘다.
- `house2` 와 `outside`, `noodles` 는 게임이 사람을 왼쪽 아래와 오른쪽 아래에 세운다. 그 두 자리에는 중요한 물건을 두지 않는다.

## 2026-12-25 이름을 ‘자식농사 1회차’로 바꾸며 새로 만든 것

코덱스의 그림 도구로 만들고, 바탕을 지우고 자리를 맞춘 것은 손으로 정했다. 참고 그림은 게임의 `momdad4.webp` 첫 칸과 그 전의 `feature.webp` 다.

- `store/art/icon-front.webp`: 지쳐서 고개를 돌린 엄마와 혼자 신난 아이. 새로 뽑지 않고 게임의 `momdad1`(아랫줄 첫 칸, 좌우로 뒤집음)과 `cheer`(아랫줄 둘째 칸)를 겹쳤다. 처음에 쓴 ‘싹이 난 책가방을 안은 엄마’는 한 칸에 물건이 너무 많고 만들어 낸 그림 티가 나서 버렸다. 둘의 얼굴이 닿으면 뽀뽀하는 것처럼 보이니 떼어 놓는다. 바탕은 `tools/icons.mjs` 가 노란색 하나로 깐다.
- `store/art/feature.webp`: 베란다에서 저마다 다르게 자란 화분 셋을 돌보는 부모. 왼쪽은 로고 자리다.
- 첫 화면의 로고 네 글자와 싹은 그림 파일이 아니라 `game/screen/start.js` 가 점으로 그린다.
