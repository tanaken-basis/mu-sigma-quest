#### [English](#english) | [日本語](#日本語)
## 日本語
# 平均・標準偏差 推測ゲーム

![screenshot](img/mu-sigma-quest_example_ja.png)

このプロジェクトは、**平均と標準偏差を推測して遊びながら学べる** Web アプリです。数直線上にランダム生成されたデータが表示され、ユーザーは平均と標準偏差を推測してスコアを競います。

## 特徴

* 🎲 データを毎回ランダム生成
* 📊 数直線とヒストグラムでデータを可視化
* 🎚️ 平均と標準偏差を推測しスライダーや数値で入力
* ✅ 採点結果は 0〜100 点 + S/A/B/C/F の 5 段階評価
* 🏆 **S 評価を連続で取るとトロフィーが蓄積**（S 以外を取るとリセット）

## 使い方

1. アプリを起動するとランダムにデータが生成されます。
2. 数直線とヒストグラムを見ながら、平均と標準偏差を推測してください。
3. 「採点」ボタンを押すとスコアと評価が表示されます。
4. 連続で S 評価を取ると画面左下にトロフィーがたまっていきます。
5. 次のデータに進むときは同じボタンを押してください（データが再生成されます）。

## デモ

[プログラムの使用例(Webアプリ)](https://tanaken-basis.github.io/mu-sigma-quest/) で実際の挙動を確かめることができますのでご覧ください。

## 開発環境

* React 18 + Vite
* Node.js 16 以上推奨

### ローカルでの実行

```bash
npm install
npm run dev
```

### ビルド

```bash
npm run build
```

---

#### [English](#english) | [日本語](#日本語)
## English
# Mean / Standard Deviation Guessing Game

![screenshot](img/mu-sigma-quest_example_en.png)

This project is a **visual and interactive web app** designed to let you **guess the mean and standard deviation** of randomly generated data. It’s half learning tool, half game.

## Features

* 🎲 Random data generation each round
* 📊 Data visualization on number line + histogram
* 🎚️ Guess mean and standard deviation using sliders or number inputs
* ✅ Scoring system: 0–100 points + S/A/B/C/F grade levels
* 🏆 **Consecutive S grades earn trophies** (reset on non-S)

## How to Play

1. When the app starts, a dataset is generated randomly.
2. Look at the number line and histogram to estimate the mean and standard deviation.
3. Press **Evaluate** to see your score and grade.
4. Consecutive S grades will add trophies at the bottom-left of the screen.
5. Press the button again to move to the next dataset (auto-regenerate).

## Demo

Check out the [example of program usage](https://tanaken-basis.github.io/mu-sigma-quest/) to see how it works.

## Development

* React 18 + Vite
* Node.js ≥ 16 recommended

### Run locally

```bash
npm install
npm run dev
```

### Build

```bash
npm run build
```
