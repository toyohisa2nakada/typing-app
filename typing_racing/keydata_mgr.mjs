/*
*/
export async function build_keydata_mgr({ type, attr, value, dataset, ignore_last = false }) {
    const localStorage_key_header = "typing_racing_";
    const sha256 = async (str) => {
        const data = (new TextEncoder()).encode(str);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
    };
    const create_uuid = () => {
        return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c =>
            (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
        );
    };
    let CommClient = undefined;
    const init_CommClient = async () => {
        const module = await import("./libs/CommClient.mjs");
        CommClient = module.CommClient;
        await CommClient.init(`typing_racing_client_${Date.now()}`, {
            server_cmd: _ => {
                CommClient.send({ cmd: "set_type", type: "controller" });
            },
        });
    }
    const default_name = "ノーネーム";
    const keydata_mgr = {
        _keys: {
            saving: {},
            loaded: [],
            loaded_tm: 0,
        },
        _localStorage_key: localStorage_key_header + await sha256(dataset.map(e => e.str).join("")),
        _type: type,
        _type_attr: { attr, value },
        _ignore_last: ignore_last,
        _name: default_name,
        init: function () {
            // {ms:key,...}
            this._keys.saving = ({});
            // [[ms,key],...]
            this._keys.loaded = [];
        },
        _get_uuid: function () {
            const lkey = localStorage_key_header + "uuid";
            const uuid = localStorage.getItem(lkey) ?? create_uuid();
            localStorage.setItem(lkey, uuid);
            return uuid;
        },
        set_name: async function (name) {
            const name1 = name.trim().length === 0 ? default_name : name;
            if (name1 === this._name) {
                return;
            }
            this._name = name1;
            if (CommClient === undefined) {
                await init_CommClient();
            }
            CommClient.send({
                to_id: "cameras",
                cmd: "name",
                data: JSON.stringify({
                    uuid: this._get_uuid(),
                    name: this._name,
                }),
            });
        },
        save_key: async function ({ keydown_event, tm }) {
            if (this._keys.saving[tm] === undefined) {
                this._keys.saving[tm] = [keydown_event.key];
            } else {
                this._keys.saving[tm].push(keydown_event.key);
            }

            // ------------------------------------------
            // test smartphone
            /*
            if (CommClient === undefined) {
console.log("com init")
                await init_CommClient();
            }
            if (is_correct === false) {
console.log("send")
                CommClient.send({
                    to_id: "cameras",
                    cmd: "vibrate",
                    data: "200",
                });
            }*/
            // ------------------------------------------
        },
        clear: function () {
            localStorage.removeItem(this._localStorage_key)
        },
        save: async function ({ type } = {}) {
            type ??= this._type;
            if (this._keys.saving.length === 0) {
                return;
            }
            const record = () => {
                const tm0 = Object.keys(this._keys.saving).slice(-1)[0];
                return { tm: tm0, keys: this._keys.saving, created_date: Date.now() };
            };
            const tms = JSON.parse(localStorage.getItem(this._localStorage_key) ?? "[]");
            tms.forEach(e => { e.tm = Number(e.tm) });
            while (tms.length > 20) {
                const idx = tms.reduce((idx1, _, idx, array) => {
                    return array[idx1].tm > array[idx].tm ? idx1 : idx;
                }, 0);
                tms.splice(idx, 1);
            }
            if (type === "localStorage") {
                tms.push(record());
                localStorage.setItem(this._localStorage_key, JSON.stringify(tms));
            } else if (type === "websocket") {
                if (location.hostname !== "www.pecode.com") {
                    return;
                }
                if (CommClient === undefined) {
                    await init_CommClient();
                }
                const best = tms.reduce((a, e) => {
                    return a.tm < e.tm ? a : e;
                }, { tm: Number.MAX_SAFE_INTEGER });
                const rec = record();
                if (best.tm > rec.tm) {
                    CommClient.send({
                        to_id: "cameras",
                        cmd: "record",
                        data: JSON.stringify({
                            uuid: this._get_uuid(),
                            name: this._name,
                            localStorage_key: this._localStorage_key,
                            ...rec,
                        }),
                    });
                }
            }
        },
        load: async function ({ type, ignore_last } = {}) {
            type ??= this._type;
            ignore_last ??= this._ignore_last;
            if (type === "localStorage") {
                const { attr, value } = this._type_attr;
                const tm_keys = JSON.parse(
                    localStorage.getItem(this._localStorage_key)
                    ?? "[]"
                ).slice(0, ignore_last ? -1 : undefined).sort((e0, e1) => e0[attr] - e1[attr]).at(value);
                if (tm_keys === undefined) {
                    return false;
                }
                this._keys.loaded_tm = tm_keys.tm;
                this._keys.loaded = Object.entries(tm_keys.keys);
                return true;
            } else if (type === "websocket") {

            }
            return false;
        },
        length: function (type = "loaded") {
            return this._keys[type].length;
        },
        keys: function (index, type = "loaded") {
            return this._keys[type][index];
        },
        loaded_tm: function () {
            return this._keys.loaded_tm;
        },
    };
    if (type !== undefined && attr !== undefined && false === await keydata_mgr.load()) {
        return undefined;
    }
    return keydata_mgr;
}
