/*
*/
export function build_replayer({ keydata_mgr, tm, ev_type = "keydown" }) {
    return {
        _next_fire_index: 0,
        _create_keydown_event: function (key) {
            return new KeyboardEvent("keydown", {
                key,
                bubbles: true,
                cancelable: true,
            });
        },
        start: function (/*{ tm, ev_type = "keydown" }*/) {
            if (keydata_mgr.length() === 0) {
                return;
            }
            this._next_fire_index = 0;
            const next = () => {
                for (; this._next_fire_index < keydata_mgr.length() && keydata_mgr.keys(this._next_fire_index)[0] <= tm.tm(); this._next_fire_index += 1) {
                    const event = this._create_keydown_event(keydata_mgr.keys(this._next_fire_index)[1]);
                    if (ev_type === "keydown") {
                        document.body.dispatchEvent(event);
                    } else if (typeof ev_type === "function") {
                        ev_type(event);
                    }
                }
                if (this._next_fire_index < keydata_mgr.length()) {
                    setTimeout(next, keydata_mgr.keys(this._next_fire_index)[0] - tm.tm());
                }
            }
            next();
        },
    }
}
