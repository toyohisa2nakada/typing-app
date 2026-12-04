/*
*/
export const app = {
    // rankingのための名前
    // _name: "ノーネーム",
    set_name: function (name) {
        // this._name = name;
        this._keydata_mgr.set_name(name);
    },

    _localStorage_key: "typing_racing_params",
    _params: {
        key_sounds_value: undefined,
    },

    // replay中
    _replaying: false,

    // タイピングゲームの本体（表示機能以外）
    _engines: [],
    // キーデータの保存、読み込み
    _keydata_mgr: undefined,
    // 対戦相手（またはリプレイ）
    _enemies: undefined,
    _replayers: [],
    _replayer_colors: ["red", "blue", "green", "orange", "purple", "cyan", "magenta", "gold"],
    _key_sounds_elem: undefined,
    // 残り時間を管理する
    _tm: {
        // setIntervalのid
        _id: undefined,
        // タイピングの開始時間
        _st: undefined,

        // 経過時間の取得
        tm: function () { const t = Date.now(); return t - (this._st ?? t) },
        // 時間の文字変換
        fm: function (t) { return (Number(t) / 1000).toFixed(1) },
        // 時間管理の初期化
        clear: function () { clearInterval(this._id); this._id = undefined; },
        // 時間管理の開始
        start: function (cb) {
            this.clear();
            this._st = Date.now();
            this._id = setInterval(() => { cb(this) }, 100);
        },
    },
    // scriptタグで読み込むscriptファイルの動的読み込み
    _load_script: function (fname) {
        return new Promise((resolve, reject) => {
            const sc = document.createElement("script");
            sc.type = "text/javascript";
            sc.src = fname;
            sc.onload = () => resolve();
            sc.onerror = (e) => reject(e);
            const s = document.getElementsByTagName("script")[0];
            s.parentNode.insertBefore(sc, s);
        });
    },
    _build_panel_elem_str: function (i) {
        return `<div class="panel_elem_${i} panel_elem"><div class="disp"></div><div class="seq_panel"></div><pre class="keys"><span class="done"></span><span class="candidate"></span></pre></div>`;
    },
    _build_html: async function (elem, n_enemies) {
        const { build_pixel } = await import("./pixel.mjs");
        const style = document.createElement("style");
        style.textContent = `
            /* 画面上のトップレベル要素 */
            .inner {
                text-align: center;
            }

            /* タイプする（した）キーの表示 */
            .keys {
                tab-size: 4;
            }

            /* 文字が横にスライドするアニメーションのための表示領域設定 */
            #timeline {
                overflow: hidden;
                width: 600px;
                margin: auto;
                position: relative;
            }
            
            /* タイピングする文字の全体（これから打つもの、打ったもの） */
            #panel {
                display: flex;
            }
            
            .panel_elem {
                font-size: normal;
                width: 200px;
                height: 400px;
                text-align: center;
                flex-shrink: 0;
                color: rgba(0,0,0,0.2);
            }
            .panel_elem_1 {
                color: rgba(0,0,0,1.0);
            }
            
            .panel_overlay {
                position: absolute;
                display: flex;
                align-items: center;
                justify-content: center;
                background-color: rgba(255,255,255,1.0);
                visibility: hidden;
            }

            /* 打ち終わった文字 */
            .done {
                color: lightgrey;
                background-color: whitesmoke;
            }
            
            /* ヒットした文字(1文字ずつのエフェクト) */
            .hit {
                display: inline-block;
                animation: hit_effect 0.3s ease-out;
                /*position: relative;*/
            }
            /*
            .hit .fire {
                position: absolute;
                left: 0px;
                top: 0px;
                width: 20px;
                height: 20px;
            }
            */

            @keyframes hit_effect {
                0% {
                    color: deepskyblue;
                    transform: scale(1.5);
                    opacity: 1;
                }
                100% {
                    color: black;
                    transform: scale(1);
                    opacity: 1;
                }
            }
  
            /* 記録などを表示するヘッダー部分 */
            #header {
                font-size: small;
                margin: 10px;
            }

            /* 付加情報を与えるフッター部分 */
            #footer {
                margin: 40px;
                font-size: x-small;
                display: none;
            }

            /* 時間表示部分 */
            #time {
                font-size: large;
            }
                
            /* 分割された ひらがな の部分 */
            .seq {
                position: relative;
            }

            /* 対戦相手のカーソル */
            .enemy {
                position: absolute;
                left: 0;
                width: 100%;
                height: 4px;
                pointer-events: none;
                z-index: 1;
                display: none;
            }
            .enemy.done {
                display: inline;
            }
            .enemy_time_panel {
                position: relative;
                vertical-align: 2px;
                margin: 0 2px;
            }
            .enemy_time_underline {
                position: absolute;
                left: 0;
                width: 100%;
                height: 4px;
                pointer-events: none;
                bottom: 0px;
            }
                
            .control_button {
                margin-left: 10px;
                font-size: xx-small;
            }
        `;
        style.textContent += [...Array(n_enemies).keys()].map((_, i) => `.enemy_${i}{bottom:-${i * 5}px;}`).join("\n");
        document.head.appendChild(style);

        // google icon
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined";
        document.head.appendChild(link);

        const enemies_times = [...Array(n_enemies).keys()].map(i => `<span class="enemy_time_panel"><span id="enemy_time_${i}" class="enemy_time not_set">0.0</span><img src="${build_pixel(this._replayer_colors[i % this._replayer_colors.length])}" class="enemy_time_underline"></span>`).join("");
        elem.innerHTML += `
            <div id="header" class="inner">
                <span id="time_panel">
                    <span>経過時間</span>
                    <span id="time"></span>
                    ${enemies_times}
                </span>
                <button id="replay" class="control_button" title="リプレイ">
                    <span class="material-symbols-outlined">undo</span>
                </button>
                <button id="reload" class="control_button" title="やり直し">
                    <span class="material-symbols-outlined">restart_alt</span>
                </button>
                <button id="reset_localStorage" class="control_button" title="履歴のリセット">
                    <span class="material-symbols-outlined">delete_forever</span>
                </button>
                <label>タイプ音
                    <select id="key_sounds">
                        <option value=""></option>
                        <option value="default" selected>タイプライター</option>
                        <option value="peen">ピーン</option>
                        <option value="punch">パンチ</option>
                        <option value="kok">コッ</option>
                        <option value="hyu">ヒュッ</option>
                        <option value="slash">斬る</option>
                        <option value="temple_bell">鐘</option>
                        <option value="taiko">太鼓</option>
                        <option value="hit">打撃</option>
                        <option value="wooden_clappers">拍子木</option>
                        <option value="by_key">キーに応じて変化する</option>
                    </select>
                </label>

                <!-- test smartphone 連携
                <button id="test_smartphone" class="control_button" title="テスト スマホ連携">
                    <span class="material-symbols-outlined">settings_remote</span>
                </button>
                -->
            </div>
        `;
        elem.innerHTML += `
            <div id="timeline" class="inner"><div id="panel">
                ${[...Array(3).keys()].map(i => this._build_panel_elem_str(i)).join("")}
            </div></div>
        `;
        elem.innerHTML += `
            <div id="footer" class="inner">
                <span></span>
            </div>
        `;

        // panelを覆うラッパーの作成
        const target = document.querySelector("#timeline");
        const overlay = document.createElement("div");
        const rect = target.getBoundingClientRect();
        overlay.classList.add("panel_overlay");
        overlay.style.width = `${rect.width}px`;
        overlay.style.height = `${rect.height}px`;
        overlay.style.left = `0px`;
        overlay.style.top = `0px`;
        target.appendChild(overlay);
    },
    // 打ち終わった文字、これから打つ文字の例を表示する。
    _display: await (async function () {
        const { build_pixel } = await import("./pixel.mjs");

        // 前の表示のときの状態を保存する
        const prev = {
            _dataset_index: [-1],
            _key_done: [""],
            get: function (key) {
                return this[`_${key}`][1];
            },
            set: function ({ dataset_index, key_done }) {
                this._dataset_index.push(dataset_index);
                this._key_done.push(key_done);
            },
            is_changed: function ({ dataset_index = false, key_done = false }) {
                if (dataset_index && this._dataset_index[0] !== this._dataset_index[1]) {
                    return true;
                }
                if (key_done && this._key_done[0] !== this._key_done[1]) {
                    return true;
                }
                return false;
            },
            next: function () {
                this._dataset_index.shift();
                this._key_done.shift();
            },
        }

        // 問題が横にスクロールするアニメーション
        const panel_animation = {
            _elem: undefined,
            _animating: false,
            _setting: "transform 0.5s ease",
            _finished: function () {
                if (this._animating === false) {
                    return;
                }
                // console.log("finished")
                this._animating = false;
                this._elem.removeChild(this._elem.firstElementChild);
                this._elem.style.transition = "none";
                this._elem.style.transform = "translateX(0)";

                void this._elem.offsetWidth;
                this._elem.style.transition = this._setting;
            },
            start: function ({ elem, panel_elem_str }) {
                // console.log("start")
                this._elem = elem;
                this.cancel();
                Array.from(this._elem.children).forEach((e, i) => {
                    e.classList.remove(`panel_elem_${i}`);
                    e.classList.add(`panel_elem_${i - 1}`);
                });
                const wrapper = document.createElement("div");
                wrapper.innerHTML = panel_elem_str;
                const next_panel_elem = wrapper.firstElementChild;
                this._elem.appendChild(next_panel_elem);
                this._elem.style.transition = this._setting;

                this._elem.style.transform = "translateX(-200px)";
                this._animating = true;
                this._elem.addEventListener("transitionend", this._finished.bind(this), { once: true });
            },
            cancel: function () {
                if (this._animating) {
                    this._elem.removeEventListener("transitionend", this._finished);
                    this._finished();
                }
            },
        };

        // ひらがなの部分
        let seq_spans = undefined;
        const reset_seq_spans = () => {
            seq_spans?.flat().forEach(e => e.remove());
            seq_spans = [[], [], []];
        }
        reset_seq_spans();
        const add_seq_spans = (seq, di, ids) => {
            Array.from(seq).forEach(s => {
                seq_spans[di].push([
                    document.createElement("span"),
                    e => e.classList.add("seq"),
                    e => {
                        if (s === "\n") {
                            e.appendChild(document.createElement("br"))
                        } else {
                            e.innerHTML = s.replace(/ /g, "&nbsp;");
                            ids.forEach(id => {
                                const color = app._replayer_colors[id % app._replayer_colors.length];
                                e.innerHTML += `<img src="${build_pixel(color)}" class="enemy enemy_${id}">`;
                            })
                        }
                    },
                ].a2e());
            })
            const elem = document.querySelector(`#panel .panel_elem_${di} .seq_panel`);
            seq_spans[di].forEach(e => elem.appendChild(e));
        }
        return function ({ disp, reset_panel_elems } = {}) {
            if (disp !== undefined) {
                document.querySelector(".panel_overlay").style.visibility = "visible";
                document.querySelector(".panel_overlay").textContent = disp;
                return;
            }
            if (reset_panel_elems === true) {
                panel_animation.cancel();
                [".disp", ".seq_panel", ".keys .done", ".keys .candidate"].forEach(sel => {
                    document.querySelectorAll(sel).forEach(e => e.textContent = "");
                });
                prev.set({ dataset_index: -1, key_done: "" });
                prev.next();
            }

            // タイピングする文字がすでに画面に表示されていない場合
            if (this._engines[0].is_finished() === true) {
                return;
            }
            document.querySelector(".panel_overlay").style.visibility = "hidden";

            // 現在の状態をセット
            prev.set({
                dataset_index: this._engines[0].dataset_index(),
                key_done: this._engines[0].keygraph(this._engines[0].dataset_index())?.key_done() ?? "",
            });

            if (prev.is_changed({ dataset_index: true })) {
                reset_seq_spans();
                panel_animation.start({
                    elem: document.querySelector("#panel"),
                    panel_elem_str: this._build_panel_elem_str(2)
                });
            }

            if (prev.is_changed({ dataset_index: true, key_done: true })) {
                [...Array(3).keys()].forEach(di => {
                    const dataset_index = prev.get("dataset_index") + di - 1;
                    const seq = this._engines[0].seq(dataset_index);
                    if (seq !== undefined && seq_spans[di].length === 0) {
                        add_seq_spans(seq, di, this._engines.slice(1).map(e => e.id()));
                    }

                    const elems = {
                        disp: document.querySelector(`#panel .panel_elem_${di} .disp`),
                        key_done: document.querySelector(`#panel .panel_elem_${di} .keys .done`),
                        key_candidate: document.querySelector(`#panel .panel_elem_${di} .keys .candidate`),
                    }
                    const key_done0 = elems.key_done.textContent;
                    const strs = {
                        disp: this._engines[0].disp(dataset_index) ?? "",
                        key_done: this._engines[0].keygraph(dataset_index)?.key_done() ?? "",
                        key_candidate: this._engines[0].keygraph(dataset_index)?.key_candidate() ?? "",
                    };
                    const d_key_done = strs.key_done.slice(key_done0.length);
                    elems.disp.innerText = strs.disp;
                    elems.key_done.innerHTML = `${key_done0}<span class="hit">${d_key_done}</span>`;
                    elems.key_candidate.innerText = strs.key_candidate;
                    [...Array(this._engines[0].keygraph(dataset_index)?.seq_ptr()).keys()].forEach(i => {
                        seq_spans[di][i]?.classList.add("done");
                        if (this._engines[0].dataset_type() === "program" && seq_spans[di][i]?.textContent.length > 0) {
                            seq_spans[di][i]?.classList.add("hit");
                        }
                    });
                });
            }
            this._engines.slice(1).forEach(engine => {
                [...Array(3).keys()].forEach(di => {
                    const seq_ptr = engine.keygraph(prev.get("dataset_index") + di - 1)?.seq_ptr();
                    [...Array(seq_ptr).keys()].forEach(e => {
                        const elem = seq_spans[di][e]?.querySelector(`.enemy_${engine.id()}`);
                        elem?.classList.add("done");
                    });
                })
            });
            prev.next();
        }
    })(),
    _keydown: async function (e) {
        // タブキーの場合は、入力要素が他に移動しないようにデフォルト処理を抑制する。
        if (e.key === "Tab") {
            e.preventDefault();
        }
        const { is_correct, is_finished } = this._engines[0].keydown(e);
        await this._keydata_mgr.save_key({
            keydown_event: e,
            tm: this._tm.tm(),
            is_correct,
        });
        if (is_correct) {
            // タイプ音を鳴らす。
            sound.play({ type: this._key_sounds_elem.value, key: e.key });

            if (this._engines[0].is_finished()) {
                this._keydata_mgr.save({ type: "websocket" });
                if (this._replaying === false) {
                    this._keydata_mgr.save();
                }
                this._reset("終わりです。お疲れ様です。\nスペースキーで再スタートします。");
            } else {
                this._display();
            }
        } else {
            /**
             * ! test smartphone 連携
             **/
            this._webrtc_channel?.send(e.key)
        }
    },
    _start: async function ({ replay } = {}) {
        const { build_replayer } = await import("./replayer.mjs");
        const { build_keydata_mgr } = await import("./keydata_mgr.mjs");

        sound.init();

        this._replaying = replay ?? false;
        await this._reset_enemies({ ignore_last: this._replaying });

        // replay
        if (this._replaying) {
            const keydata_mgr = await build_keydata_mgr({
                type: "localStorage",
                attr: "created_date",
                value: -1,
                dataset: this._engines[0].dataset(),
            });
            if (keydata_mgr === undefined) {
                this._replaying = false;
                return;
            }
            this._replayers.push(build_replayer({
                keydata_mgr,
                tm: this._tm,
                ev_type: "keydown",
            }));
        }

        this._display({ reset_panel_elems: true });
        this._tm.start(tm => {
            if (this._engines[0].is_finished() === false) {
                document.getElementById("time").innerText = tm.fm(tm.tm());
            }
        });
        this._keydata_mgr.init();
        this._engines.forEach(e => e.reset());
        this._engines[0].start();
        this._replayers.forEach((e, i) => {
            this._engines[i + 1]?.start();
            e.start();
        });
        this._display();
    },
    init: async function ({ parent_elem, enemies = [], dataset = undefined }) {
        [Array, "a2e"].reduce((a, e) => { a.prototype[e] = function () { return this.reduce((e, f) => { f(e); return e; }); }; Object.defineProperty(a.prototype, e, { enumerable: false }); });

        // resetのためのenemies保存
        this._enemies = enemies;

        // sound.jsの初期化
        await this._load_script("../lib/sound.js");

        // 設定の読み込み
        this._params = JSON.parse(localStorage.getItem(this._localStorage_key) ?? "{}");

        // html要素, cssの設定
        await this._build_html(parent_elem, this._enemies.length);
        this._key_sounds_elem = document.getElementById("key_sounds");
        if (this._params.key_sounds_value === undefined) {
            this._params.key_sounds_value = this._key_sounds_elem.value;
        } else {
            this._key_sounds_elem.value = this._params.key_sounds_value;
        }
        this._key_sounds_elem.addEventListener("change", e => {
            this._params.key_sounds_value = this._key_sounds_elem.value;
            localStorage.setItem(this._localStorage_key, JSON.stringify(this._params));
        })

        // 自分と対戦相手用のタイピングエンジンを作成
        const { build_keydata_mgr } = await import("./keydata_mgr.mjs");
        const { build_engine } = await import("./engine.mjs");
        this._engines.push(await build_engine({ dataset }));
        if (this._engines[0].dataset_type() === "program") {
            const style = document.createElement('style');
            style.textContent = `.keys { display: none; }
                .panel_elem { text-align: left; }`;
            document.head.appendChild(style);
        }

        // キーデータの保存
        this._keydata_mgr = await build_keydata_mgr({ type: "localStorage", dataset: this._engines[0].dataset() });

        // replay
        document.querySelector("#replay").addEventListener("click", e => {
            this._start({ replay: true });
        });
        // やり直し
        document.querySelector("#reload").addEventListener("click", e => {
            location.reload();
        });
        // 履歴のリセット
        document.querySelector("#reset_localStorage").addEventListener("click", e => {
            if (confirm("履歴をリセットしてページをリロードします。よろしいですか？")) {
                this._keydata_mgr.clear();
                location.reload();
            }
        });

        // 時間を表示
        document.querySelector("#time").innerText = this._tm.fm(this._tm.tm());

        document.body.addEventListener("keydown", async e => {
            // console.log(`key"${e.key}"==>`)
            if (this._engines[0].is_finished() === false) {
                await this._keydown(e);
                return;
            }
            if (e.key === " ") {
                await this._start();
            }
        });
        this._reset("スペースキーでスタートします。");

        /**
         * ! test smartphone 連携
         **/
        // 試作機能のため無効化。webrtc.js / firestore.js は _local/experiments/libs/ に退避済み。
        // document.getElementById("test_smartphone")?.addEventListener("click", async e => {
        //     const webrtc = await import("./libs/webrtc.js");
        //     const room_id = `room_${Math.floor(Math.random() * 100000).toString().padStart(5, '0')}`
        //     console.log("before connect ", room_id)
        //     this._webrtc_channel = await webrtc.connect({ room_id });
        //     console.log("connected - ");
        //     this._webrtc_channel.onmessage = e => {
        //         console.log(e.data)
        //     }
        // })
    },
    _reset_enemies: async function ({ ignore_last } = { ignore_last: false }) {
        const { build_engine } = await import("./engine.mjs");
        const { build_keydata_mgr } = await import("./keydata_mgr.mjs");
        const { build_replayer } = await import("./replayer.mjs");

        this._engines.splice(1);
        this._replayers.splice(0);

        const dataset = this._engines[0].dataset();
        const dataset_type = this._engines[0].dataset_type();
        for (let id = 0; id < this._enemies.length; id += 1) {
            const time_panel_elem = document.querySelector(`#enemy_time_${id}`);
            const [type, attr, value] = this._enemies[id].split(".");
            const keydata_mgr = await build_keydata_mgr({ type, attr, value, dataset, ignore_last });
            if (keydata_mgr !== undefined) {
                const engine_index = this._engines.push(await build_engine({
                    dataset, dataset_type, id,
                })) - 1;
                this._replayers.push(build_replayer({
                    keydata_mgr,
                    tm: this._tm,
                    ev_type: ev => {
                        this._engines[engine_index].keydown(ev);
                        this._display();
                    },
                }));
                time_panel_elem.innerText = this._tm.fm(keydata_mgr.loaded_tm());
                time_panel_elem.parentElement.style.display = "inline";
            } else {
                time_panel_elem.parentElement.style.display = "none";
            }
        }

        this._engines.forEach((e, i) => e._debug = i)
    },
    // ゲームの初期化、msgは初期化後に画面に表示する文字
    _reset: function (msg) {
        document.getElementById("time").innerText = this._tm.fm(this._tm.tm());
        this._display({ disp: msg });
    },
}
