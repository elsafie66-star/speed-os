/* Speed OS v4 — النواة المشتركة: الاتصال + التواريخ + أدوات الواجهة */
(function () {
  'use strict';

  var API = 'https://tqbyprjcrzztotyjhylc.supabase.co/rest/v1/rpc';
  var KEY = 'sb_publishable_zZNalbcA5qgYkdad3p48uw_6NjIbmTl';
  var STORE = 'speed.v4.';

  /* ---------- السيرفر ---------- */
  function api(fn, p) {
    return fetch(API + '/' + String(fn).toLowerCase(), {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: p || {} }),
      cache: 'no-store'
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  var bootCache = null;
  function boot() {
    if (bootCache) return Promise.resolve(bootCache);
    return api('boot', {}).then(function (b) {
      if (b && b.ok) bootCache = b;
      return b;
    });
  }
  function bootNow() { bootCache = null; return boot(); }

  function setting(key) {
    return fetch(API.replace('/rpc', '') + '/config?key=eq.' + encodeURIComponent(key) + '&select=key,value', {
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, cache: 'no-store'
    }).then(function (r) { return r.json(); }).then(function (rows) {
      var v = rows && rows[0] && rows[0].value;
      if (!v) return null;
      try { return JSON.parse(v); } catch (e) { return v; }
    }).catch(function () { return null; });
  }

  /* ---------- التواريخ والأرقام ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isoLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function addDays(iso, n) {
    var p = String(iso).slice(0, 10).split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function arN(s) { return String(s == null ? '' : s).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }
  var DAYS = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function arTime(v) {
    if (v === null || v === undefined || v === '') return '';
    var s = String(v);
    var m = s.match(/(\d{1,2}):(\d{2})/);
    if (!m) return s;
    var h = +m[1], mi = m[2], suf = (h < 12 ? 'ص' : 'م'), hh = h % 12;
    if (hh === 0) hh = 12;
    return arN(hh + ':' + mi) + ' ' + suf;
  }
  function arDate(iso) {
    if (!iso) return '';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length < 3) return String(iso);
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return DAYS[d.getDay()] + ' ' + arN(+p[2]) + ' ' + MONTHS[+p[1] - 1];
  }
  function shortDate(iso) {
    if (!iso) return '';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length < 3) return String(iso);
    return arN(+p[2]) + ' ' + MONTHS[+p[1] - 1];
  }
  function minutesBetween(a, b) {
    var t1 = Date.parse(a), t2 = Date.parse(b);
    if (isNaN(t1) || isNaN(t2)) return 0;
    return Math.max(0, Math.round((t2 - t1) / 60000));
  }
  function durText(mins) {
    var m = Math.max(0, Math.round(mins || 0));
    if (m < 60) return arN(m) + ' دقيقة';
    var h = Math.floor(m / 60), r = m % 60;
    return arN(h) + ' ساعة' + (r ? ' و' + arN(r) + ' دقيقة' : '');
  }
  function ago(ts) {
    var t = Date.parse(ts);
    if (isNaN(t)) return '';
    var s = Math.round((Date.now() - t) / 1000);
    if (s < 60) return 'دلوقتي';
    if (s < 3600) return 'من ' + arN(Math.round(s / 60)) + ' دقيقة';
    if (s < 86400) return 'من ' + arN(Math.round(s / 3600)) + ' ساعة';
    return 'من ' + arN(Math.round(s / 86400)) + ' يوم';
  }

  /* ---------- التخزين ---------- */
  function get(k, d) { try { var v = localStorage.getItem(STORE + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(STORE + k, JSON.stringify(v)); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(STORE + k); } catch (e) {} }

  /* ---------- الواجهة ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') { for (var s in v) n.style[s] = v[s]; }
      else n.setAttribute(k, v === true ? '' : v);
    }
    if (kids) [].concat(kids).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var tEl = null;
  function toast(msg) {
    if (!tEl) { tEl = el('div', { class: 'toast' }); document.body.appendChild(tEl); }
    tEl.textContent = msg;
    tEl.classList.add('on');
    clearTimeout(tEl._t);
    tEl._t = setTimeout(function () { tEl.classList.remove('on'); }, 2800);
  }
  function errMsg(r) {
    if (!r) return 'حصلت مشكلة، جرب تاني';
    if (r.error) return r.error;
    return 'حصلت مشكلة، جرب تاني';
  }

  /* ---------- المسافة ---------- */
  function distM(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return null;
    var R = 6371000, toR = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(2 * R * Math.asin(Math.sqrt(s)));
  }
  function distText(m) {
    if (m == null) return '';
    return m < 1000 ? arN(Math.round(m)) + ' متر' : arN((m / 1000).toFixed(1)) + ' كم';
  }

  /* ---------- الصور ---------- */
  function shrink(file, max, quality) {
    return new Promise(function (resolve, reject) {
      if (!file) return resolve('');
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error('read')); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('img')); };
        img.onload = function () {
          var w = img.width, h = img.height, sc = Math.min(1, (max || 900) / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.round(w * sc); c.height = Math.round(h * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality || 0.72));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  window.SPEED = {
    api: api, boot: boot, bootNow: bootNow, setting: setting,
    today: todayISO, now: function () { return new Date(); }, isoLocal: isoLocal, addDays: addDays,
    arN: arN, arTime: arTime, arDate: arDate, shortDate: shortDate, durText: durText, ago: ago, minutesBetween: minutesBetween,
    get: get, set: set, del: del, el: el, esc: esc, toast: toast, errMsg: errMsg,
    distM: distM, distText: distText, shrink: shrink
  };
})();
