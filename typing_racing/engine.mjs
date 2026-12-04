/*
*/
export async function build_engine(params) {
    const { build_keygraph } = await import("../lib/keygraph.js");
    // タイプする文章(default and for debug)
    const dataset = params?.dataset ? params.dataset.map(e => ({ disp: e.disp, str: e.str })) : [
        // { disp: "えー改行ビー円マークしー", str: "a\nb\\c" },
        // { disp: "タイピングゲームの", str: "たいぴんぐげーむの" },
        // { disp: "打つ文字を", str: "うつもじを" },
        // { disp: "自分で", str: "じぶんで" },
        // { disp: "作ることが", str: "つくることが" },
        // { disp: "できます", str: "できます" },

        { disp: "学校", str: "がっこう" },
        { disp: "電車", str: "でんしゃ" },
        { disp: "友だち", str: "ともだち" },
        { disp: "雨の日", str: "あめのひ" },
        { disp: "運動会", str: "うんどうかい" },
        { disp: "海水浴", str: "かいすいよく" },
        { disp: "信号機", str: "しんごうき" },
        { disp: "東京", str: "とうきょう" },
        { disp: "未来", str: "みらい" },
        { disp: "旅行", str: "りょこう" },
        { disp: "音楽", str: "おんがく" },
        { disp: "花火", str: "はなび" },
        { disp: "空港", str: "くうこう" },
        { disp: "最後", str: "さいご" },
    ];
    const dataset_type = dataset[0].disp === undefined ? "program" : "hiragana";
    const keygraph_autocompletes = dataset_type === "program" ? [{
        seq_pattern: /^  /,
        fired: (key, next) => {
            next(" ");
            next(" ");
        },
    }] : [];
    return {
        // _debug: 0,
        _dataset_cur_index: -1,
        reset: function () {
            this._dataset_cur_index = -1;
        },
        start: function () {
            dataset.forEach(e => {
                e.keygraph = build_keygraph();
                keygraph_autocompletes.forEach(a => e.keygraph.register_autocomplete(a));
                e.keygraph.build(e.str);
            });
            // this._debug_keygraph = dataset[0].keygraph;
            this._dataset_cur_index = 0;
        },
        is_finished: function () {
            return this._dataset_cur_index < 0 || this._dataset_cur_index === dataset.length;
        },

        get_dataset_data: function (dataset_index, attr) {
            dataset_index ??= this._dataset_cur_index;
            return dataset[dataset_index]?.[attr];
        },
        seq: function (dataset_index) {
            return this.get_dataset_data(dataset_index, "str")
        },
        disp: function (dataset_index) {
            return this.get_dataset_data(dataset_index, "disp")
        },
        keygraph: function (dataset_index) {
            return this.get_dataset_data(dataset_index, "keygraph")
        },
        keydown: function (e) {
            const keygraph = this.keygraph();
            if (keygraph === undefined) {
                return;
            }
            const ret = {
                is_correct: keygraph.next(e.key),
                is_finished: keygraph.is_finished(),
            };
            // console.log(this._debug, e.key, ret.is_correct)
            if (ret.is_finished === true) {
                this._dataset_cur_index += 1;
            }
            return ret;
        },
        dataset: function () {
            return dataset;
        },
        dataset_index: function () {
            return this._dataset_cur_index;
        },
        dataset_type: function () {
            return dataset_type;
        },
        id: function () {
            return params.id;
        },
    };
}
