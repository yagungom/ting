# 팅! 우주 방패 — 그림 프롬프트 (20장)

지금 게임 속 그림은 모두 코드로 그린 그림이에요. 아래 그림을 **정해진 경로·이름 그대로** 넣으면 게임이 알아서 바꿔 써요 (없는 그림은 계속 코드 그림, 일부만 넣어도 됨). 작업 순서는 `docs/CODEX.md`.

| # | 그림 | 저장 경로 | 게임에서 |
|---|---|---|---|
| 1 | 별똥별 6가지 시트 | `assets/meteor/meteors.png` | 별마다 다른 별똥별 |
| 2 | 큰 별똥별 6가지 시트 | `assets/meteor/bigs.png` | 두 팔 X자로 막는 심술쟁이 |
| 3 | 별나라 친구 6명 시트 | `assets/friends/friends.png` | 도착하면 나오는 친구 |
| 4 | 친구 6명 만세 시트 | `assets/friends/cheer.png` | 손 흔들 때·마지막 잔치 |
| 5 | 별(행성) 6개 시트 | `assets/planet/planets.png` | 우주 길·먼 하늘 |
| 6 | 우주선 시트 | `assets/ship/ship.png` | 폰 놀이 주인공·착륙 |
| 7 | 효과 시트 | `assets/fx/fx.png` | 팅 불꽃·연료 별·하트·쾅 |
| 8 | 우주 배경: 달나라 가는 길 | `assets/space/moon.png` | 놀이 배경 |
| 9 | 우주 배경: 빨강 별 가는 길 | `assets/space/red.png` | 놀이 배경 |
| 10 | 우주 배경: 얼음 별 가는 길 | `assets/space/ice.png` | 놀이 배경 |
| 11 | 우주 배경: 사탕 별 가는 길 | `assets/space/candy.png` | 놀이 배경 |
| 12 | 우주 배경: 꽃 별 가는 길 | `assets/space/flower.png` | 놀이 배경 |
| 13 | 우주 배경: 고리 별 가는 길 | `assets/space/ring.png` | 놀이 배경 |
| 14 | 달나라 땅 | `assets/land/moon.png` | 도착 장면 |
| 15 | 빨강 별 땅 | `assets/land/red.png` | 도착 장면 |
| 16 | 얼음 별 땅 | `assets/land/ice.png` | 도착 장면 |
| 17 | 사탕 별 땅 | `assets/land/candy.png` | 도착 장면 |
| 18 | 꽃 별 땅 | `assets/land/flower.png` | 도착 장면 |
| 19 | 고리 별 땅 | `assets/land/ring.png` | 도착 장면 |
| 20 | 앱 아이콘 | `assets/icon/icon.png` | 무브잼 게임팩·홈 화면 (1024×1024) |

1~19번은 1536×1024 가로.

## 게임이 그림을 쓰는 방식 (꼭 지킬 것)

- 1~7번 시트는 **가로 3칸 × 세로 2줄**, 같은 크기 칸 6개(각 512×512). 순서는 윗줄 왼쪽→오른쪽, 아랫줄 왼쪽→오른쪽(①②③/④⑤⑥). 그림이 칸 밖으로 나가거나 옆 칸과 닿으면 안 됨
- 투명 배경 PNG (안 되면 깨끗한 흰색 단색. 회색·그라데이션·바닥 그림자 안 됨)
- 별똥별 꼬리와 우주선 불꽃은 게임이 움직이게 그려요 → 1·2번에 꼬리, 6번 ①~④에 불꽃을 그리지 않기
- 3·4번은 같은 친구를 같은 순서로. 게임이 둘을 번갈아 보여 줘요
- 8~13번 위에는 아이 모습(카메라)이나 우주선이 가운데에 와요. **가운데 60%는 비우고** 장식은 네 귀퉁이에만
- 14~19번은 아래 25%가 평평한 땅. 그 위에 친구와 우주선이 서요. 가운데에는 큰 물건을 두지 않기

## 공통 스타일 (모든 그림 앞에)

```
Bright, cheerful children's game illustration, clean vector-like shapes with soft cel shading, thick smooth dark-navy (#12264f) outlines, saturated primary colors (red, yellow, blue, green, orange), friendly and simple for ages 5-7, high polish like a premium family console game. Not dark, not scary, no purple or pink gradients. No text, no numbers, no letters, no logos, no watermark. Not resembling any existing cartoon, game or brand character. No red cross symbols.
```

## 시트 공통 (1~7번)

```
A sprite sheet on a pure transparent (or plain flat white) background, laid out as an exact grid of 3 columns x 2 rows of equal 512x512 cells. One object per cell, centered, filling about 75% of the cell, never touching the cell edges or neighbouring cells. No ground shadows, no scenery.
```

## 1. 별똥별 — `assets/meteor/meteors.png`

```
Each cell contains ONE small round meteor character, front view, with a tiny cute calm face (two dot eyes, small smile, light cheeks). No tail, no fire, no motion lines. All the same size.
Cell order: 1 golden-yellow moon rock with small craters, 2 orange-red rock with craters, 3 pale-aqua faceted ice crystal chunk, 4 red-and-cream swirl peppermint candy ball, 5 bright green seed ball with tiny leaf-star spots, 6 chubby golden five-pointed star.
```

## 2. 큰 별똥별 — `assets/meteor/bigs.png`

```
The same six meteor characters in the same order as the reference, but as big heavy boss versions: chunkier, more detailed surface, funny grumpy face (slanted eyebrows, pouting mouth, puffed cheeks), comical and not scary. No tail, no fire.
```

## 3. 별나라 친구 — `assets/friends/friends.png`

