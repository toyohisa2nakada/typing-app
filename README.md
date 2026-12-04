# typing-app

ブラウザで動くタイピングゲーム集です。ローマ字入力の複数の打ち方（例：「ひっしゅう」→ `hisshuu` / `hisshilyuu` / `hiltushilyuu` …）をすべて受け付けます。

**公開ページ：https://toyohisa2nakada.github.io/typing-app/**

## アプリ

| アプリ | 内容 |
| :--- | :--- |
| [シンプルタイピングゲーム](https://toyohisa2nakada.github.io/typing-app/simple_typing_game/simple_typing_game.html) | 表示された文章をタイプする。URL引数でタイプする文章を指定できる |
| [タイピングゲームメーカー](https://toyohisa2nakada.github.io/typing-app/simple_typing_game/simple_typing_game_maker.html) | 好きな文章と ひらがな を入力して、ゲームのURLを作る |
| [タイピングレーシング](https://toyohisa2nakada.github.io/typing-app/typing_racing/typing_racing.html) | 過去の自分の記録（ブラウザの localStorage に保存）と競争する |
| [キーグラフビジュアライザー](https://toyohisa2nakada.github.io/typing-app/tools/keygraph_visualizer/keygraph_visualizer.html) | ひらがな から作られるキーグラフ（DAG）を d3.js で可視化する開発ツール |

## ローマ字入力判定ライブラリ keygraph.js

すべてのアプリは `lib/keygraph.js` でローマ字入力の正誤を判定しています。ひらがな から、考えられるすべてのキー入力パターンを網羅した有向非巡回グラフ（DAG）を作り、キー入力ごとにグラフをたどって判定します。

```js
import { build_keygraph } from "./keygraph.js";
const keygraph = build_keygraph();
keygraph.build("ひっしゅう");

document.body.addEventListener("keydown", e => {
    if (keygraph.next(e.key)) { /* 正しいキー */ }
    if (keygraph.is_finished()) { /* 打ち終わり */ }
});
```

使い方の詳細、DAG作成のアルゴリズム、性能は **[lib/README.md](lib/README.md)** を参照してください。

## 構成

```
index.html                 アプリ一覧（GitHub Pages のトップ）
lib/
  keygraph.js              ローマ字入力判定ライブラリ
  sound.js                 打鍵音
  README.md                ライブラリの説明
  images/                  README用の図
simple_typing_game/        シンプル版ゲームとメーカー
                           （同じフォルダに置くこと：メーカーが同階層のゲームURLを生成する）
typing_racing/             レーシング版
  app.mjs                  画面・キーイベント
  engine.mjs               keygraph を使ったタイピングエンジン
  keydata_mgr.mjs          打鍵記録の保存・読み込み
  replayer.mjs             記録の再生（疑似キーイベント）
  pixel.mjs                色付き1ピクセル画像の生成
  libs/CommClient.mjs      WebSocket サーバ（Cloud Run）クライアント ※現在の設定では未使用
tools/keygraph_visualizer/ DAG可視化ツール
```

## ローカルでの動かし方

ES Modules を使っているため、`file://` ではなく簡易サーバ経由で開いてください。

```
python -m http.server 8000
# → http://localhost:8000/
```

## 外部サービス

- URL短縮：[TinyURL OpenAPI](https://tinyurl.com/app/dev)（メーカー）
- アイコン：Font Awesome（メーカー）、Material Symbols（レーシング）
- グラフ描画：[d3.js](https://d3js.org/)（ビジュアライザー、CDN）

## ライセンス

パブリックドメイン（[The Unlicense](LICENSE)）です。商用利用、再配布、改変など自由に使えます。
