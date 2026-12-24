/*!
 * WarekiInput v1.1.0 - 和暦でも西暦でも打てる日付入力欄
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
(function (root, factory) {
    'use strict';
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else if (root) root.WarekiInput = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.1.0';
    var WEEK = '日月火水木金土';
    var MAX_LENGTH = 64;         // これより長い入力は日付として扱わない（極端に長い文字列の処理を避ける）

    // code は 7桁表記（GYYMMDD）で使う元号コード
    var ERAS = [
        { key: 'R', name: '令和', short: '令', code: 5, from: '2019-05-01', to: null },
        { key: 'H', name: '平成', short: '平', code: 4, from: '1989-01-08', to: '2019-04-30' },
        { key: 'S', name: '昭和', short: '昭', code: 3, from: '1926-12-25', to: '1989-01-07' },
        { key: 'T', name: '大正', short: '大', code: 2, from: '1912-07-30', to: '1926-12-25' },
        { key: 'M', name: '明治', short: '明', code: 1, from: '1868-10-23', to: '1912-07-30' }
    ];
    var MIN = '1873-01-01';      // これより前は旧暦で、月日をそのまま西暦に置き換えられない
    var ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) {
        for (var k in from) if (has(from, k) && from[k] != null && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') to[k] = from[k];
        return to;
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function isoOf(y, m, d) { return ('000' + y).slice(-4) + '-' + pad(m) + '-' + pad(d); }
    function exists(y, m, d) { var t = new Date(Date.UTC(2000, m - 1, d)); t.setUTCFullYear(y, m - 1, d); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; }
    function isIso(v) { var m = ISO.exec(typeof v === 'string' ? v : ''); return !!m && exists(+m[1], +m[2], +m[3]); }
    function split(iso) { var p = iso.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
    function shift(iso, days) { return new Date(Date.parse(iso + 'T00:00:00Z') + days * 864e5).toISOString().slice(0, 10); }
    function todayIso() { return new Date(Date.now() + 324e5).toISOString().slice(0, 10); }      // 日本時間の今日
    function startYear(era) { return +era.from.slice(0, 4); }

    /**
     * 'today' / 'today+7d' / 'today-18y' / 'today-6m' / '2026-01-01' を ISO 形式にする。読めなければ null
     * 月・年の加減で日が無くなるとき（3月31日の1か月前など）は、その月の末日にする
     */
    function resolveDate(v, today) {
        if (v == null || v === '') return null;
        var s = String(v).replace(/\s+/g, '').toLowerCase(), m;
        if (isIso(s)) return s;
        if (!(m = /^today(?:([+-])(\d{1,5})([dmy]))?$/.exec(s))) return null;
        var base = isIso(today) ? today : todayIso();
        if (!m[1]) return base;
        var n = (m[1] === '-' ? -1 : 1) * +m[2];
        if (m[3] === 'd') return shift(base, n);
        var p = split(base), months = p.y * 12 + (p.m - 1) + (m[3] === 'y' ? n * 12 : n), y = Math.floor(months / 12), mo = months - y * 12 + 1;
        if (y < 1 || y > 9999) return null;
        var last = new Date(Date.UTC(2000, mo, 0)); last.setUTCFullYear(y, mo, 0);
        return isoOf(y, mo, Math.min(p.d, last.getUTCDate()));
    }

    function kanjiNum(s) {
        return s.replace(/[〇零一二三四五六七八九十百千]+/g, function (k) {
            var D = '〇一二三四五六七八九', units = { '十': 10, '百': 100, '千': 1000 };
            k = k.replace(/零/g, '〇');
            if (!/[十百千]/.test(k)) return k.replace(/./g, function (c) { return D.indexOf(c); });
            var n = 0, cur = 0;
            k.replace(/./g, function (c) {
                if (has(units, c)) { n += (cur || 1) * units[c]; cur = 0; } else cur = cur * 10 + D.indexOf(c);
                return '';
            });
            return String(n + cur);
        });
    }

    function eraOf(iso) {
        for (var i = 0; i < ERAS.length; i++) if (iso >= ERAS[i].from) return ERAS[i];
        return null;
    }
    function fail(code, message, extra) { return extend({ ok: false, code: code, message: message }, extra || {}); }

    /**
     * 入力を解釈して { ok, iso, era } または { ok:false, code, message, suggestion } を返す
     * overflow: 'suggest'（既定・平成35年などはエラーにして候補を出す） / 'convert'（そのまま換算する）
     * noYear  : 'error'（既定） / 'current'（月日だけなら今年とみなす）
     * min, max: '2026-01-01' / 'today' / 'today-18y' など
     * today   : 基準にする今日の日付（ISO）。省略時は日本時間の今日
     */
    function parse(input, opts) {
        var o = opts || {}, today = isIso(o.today) ? o.today : todayIso(), raw = String(input == null ? '' : input);
        var min = resolveDate(o.min, today), max = resolveDate(o.max, today);
        if (raw.length > MAX_LENGTH) return fail('format', '日付として読み取れません');
        var s = (raw.normalize ? raw.normalize('NFKC') : raw).replace(/[\s　]+/g, '').replace(/\([日月火水木金土](?:曜日?)?\)$/, '').toUpperCase();
        if (!s) return fail('empty', '');
        var rel = { '今日': 0, '本日': 0, 'きょう': 0, '昨日': -1, 'きのう': -1, '一昨日': -2, 'おととい': -2, '明日': 1, 'あした': 1, 'あす': 1, '明後日': 2, 'あさって': 2 };
        if (has(rel, s)) return done(shift(today, rel[s]));
        s = kanjiNum(s).replace(/元(?=年|[.\-\/])/, '1').replace(/[‐‑–—―−ー~〜]/g, '-');

        var m, era, i, y;
        if ((m = /^(\d{4})(\d{2})(\d{2})$/.exec(s))) return west(+m[1], +m[2], +m[3]);
        if ((m = /^([1-5])(\d{2})(\d{2})(\d{2})$/.exec(s))) {
            for (i = 0; i < ERAS.length; i++) if (ERAS[i].code === +m[1]) return wareki(ERAS[i], +m[2], +m[3], +m[4]);
        }
        for (i = 0; i < ERAS.length && !era; i++) {
            [ERAS[i].name, ERAS[i].short, ERAS[i].key].some(function (p) {
                if (s.indexOf(p) === 0) { era = ERAS[i]; s = s.slice(p.length); return true; }
                return false;
            });
        }
        if (era) {
            if ((m = /^\.?(\d{1,2})[年.\-\/](\d{1,2})[月.\-\/](\d{1,2})日?$/.exec(s)) || (m = /^(\d{2})(\d{2})(\d{2})$/.exec(s))) return wareki(era, +m[1], +m[2], +m[3]);
            return fail('format', '「' + era.key + '8.12.23」のように年・月・日を入力してください');
        }
        if ((m = /^(\d{4})[年.\-\/](\d{1,2})[月.\-\/](\d{1,2})日?$/.exec(s))) return west(+m[1], +m[2], +m[3]);
        if ((m = /^(\d{1,2})[月.\-\/](\d{1,2})日?$/.exec(s))) {
            if (o.noYear === 'current') return west(+today.slice(0, 4), +m[1], +m[2]);
            return fail('no-year', '年も入力してください');
        }
        // 「85/4/1」「850401」は昭和85年か1985年か決められないため、聞き返す
        if (/^\d{1,2}[年.\-\/]\d{1,2}[月.\-\/]\d{1,2}日?$/.test(s) || /^\d{6}$/.test(s)) return fail('ambiguous', '元号（R・H・S など）を付けるか、西暦4桁で入力してください');
        return fail('format', '日付として読み取れません');

        function done(iso) {
            if (iso < MIN) return fail('too-old', '明治6年（1873年）より前の日付には対応していません');
            if (min && iso < min) return fail('min', format(min, 'slash') + ' 以降の日付を入力してください', { iso: null });
            if (max && iso > max) return fail('max', format(max, 'slash') + ' 以前の日付を入力してください', { iso: null });
            return { ok: true, iso: iso, era: eraOf(iso).name };
        }
        function west(yy, mm, dd) {
            if (!exists(yy, mm, dd)) return fail('not-exist', '存在しない日付です');
            return done(isoOf(yy, mm, dd));
        }
        function wareki(e, n, mm, dd) {
            if (n < 1) return fail('not-exist', '年は1（元年）以上で入力してください');
            y = startYear(e) + n - 1;
            if (!exists(y, mm, dd)) return fail('not-exist', '存在しない日付です');
            var iso = isoOf(y, mm, dd);
            if (iso < e.from || (e.to && iso > e.to)) {
                var right = iso < MIN ? '' : format(iso, 'wareki');
                if (o.overflow === 'convert' && e.to && iso > e.to) { var r = done(iso); if (r.ok) r.notice = right; return r; }
                return fail('era-range', e.name + (n === 1 ? '元' : n) + '年' + mm + '月' + dd + '日は' + e.name + 'の期間外です' + (right ? '（' + right + '？）' : ''), { suggestion: right ? iso : null });
            }
            return done(iso);
        }
    }

    // style: wareki（令和8年12月23日） short（R8.12.23） slash（2026/12/23） iso（2026-12-23） kanji（2026年12月23日） code（5081223）
    function format(iso, style) {
        if (!isIso(iso)) return '';
        var p = split(iso), e = eraOf(iso), n = e ? p.y - startYear(e) + 1 : 0;
        if (style === 'iso') return iso;
        if (style === 'slash' || !e) return p.y + '/' + p.m + '/' + p.d;
        if (style === 'kanji') return p.y + '年' + p.m + '月' + p.d + '日';
        if (style === 'short') return e.key + n + '.' + p.m + '.' + p.d;
        if (style === 'code') return e.code + pad(n) + pad(p.m) + pad(p.d);
        return e.name + (n === 1 ? '元' : n) + '年' + p.m + '月' + p.d + '日';
    }
    function weekday(iso) { return isIso(iso) ? WEEK[new Date(iso + 'T00:00:00Z').getUTCDay()] : ''; }
    // 和暦の部品に分ける: { era:'令和', key:'R', year:8, westernYear:2026, month:12, day:23, weekday:'水' }
    function parts(iso) {
        if (!isIso(iso)) return null;
        var p = split(iso), e = eraOf(iso);
        return { era: e ? e.name : null, key: e ? e.key : null, year: e ? p.y - startYear(e) + 1 : null, westernYear: p.y, month: p.m, day: p.d, weekday: weekday(iso) };
    }
    /**
     * 満年齢。既定は誕生日当日に加算（2月29日生まれは平年では3月1日に加算）
     * legal = true のときは「年齢計算ニ関スル法律」に合わせ、誕生日の前日に加算する
     */
    function age(iso, on, legal) {
        if (!isIso(iso)) return NaN;
        var ref = isIso(on) ? on : todayIso();
        if (legal) ref = shift(ref, 1);
        var a = split(iso), b = split(ref);
        return b.y - a.y - (b.m * 100 + b.d < a.m * 100 + a.d ? 1 : 0);
    }

    // ---------- 入力欄 ----------
    var CSS = '.warekiinput{display:inline-flex;flex-direction:column;gap:.25em;vertical-align:top;position:relative}' +
        '.warekiinput-row{display:flex;gap:.35em;align-items:stretch}.warekiinput-row>input:first-child{flex:1;min-width:0}' +
        '.warekiinput-btn{padding:0 .7em;min-width:2.75em;font:inherit;border:1px solid var(--warekiinput-border,#8a95a3);border-radius:.35em;background:var(--warekiinput-btn-bg,#fff);color:var(--warekiinput-btn-color,#1c2733);cursor:pointer}' +
        '.warekiinput-btn:disabled{opacity:.5;cursor:default}' +
        '.warekiinput-pick{position:absolute;right:0;top:0;width:2.75em;height:2.2em;opacity:0;pointer-events:none;border:0;padding:0}' +
        '.warekiinput-hint{font-size:.875em;min-height:1.5em;line-height:1.5;color:var(--warekiinput-hint,#44515f)}' +
        '.warekiinput-hint[data-state=error]{color:var(--warekiinput-error,#b3261e)}' +
        '.warekiinput-hint button{font:inherit;margin-left:.4em;padding:.1em .6em;border:1px solid currentColor;border-radius:.3em;background:transparent;color:inherit;cursor:pointer}';
    var seq = 0;
    function config() { return (window && window.WAREKIINPUT_CONFIG) || {}; }
    function bool(v) { return v != null && v !== 'false'; }

    function injectCss() {
        var c = config();
        if (c.css === false || document.getElementById('warekiinput-css')) return;
        var st = document.createElement('style'); st.id = 'warekiinput-css'; st.textContent = CSS;
        if (c.nonce) st.setAttribute('nonce', c.nonce);         // Content-Security-Policy の nonce に対応
        document.head.insertBefore(st, document.head.firstChild);
    }

    function Field(input, opts) {
        var a = function (n) { return input.getAttribute('data-' + n); }, self = this;
        var o = extend({ format: 'wareki', submit: 'iso', overflow: 'suggest', noYear: 'error', age: false, picker: true, hint: true, min: null, max: null }, config());
        extend(o, { format: a('format'), submit: a('submit'), overflow: a('overflow'), noYear: a('no-year'), min: a('min'), max: a('max') });
        if (a('age') != null) o.age = a('age') === 'legal' ? 'legal' : bool(a('age'));
        if (a('picker') != null) o.picker = bool(a('picker'));
        if (a('hint') != null) o.hint = bool(a('hint'));
        extend(o, opts || {});
        this.options = o; this.input = input; this.iso = ''; this.listeners = [];

        injectCss();
        // type="date" などのままでは「R8.12.23」と打てないため、文字の欄にする
        this.originalType = input.getAttribute('type');
        if (/^(date|datetime-local|month|week|number)$/.test(input.type)) input.type = 'text';

        var wrap = this.wrap = document.createElement('span'), row = document.createElement('span');
        wrap.className = 'warekiinput'; row.className = 'warekiinput-row';
        input.parentNode.insertBefore(wrap, input); wrap.appendChild(row); row.appendChild(input);

        // 送信用の値は隠し項目に入れ、元の name を引き継ぐ
        this.hidden = document.createElement('input');
        this.hidden.type = 'hidden';
        this.originalName = input.getAttribute('name');
        if (input.name) { this.hidden.name = input.name; input.setAttribute('data-original-name', input.name); input.removeAttribute('name'); }
        wrap.appendChild(this.hidden);

        if (o.picker) {
            var pick = this.pick = document.createElement('input'), btn = this.button = document.createElement('button');
            pick.type = 'date'; pick.className = 'warekiinput-pick'; pick.tabIndex = -1; pick.setAttribute('aria-hidden', 'true');
            btn.type = 'button'; btn.className = 'warekiinput-btn'; btn.textContent = o.pickerLabel || '選択'; btn.setAttribute('aria-label', 'カレンダーから選ぶ');
            row.appendChild(btn); row.appendChild(pick);
            this.on(btn, 'click', function () {
                // 「today」は日付が変わるため、開くたびに計算し直す
                var lo = resolveDate(o.min), hi = resolveDate(o.max);
                pick.min = lo && lo > MIN ? lo : MIN; pick.max = hi || '';
                pick.value = self.iso;
                try { pick.showPicker(); } catch (e) { pick.focus(); pick.click(); }
            });
            this.on(pick, 'change', function (ev) { ev.stopPropagation(); if (pick.value) { self.setValue(pick.value); self.emit(); self.input.focus(); } });
            this.on(pick, 'input', function (ev) { ev.stopPropagation(); });
        }
        if (o.hint) {
            this.hint = document.createElement('span');
            this.hint.className = 'warekiinput-hint'; this.hint.id = 'warekiinput-hint-' + (++seq);
            this.hint.setAttribute('aria-live', 'polite');
            this.describedBy = input.getAttribute('aria-describedby');
            input.setAttribute('aria-describedby', [this.describedBy, this.hint.id].filter(Boolean).join(' '));
            wrap.appendChild(this.hint);
        }
        this.addedAutocomplete = !input.getAttribute('autocomplete');
        if (this.addedAutocomplete) input.setAttribute('autocomplete', 'off');

        this.on(input, 'input', function (ev) { if (!ev.isComposing) self.update(false); });
        this.on(input, 'compositionend', function () { self.update(false); });
        this.on(input, 'change', function () { self.update(true); });
        this.on(input, 'blur', function () { self.update(true); });
        this.on(input, 'keydown', function (ev) {
            if (ev.isComposing || !self.iso || input.readOnly || input.disabled || (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown')) return;
            var next = shift(self.iso, ev.key === 'ArrowUp' ? 1 : -1), r = self.parse(next);
            ev.preventDefault();
            if (r.ok) { self.setValue(next); self.emit(); }
        });
        this.initial = input.defaultValue;
        if (input.form) this.on(input.form, 'reset', function () { setTimeout(function () { input.value = self.initial; self.update(true); }, 0); });

        // disabled / readonly / form を後から切り替えても、隠し項目とボタンを合わせる
        this.sync();
        if (window.MutationObserver) {
            this.observer = new MutationObserver(function () { self.sync(); });
            this.observer.observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly', 'form'] });
        }
        this.update(true);
    }
    Field.prototype.on = function (target, type, fn) { target.addEventListener(type, fn); this.listeners.push([target, type, fn]); };
    Field.prototype.sync = function () {
        var input = this.input, form = input.getAttribute('form');
        this.hidden.disabled = input.disabled;
        if (form) this.hidden.setAttribute('form', form); else this.hidden.removeAttribute('form');
        if (this.button) this.button.disabled = input.disabled || input.readOnly;
    };
    Field.prototype.parse = function (v) {
        var o = this.options;
        return parse(v, { overflow: o.overflow, noYear: o.noYear, min: o.min, max: o.max });
    };
    // commit = true のとき（欄を離れたとき）だけ表示を整える。入力中は書き換えない
    Field.prototype.update = function (commit) {
        var r = this.parse(this.input.value), o = this.options, self = this, before = this.iso;
        this.iso = r.ok ? r.iso : '';
        this.hidden.value = r.ok ? format(r.iso, o.submit) : '';
        this.input.setCustomValidity(r.ok || r.code === 'empty' ? '' : r.message);
        if (commit && r.ok) this.input.value = format(r.iso, o.format);
        if (commit || r.ok || r.code === 'empty') {
            if (r.ok || r.code === 'empty') this.input.removeAttribute('aria-invalid'); else this.input.setAttribute('aria-invalid', 'true');
        }
        if (this.hint) {
            var h = this.hint, show = r.ok || (commit && r.code !== 'empty'), text = '';
            if (r.ok) {
                text = (o.format === 'wareki' || o.format === 'short' ? format(r.iso, 'kanji') : format(r.iso, 'wareki')) + '（' + weekday(r.iso) + '）';
                if (o.age && r.iso <= todayIso()) text += ' 満' + age(r.iso, null, o.age === 'legal') + '歳';
            } else text = r.message;
            h.textContent = show ? text : '';
            h.setAttribute('data-state', show ? (r.ok ? 'ok' : 'error') : '');
            if (show && r.suggestion) {
                var b = document.createElement('button'); b.type = 'button'; b.textContent = '直す';
                b.setAttribute('aria-label', format(r.suggestion, 'wareki') + 'に直す');
                b.addEventListener('click', function () { self.setValue(r.suggestion); self.emit(); self.input.focus(); });
                h.appendChild(b);
            }
        }
        if (before !== this.iso) this.input.dispatchEvent(new CustomEvent('warekiinput:change', { bubbles: true, detail: { iso: this.iso, value: this.hidden.value, result: r } }));
    };
    Field.prototype.getValue = function () { return this.iso; };
    Field.prototype.setValue = function (v) { this.input.value = v || ''; this.update(true); };
    Field.prototype.setOptions = function (opts) { extend(this.options, opts || {}); this.update(true); };
    Field.prototype.emit = function () {
        this.input.dispatchEvent(new Event('input', { bubbles: true }));
        this.input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    // 取り付ける前の状態に戻す。欄の値は ISO 形式（2026-12-23）になる
    Field.prototype.destroy = function () {
        var input = this.input, wrap = this.wrap;
        this.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); });
        this.listeners = [];
        if (this.observer) this.observer.disconnect();
        if (wrap.parentNode) { wrap.parentNode.insertBefore(input, wrap); wrap.parentNode.removeChild(wrap); }
        if (this.originalName != null) input.setAttribute('name', this.originalName);
        input.removeAttribute('data-original-name');
        if (this.originalType != null && input.getAttribute('type') !== this.originalType) input.setAttribute('type', this.originalType);
        if (this.hint) { if (this.describedBy) input.setAttribute('aria-describedby', this.describedBy); else input.removeAttribute('aria-describedby'); }
        if (this.addedAutocomplete) input.removeAttribute('autocomplete');
        input.removeAttribute('aria-invalid');
        input.setCustomValidity('');
        input.value = this.iso;
        delete input.__warekiinput;
    };

    function mount(input, opts) { return input.__warekiinput || (input.__warekiinput = new Field(input, opts)); }
    function init(rootNode) { return Array.prototype.map.call((rootNode || document).querySelectorAll('input[data-warekiinput]'), function (n) { return mount(n); }); }

    if (document && config().autoInit !== false) {
        var start = function () {
            init();
            // HTMX などで後から追加された欄にも効かせる
            if (!window.MutationObserver) return;
            new MutationObserver(function (list) {
                list.forEach(function (m) {
                    Array.prototype.forEach.call(m.addedNodes, function (n) {
                        if (n.nodeType !== 1) return;
                        if (n.matches('input[data-warekiinput]') && n.isConnected) mount(n);
                        init(n);
                    });
                });
            }).observe(document.body, { childList: true, subtree: true });
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    }

    return {
        version: VERSION, parse: parse, format: format, parts: parts, weekday: weekday, age: age, resolveDate: resolveDate,
        init: init, mount: mount, eras: ERAS, css: CSS
    };
});