```
Each cell contains ONE cute full-body space friend standing, front view, big head and small body, arms relaxed at the sides, gentle smile. All the same height, feet at the same level.
Cell order: 1 white moon rabbit in a blue space suit, 2 friendly silver-and-orange robot with a round antenna and a screen face, 3 navy penguin with a red scarf, 4 mint-green wobbly jelly creature with small red fruit dots inside, 5 round yellow honeybee with light-blue wings, 6 orange cat with a small yellow star on its forehead.
```

## 4. 친구 만세 — `assets/friends/cheer.png`

```
Exactly the same six characters as the reference image, same order, same design, same size, now cheering: both arms raised high, eyes closed in happy arcs, big open smile.
```

## 5. 별(행성) — `assets/planet/planets.png`

```
Each cell contains ONE cute planet, no face, glossy highlight at the upper left.
Cell order: 1 a golden-cream moon with round craters, 2 an orange-red planet with wavy darker bands, 3 a pale aqua planet with a jagged white ice cap and tiny snowflakes, 4 a red-and-cream swirl peppermint planet, 5 a fresh green planet dotted with small red, yellow and white flowers, 6 a golden striped planet with an orange ring.
```

## 6. 우주선 — `assets/ship/ship.png`

```
Cells 1-4 show the SAME small chubby toy rocket, front view, perfectly upright, white body, red nose cone and red fins, yellow band, one big round window with a smiling child astronaut inside; same size in every cell and NO flames.
Cell order: 1 child calmly smiling, 2 child laughing happily, 3 child surprised with a small bandage-shaped patch on the hull, 4 the rocket landed with three small legs out, child waving. 5 only a bright orange-yellow rocket flame pointing downward. 6 a cute planet Earth, no face.
```

## 7. 효과 — `assets/fx/fx.png`

```
Bold game effect icons, readable when small.
Cell order: 1 a sharp white-and-yellow impact spark burst, 2 a glossy golden fuel star, 3 a glossy full red heart, 4 the same heart empty (pale grey-white), 5 a big round puffy orange-yellow-white explosion cloud, 6 one small broken rock chip.
```

## 8~13. 우주 배경 공통

```
A full-bleed wide outer-space background, 1536x1024, vivid and bright rather than black, simple flat shapes, small cream-colored stars scattered evenly. The central 60% is empty space. A few small cute planets and asteroids only near the four corners. No characters, no rockets, no meteors with tails. Same composition in all six.
```

### 8. 달나라 가는 길 — `assets/space/moon.png`
```
Main space color: cobalt blue, lighter toward the bottom. In the lower right corner, part of a golden-cream moon with round craters is visible in the distance.
```

### 9. 빨강 별 가는 길 — `assets/space/red.png`
```
Main space color: teal blue, lighter toward the bottom. In the lower right corner, part of an orange-red planet with wavy darker bands is visible in the distance.
```

### 10. 얼음 별 가는 길 — `assets/space/ice.png`
```
Main space color: bright turquoise, lighter toward the bottom. In the lower right corner, part of a pale aqua planet with a jagged white ice cap and tiny snowflakes is visible in the distance.
```

### 11. 사탕 별 가는 길 — `assets/space/candy.png`
```
Main space color: sky blue, lighter toward the bottom. In the lower right corner, part of a red-and-cream swirl peppermint planet is visible in the distance.
```

### 12. 꽃 별 가는 길 — `assets/space/flower.png`
```
Main space color: emerald green, lighter toward the bottom. In the lower right corner, part of a fresh green planet dotted with small red, yellow and white flowers is visible in the distance.
```

### 13. 고리 별 가는 길 — `assets/space/ring.png`
```
Main space color: royal blue, lighter toward the bottom. In the lower right corner, part of a golden striped planet with an orange ring is visible in the distance.
```

## 14~19. 별나라 땅 공통

```
A full-bleed wide landscape on a friendly little planet, 1536x1024. Horizon at about 68% from the top; the bottom 25% is flat, even ground with no objects; decorations only along the horizon and at the far left and right edges; open sky in the upper half with a few small stars and a tiny planet Earth at the upper left. No characters, no rockets.
```

### 14. 달나라 — `assets/land/moon.png`
```
Golden cream sandy ground with a few shallow craters, small rounded yellow hills, deep bright-blue starry sky.
```

### 15. 빨강 별 — `assets/land/red.png`
```
Orange-red desert ground, a few flat-topped red rock mesas, warm peach-orange daytime sky.
```

### 16. 얼음 별 — `assets/land/ice.png`
```
Smooth white snowy ground, a few clear aqua ice crystals, bright sky-blue sky.
```

### 17. 사탕 별 — `assets/land/candy.png`
```
Cream-colored cookie ground, a few big round lollipops in red, green and yellow, clear light-blue sky.
```

### 18. 꽃 별 — `assets/land/flower.png`
```
Fresh green meadow, a few very large friendly flowers, clear blue sky.
```

### 19. 고리 별 — `assets/land/ring.png`
```
Golden ground with a few big pale-yellow star-shaped rocks, deep bright-blue sky with a wide orange ring arching far away.
```

## 20. 앱 아이콘 — `assets/icon/icon.png` (1024×1024)

```
A square app icon, full-bleed, no rounded corners drawn. The chubby white-and-red toy rocket with a laughing child astronaut in its window, tilted slightly right, holding off a cute golden meteor (upper right, with an orange tail) using a thick glowing sky-blue curved shield; a big white-yellow spark where they meet. Bright royal-blue space with a few cream stars. Bold, simple, readable at small sizes. Keep important shapes inside the central 80%.
```
