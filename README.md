# DEADMAN

寝る前に布団の中で片手で遊ぶ、睡眠誘導1-bit赤黒ステルスホラー。
色は漆黒（#000000）と暗赤（#A00D0D）のみ。

- **表クリア**: 歩数 goalSteps 到達でステージ踏破
- **裏クリア**: 指を離したまま sleepThresholdSec 秒で寝落ち（ASLEEP）。30秒かけて画面が完全な漆黒へ落ちる
- ジャンプスケアなし（白フラッシュ・大音量なし）。ゲームオーバー画面なし

## 操作

- 押している間だけ前進（1歩ごとに波紋）。離すと壁際に張り付いて潜伏
- スマホ＝タッチ長押し／PC＝マウス長押し・Space長押し
- 番人が近づいてきたら指を離してやり過ごす。通過中に押すと発見（歩数−6で復帰）

## ステージ / 番人

| # | ステージ | 番人 | goalSteps | 寝落ち |
|---|----------|------|-----------|--------|
| 01 | 夜の校舎 | 逆さまの生徒 | 36 | 180秒 |
| 02 | 深夜のコンビニ | 棚越しの店員 | 40 | 180秒 |
| 03 | 夜の神社 | 柱に紛れる神職 | 44 | 180秒 |
| 04 | 無音のバックルーム | 壁を聴くもの | 48 | 180秒 |
| 05 | 深夜の自室 | 寝息を数えるもの | 30 | 150秒 |

## 構成

```
index.html          タイトル画面（ステージ選択）＋Canvas
manifest.json       PWA（ホーム画面に追加でフルスクリーン起動）
css/style.css
js/main.js          全体の組み立て・画面遷移
js/stateMachine.js  EXPLORE/HIDE/APPROACH/PASSING/CAUGHT/CLEAR/ASLEEP
js/input.js         1本指入力（タッチ／マウス／Space）
js/renderer.js      波紋・Sleep Dimmer・番人の2.5Dパーツアニメーション
js/storage.js       進捗保存（localStorage: deadman_save_v1）
js/audio.js         音響フック（BGM・効果音は全ステージ完成後に実装）
js/data/stages.js   ステージ＆番人データ（データ駆動）
assets/entities/    番人の赤黒1-bit画像（school/konbini/shrine/backrooms/bedroom.png）
```

番人画像が未配置でも、プロシージャル描画の番人でそのまま遊べる。
画像を置くと、頭・手・髪などがパーツごとに揺れて震える2.5D表示に切り替わる。

## 遊び方（スマホ）

GitHub Pages: https://doragonl.github.io/deadman/
Safariで開いて「ホーム画面に追加」すると、アドレスバーのない全画面で起動する。

## 方針メモ

- BGM・効果音は後回し（2026-12-09決定）。まず無音＋赤黒の視覚だけで「ドキドキして眠くなる」土台を作る。
- 設計の正は Gemini スレッド「DEADMAN」の製品版設計書 Part 1 / Part 2 と、2026-12-09 の確定指示文。
