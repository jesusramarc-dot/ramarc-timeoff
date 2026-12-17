/* Ramarc Time Off - phone app. Plain JavaScript, no build step. */
(function () {
  'use strict';
  var C = window.RAMARC_CONFIG || {};
  var app = document.getElementById('app');
  var S = { token: store('rt_token'), me: null, cache: {}, form: null, calMonth: null, calDay: null, apprTab: 'need', timer: null };

  /* ---------- small helpers ---------- */
  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel) { return app.querySelector(sel); }
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function ymdParts(s) { var p = String(s).split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function utc(s) { var p = ymdParts(s); return Date.UTC(p.y, p.m - 1, p.d); }
  function ymd(ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function addDays(s, n) { return ymd(utc(s) + n * 86400000); }
  function dow(s) { return new Date(utc(s)).getUTCDay(); }
  function fmtDay(s) { if (!s) return ''; var p = ymdParts(s); return DAYS[dow(s)] + ' ' + MONTHS[p.m - 1] + ' ' + p.d; }
  function fmtShort(s) { var p = ymdParts(s); return MONTHS[p.m - 1] + ' ' + p.d; }
  function range(a, b) { return !b || a === b ? fmtDay(a) : fmtShort(a) + ' – ' + fmtShort(b); }
  function num(n) { n = Math.round((+n || 0) * 100) / 100; return String(n); }
  function plural(n, w) { return num(n) + ' ' + w + (Math.abs(n) === 1 ? '' : 's'); }
  function initials(name) { return String(name || '?').split(/\s+/).map(function (x) { return x[0]; }).join('').slice(0, 2).toUpperCase(); }
  function hm(mins) { return Math.floor(mins / 60) + 'h ' + ('0' + (mins % 60)).slice(-2) + 'm'; }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function standalone() { return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches; }
  function workdays(a, b, closed) {
    var out = []; if (!a || !b || utc(b) < utc(a)) return out;
    for (var d = a; utc(d) <= utc(b); d = addDays(d, 1)) { var w = dow(d); if (w !== 0 && w !== 6 && !(closed && closed[d])) out.push(d); }
    return out;
  }
  var ic = {
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    fwd: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
    bell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
    clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    warn: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;margin-top:1px"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    infoI: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="flex-shrink:0;margin-top:1px"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/></svg>',
    home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    cal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    team: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5.8"/></svg>',
    inbox: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/></svg>',
    more: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>'
  };

  function toast(msg, kind) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.className = 'show ' + (kind || '');
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.className = ''; }, 3200);
  }

  /* ---------- server ---------- */
  function api(action, data) {
    var body = Object.assign({ action: action, token: S.token }, data || {});
    if (!C.API_URL || /PASTE/.test(C.API_URL)) return Promise.resolve({ ok: false, error: 'The app is not connected yet (API_URL in config.js).' });
    return fetch(C.API_URL, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.relogin) { logoutLocal(); return res; }
        if (res && res.mustChange && location.hash !== '#/password') { go('password'); }
        return res;
      })
      .catch(function () { return { ok: false, error: 'No connection. Check your signal and try again.' }; });
  }
  function loadMe() {
    return api('me').then(function (r) { if (r.ok) { S.me = r; } return r; });
  }
  function logoutLocal() { S.token = null; S.me = null; store('rt_token', null); go('login'); }

  /* ---------- router ---------- */
  function go(page) { if (location.hash !== '#/' + page) location.hash = '#/' + page; else route(); }
  function route() {
    clearInterval(S.timer);
    var page = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
    if (!S.token && page !== 'login') return go('login');
    var fn = PAGES[page] || PAGES.home;
    fn();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  function shell(inner, active) {
    var me = S.me && S.me.user;
    var nav = '';
    if (me) {
      var items = [['home', 'Home', ic.home], ['calendar', 'Calendar', ic.cal], ['team', 'Team', ic.team]];
      if (me.approver) items.push(['approvals', 'Approvals', ic.inbox]);
      items.push(['more', 'More', ic.more]);
      nav = '<nav class="nav" aria-label="Main"><div class="in">' + items.map(function (it) {
        var badge = it[0] === 'approvals' && S.me.pendingCount ? '<span class="dot">' + S.me.pendingCount + '</span>' : '';
        return '<a href="#/' + it[0] + '" class="' + (active === it[0] ? 'on' : '') + '">' + it[2] + it[1] + badge + '</a>';
      }).join('') + '</div></nav>';
    }
    app.innerHTML = inner + nav;
  }
  function topbar(title, sub, back) {
    return '<header class="top"><a class="iconbtn" href="#/' + (back || 'home') + '" aria-label="Back">' + ic.back + '</a>' +
      '<h1>' + esc(title) + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</h1></header>';
  }
  function loading(title, back) { shell((title ? topbar(title, '', back) : '') + '<div class="loading"><div class="spin"></div>Loading…</div>'); }
  function needMe(fn) { if (S.me) return fn(); loading(); loadMe().then(function (r) { if (r.ok) fn(); else if (!r.relogin) errorPage(r.error); }); }
  function errorPage(msg) { shell('<div class="wrap" style="padding-top:60px"><div class="errbox">' + esc(msg) + '</div><button class="btn" data-act="retry">Try again</button></div>'); }

  /* ---------- click handling ---------- */
  var ACT = {};
  app.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = ACT[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  ACT.retry = function () { S.me = null; route(); };

  function busy(btn, on, text) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = text || 'Sending…'; }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }

  var PAGES = {};

  /* ======================= login ======================= */
  function logoHtml() { return '<div class="logo"><img src="icons/logo.png" alt="Ramarc Foods" onerror="this.parentNode.textContent=\'RF\'"></div>'; }
  function installHint() {
    if (standalone()) return '';
    if (isIOS()) return '<div class="info">' + ic.infoI + '<span><b>Install the app:</b> in Safari tap the Share button, then <b>Add to Home Screen</b>. Open it from the new icon to get notifications.</span></div>';
    return '<div class="info">' + ic.infoI + '<span><b>Install the app:</b> in Chrome tap the ⋮ menu, then <b>Install app</b> or <b>Add to Home screen</b>.</span></div>';
  }
  PAGES.login = function () {
    if (S.token) return go('home');
    shell('<main class="login"><div class="center">' + logoHtml() + '<h1 style="margin:8px 0 0;font-size:26px">' + esc(C.APP_NAME || 'Ramarc Time Off') + '</h1>' +
      '<p class="muted" style="margin:0">' + esc(C.COMPANY || 'Ramarc Foods') + '</p></div>' +
      '<form id="lf" class="card" style="display:flex;flex-direction:column;gap:14px">' +
      '<div class="field"><label class="label" for="u" style="margin:0">Username</label><input class="input" id="u" autocomplete="username" autocapitalize="none" autocorrect="off" required></div>' +
      '<div class="field"><label class="label" for="p" style="margin:0">Password</label><input class="input" id="p" type="password" autocomplete="current-password" required></div>' +
      '<div id="lerr" class="errbox" style="display:none"></div><button class="btn" type="submit">Log in</button></form>' +
      installHint() + '<p class="muted small" style="text-align:center">Forgot your password? Ask Jesus, Jason or Melissa to reset it.</p></main>');
    $('#lf').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = e.target.querySelector('button'); busy(btn, true, 'Logging in…');
      api('login', { username: $('#u').value.trim(), password: $('#p').value }).then(function (r) {
        busy(btn, false);
        if (!r.ok) { var el = $('#lerr'); el.textContent = r.error; el.style.display = 'block'; return; }
        S.token = r.token; store('rt_token', r.token); S.me = null;
        go(r.mustChange ? 'password' : 'home');
      });
    });
  };

  PAGES.password = function () {
    shell('<main class="login"><div class="center">' + logoHtml() + '<h1 style="margin:8px 0 0;font-size:22px">Set your password</h1>' +
      '<p class="muted" style="margin:0">Pick a password only you know. At least 6 characters.</p></div>' +
      '<form id="pf" class="card" style="display:flex;flex-direction:column;gap:14px">' +
      '<div class="field" id="oldf" style="display:none"><label class="label" for="op" style="margin:0">Current password</label><input class="input" id="op" type="password" autocomplete="current-password"></div>' +
      '<div class="field"><label class="label" for="np" style="margin:0">New password</label><input class="input" id="np" type="password" autocomplete="new-password" minlength="6" required></div>' +
      '<div class="field"><label class="label" for="np2" style="margin:0">Type it again</label><input class="input" id="np2" type="password" autocomplete="new-password" required></div>' +
      '<div id="perr" class="errbox" style="display:none"></div><button class="btn" type="submit">Save password</button></form>' +
      '<button class="linkbtn" data-act="logout" style="align-self:center">Log out</button></main>');
    $('#pf').addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('#perr'), a = $('#np').value, b = $('#np2').value;
      if (a.length < 6) { err.textContent = 'Use at least 6 characters.'; err.style.display = 'block'; return; }
      if (a !== b) { err.textContent = "The two passwords don't match."; err.style.display = 'block'; return; }
      var btn = e.target.querySelector('button'); busy(btn, true, 'Saving…');
      api('changePassword', { oldPassword: $('#op').value, newPassword: a }).then(function (r) {
        busy(btn, false);
        if (!r.ok) { err.textContent = r.error; err.style.display = 'block'; return; }
        toast('Password saved', 'ok'); S.me = null; go('home');
      });
    });
  };
  ACT.logout = function () { api('logout').then(logoutLocal); };

  /* ======================= home ======================= */
  PAGES.home = function () {
    needMe(function () {
      var m = S.me, u = m.user, b = m.balances;
      var stat = function (n, label) { return '<div class="stat' + (n < 0 ? ' neg' : '') + '"><b>' + num(n) + '</b><span>' + label + '</span></div>'; };
      var html = '<section class="hero"><div class="row"><span class="co">' + esc(C.COMPANY || 'Ramarc Foods') + '</span>' +
        '<a class="iconbtn" href="#/notifications" aria-label="Notifications">' + ic.bell + (pushOn() ? '' : '<span class="dot">!</span>') + '</a></div>' +
        '<h1>Hi, ' + esc(u.name.split(' ')[0]) + '</h1><p>' + esc(u.location || '') + '</p></section>' +
        '<div class="card bal"><div class="grid3">' + stat(b.vacation.left, 'Vacation left') + stat(b.pto.left, 'PTO left') + stat(b.sick.left, 'Sick left') + '</div>' +
        ((b.vacation.pending || b.pto.pending) ? '<span class="small muted">Pending: ' + [b.vacation.pending ? plural(b.vacation.pending, 'vacation day') : '', b.pto.pending ? plural(b.pto.pending, 'PTO day') : ''].filter(Boolean).join(' · ') + '</span>' : '') +
        '<a href="#/team" class="s13" style="border-top:1px solid var(--line2);padding-top:10px;font-weight:500">See everyone\'s balances</a></div>' +
        '<div class="wrap">' +
        '<div class="grid2"><a class="btn" href="#/request">' + ic.plus + 'Request off</a><a class="btn danger-outline" href="#/calloff">' + ic.phone + 'Call off today</a></div>';
      if (m.weekend || m.openShift) {
        html += '<a class="card" href="#/weekend" style="display:flex;justify-content:space-between;align-items:center;text-decoration:none;color:inherit">' +
          '<span><b>' + (m.openShift ? 'On the clock' : 'Weekend clock in') + '</b><br><span class="s13 muted">' + (m.openShift ? 'Tap to clock out' : 'Working today? Clock in to earn PTO') + '</span></span>' + ic.fwd + '</a>';
      }
      if (!pushOn()) {
        html += '<a class="card" href="#/notifications" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit;border-color:#F2D9A0;background:#FFF8EA">' +
          '<span style="color:var(--amber)">' + ic.bell + '</span><span style="flex:1"><b>Turn on notifications</b><br><span class="s13 muted">So you see call-offs and approvals right away</span></span>' + ic.fwd + '</a>';
      }
      if (u.approver && m.pendingCount) {
        html += '<a class="card" href="#/approvals" style="display:flex;justify-content:space-between;align-items:center;text-decoration:none;color:inherit;border-color:var(--navy)">' +
          '<span><b>' + plural(m.pendingCount, 'item') + ' need your OK</b><br><span class="s13 muted">Requests, call-offs and weekend shifts</span></span>' + ic.fwd + '</a>';
      }
      html += '<div class="h2"><h2>My requests</h2><a href="#/calendar">Team calendar</a></div>';
      if (!m.requests.length) html += '<div class="card muted s13">Nothing yet. Tap <b>Request off</b> to ask for time off.</div>';
      m.requests.forEach(function (r) { html += reqCard(r, true); });
      html += '</div>';
      shell(html, 'home');
    });
  };

  var STATUS_TEXT = { pending: 'Pending', approved: 'Approved', denied: 'Denied', cancelled: 'Cancelled', logged: 'Called off' };
  function statusPill(r) {
    var txt = STATUS_TEXT[r.status] || r.status;
    if (r.status === 'pending' && r.required && r.required.length > 1) {
      var n = r.required.filter(function (x) { return r.approvals && r.approvals[x] === 'approved'; }).length;
      txt = n + ' of ' + r.required.length + ' approved';
    }
    return '<span class="pill ' + esc(r.status) + '">' + esc(txt) + '</span>';
  }
  function splitText(sp) {
    if (!sp) return '';
    var parts = [];
    if (sp.vacation) parts.push(num(sp.vacation) + ' vacation');
    if (sp.pto) parts.push(num(sp.pto) + ' PTO');
    if (sp.sick) parts.push(num(sp.sick) + ' sick');
    if (sp.company) parts.push(num(sp.company) + ' company-paid');
    if (sp.unpaid) parts.push(num(sp.unpaid) + ' unpaid');
    if (sp.decide) parts.push(num(sp.decide) + ' for Mark Jr. to decide');
    return parts.join(' · ');
  }
  function approverName(un) { return un === 'jesus' ? 'Jesus P.' : un === 'markjr' ? 'Mark Jr.' : un; }
  function reqCard(r, mine) {
    var when = r.type === 'leave_early' ? fmtDay(r.start) + ' · leave ' + num(r.hours) + ' hrs early' : range(r.start, r.end);
    var h = '<div class="card req"><div class="top-row"><span class="t">' + esc(when) + '</span>' + statusPill(r) + '</div>' +
      '<span class="s13 muted">' + esc(r.typeLabel || '') + (r.reasonLabel ? ' · ' + esc(r.reasonLabel) : '') + (r.type !== 'leave_early' ? ' · ' + plural(r.days, 'day') : '') + '</span>';
    var st = splitText(r.split);
    if (st) h += '<span class="s13">' + esc(st) + '</span>';
    if (r.split && r.split.over) h += '<span class="s13" style="color:var(--red)">' + ic.warn + ' Over balance by ' + plural(r.split.over, 'day') + ' (unpaid)</span>';
    if (r.required && r.required.length && r.status === 'pending') {
      h += '<div class="marks">' + r.required.map(function (x) {
        var a = r.approvals && r.approvals[x];
        return '<span class="mark ' + (a === 'approved' ? 'ok' : a === 'denied' ? 'no' : 'wait') + '">' + (a === 'approved' ? ic.check : a === 'denied' ? ic.x : ic.clock) + approverName(x) + '</span>';
      }).join('') + '</div>';
    }
    if (mine && (r.status === 'pending' || (r.status === 'approved' && r.start >= S.me.today))) {
      h += '<div class="grid2"><button class="btn outline sm" data-act="change" data-id="' + esc(r.id) + '">Change dates</button><button class="btn ghost-red sm" data-act="cancel" data-id="' + esc(r.id) + '">Cancel request</button></div>';
    }
    return h + '</div>';
  }
  ACT.cancel = function (el) {
    confirmSheet('Cancel this request?', 'Jesus and Mark Jr. will be told it was cancelled. To change dates, cancel and send a new request.', 'Cancel request', function (btn) {
      busy(btn, true, 'Cancelling…');
      api('cancelRequest', { id: el.dataset.id }).then(function (r) {
        closeSheet();
        if (!r.ok) return toast(r.error, 'err');
        toast('Request cancelled', 'ok'); S.me = null; route();
      });
    }, true);
  };

  ACT.change = function (el) {
    var r = S.me.requests.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!r) return;
    confirmSheet('Change dates?', 'This cancels the current request and opens a new one with the same details, so you can pick new dates and send it again.', 'Cancel and change', function (btn) {
      busy(btn, true, 'Cancelling…');
      api('cancelRequest', { id: r.id }).then(function (res) {
        closeSheet();
        if (!res.ok) return toast(res.error, 'err');
        S.form = { type: r.type, start: '', end: '', leave: '11:00', shiftEnd: '14:00', note: r.note || '', coverage: r.coverage || {} };
        S.me = null; toast('Pick the new dates', 'ok'); go('request');
      });
    });
  };
  function confirmSheet(title, body, okText, onOk, danger) {
    var bg = document.createElement('div'); bg.className = 'sheet-bg';
    bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3><p class="muted" style="margin:0">' + body + '</p>' +
      '<button class="btn ' + (danger ? 'danger' : '') + '" id="sok">' + esc(okText) + '</button><button class="btn outline" id="sno">Go back</button></div>';
    document.body.appendChild(bg);
    bg.querySelector('#sno').onclick = closeSheet;
    bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); });
    bg.querySelector('#sok').onclick = function () { onOk(bg.querySelector('#sok')); };
  }
  function closeSheet() { var s = document.querySelector('.sheet-bg'); if (s) s.remove(); }

  /* ======================= request time off ======================= */
  var TYPE_INFO = {
    vacation: 'Needs 36 hours\' notice. Must be used by Dec 31, no rollover.',
    pto: 'Any reason. Comes out of your PTO bank.',
    leave_early: 'Leave part of a day. The hours come out of your PTO bank.',
    family: 'Uses your vacation, then PTO. Mark Jr. decides how any remaining days are paid.'
  };
  PAGES.request = function () {
    needMe(function () {
      if (!S.form) S.form = { type: 'vacation', start: '', end: '', leave: '11:00', shiftEnd: '14:00', note: '', coverage: {} };
      var f = S.form;
      if (f.type === 'family' && !S.cache.team) { loading('Request time off'); return api('team').then(function (r) { S.cache.team = r.ok ? r.team : []; PAGES.request(); }); }
      var chip = function (k, l) { return '<button class="chip ' + (f.type === k ? 'on' : '') + '" data-act="rtype" data-k="' + k + '">' + l + '</button>'; };
      var html = topbar('Request time off', '', 'home') + '<form id="rf" class="wrap">' +
        '<div><span class="label">Type</span><div class="chips">' + chip('vacation', 'Vacation') + chip('pto', 'PTO') + chip('leave_early', 'Leave early') + chip('family', 'Family leave') + '</div></div>' +
        '<div class="info">' + ic.infoI + '<span>' + TYPE_INFO[f.type] + '</span></div>';
      var minDate = S.me.today;
      if (f.type === 'leave_early') {
        html += '<div class="field"><label class="label" for="ds" style="margin:0">Day</label><input class="input" type="date" id="ds" min="' + minDate + '" value="' + esc(f.start) + '" required></div>' +
          '<div class="row2"><div class="field"><label class="label" for="lt" style="margin:0">Leaving at</label><input class="input" type="time" id="lt" value="' + esc(f.leave) + '"></div>' +
          '<div class="field"><label class="label" for="se" style="margin:0">Shift ends</label><input class="input" type="time" id="se" value="' + esc(f.shiftEnd) + '"></div></div>';
      } else {
        html += '<div class="row2"><div class="field"><label class="label" for="ds" style="margin:0">First day off</label><input class="input" type="date" id="ds" min="' + minDate + '" value="' + esc(f.start) + '" required></div>' +
          '<div class="field"><label class="label" for="de" style="margin:0">Last day off</label><input class="input" type="date" id="de" min="' + esc(f.start || minDate) + '" value="' + esc(f.end) + '" required></div></div>';
      }
      html += '<div id="sum"></div>';
      if (f.type === 'family') {
        var opts = function (key) {
          return '<select class="input" id="cv_' + key + '"><option value="">Choose person</option>' + (S.cache.team || []).filter(function (t) { return t.username !== S.me.user.username; }).map(function (t) {
            return '<option value="' + esc(t.name) + '"' + (f.coverage[key] === t.name ? ' selected' : '') + '>' + esc(t.name) + '</option>';
          }).join('') + '</select>';
        };
        html += '<div><span class="label">Who\'s covering while you\'re out</span><div class="card" style="display:flex;flex-direction:column;gap:10px">' +
          '<label class="s13">Running production' + opts('production') + '</label><label class="s13">Payroll' + opts('payroll') + '</label><label class="s13">USDA / BRC paperwork' + opts('usda') + '</label></div></div>';
      }
      html += '<div class="field"><label class="label" for="nt" style="margin:0">Note for Jesus and Mark Jr. (optional)</label><textarea class="input" id="nt" rows="2" maxlength="500">' + esc(f.note) + '</textarea></div>' +
        '<div id="rerr" class="errbox" style="display:none"></div>' +
        '<button class="btn" type="submit">' + (S.me.user.username === 'jesus' || S.me.user.username === 'markjr' ? 'Send to Mark Jr.' : 'Send to Jesus and Mark Jr.') + '</button></form>';
      shell(html, 'home');
      var update = function () {
        f.start = $('#ds').value; if ($('#de')) { f.end = $('#de').value; $('#de').min = f.start || minDate; if (f.start && (!f.end || f.end < f.start)) { f.end = f.start; $('#de').value = f.start; } }
        if ($('#lt')) { f.leave = $('#lt').value; f.shiftEnd = $('#se').value; }
        f.note = $('#nt').value;
        ['production', 'payroll', 'usda'].forEach(function (k) { var el = $('#cv_' + k); if (el) f.coverage[k] = el.value; });
        $('#sum').innerHTML = summary(f);
      };
      app.querySelectorAll('#rf input,#rf textarea,#rf select').forEach(function (el) { el.addEventListener('input', update); el.addEventListener('change', update); });
      update();
      $('#rf').addEventListener('submit', submitRequest);
    });
  };
  ACT.rtype = function (el) { S.form.type = el.dataset.k; PAGES.request(); };
  function leaveHours(f) {
    var a = (f.leave || '').split(':'), b = (f.shiftEnd || '').split(':');
    var h = ((+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1])) / 60;
    return Math.max(0, Math.round(h * 4) / 4);
  }
  function summary(f) {
    var b = S.me.balances, closed = S.me.closed || {};
    var avail = { vacation: b.vacation.left - b.vacation.pending, pto: b.pto.left - b.pto.pending };
    if (!f.start) return '';
    var days, label;
    if (f.type === 'leave_early') {
      var h = leaveHours(f); if (!h) return '<div class="warnbox">Pick when you\'re leaving.</div>';
      days = Math.round(h / 8 * 100) / 100; label = h + ' hours · ' + num(days) + ' PTO day';
    } else {
      var wd = workdays(f.start, f.end || f.start, closed);
      if (!wd.length) return '<div class="warnbox">No work days in those dates. Weekends and plant closed days never count.</div>';
      days = wd.length; label = plural(days, 'work day');
    }
    var lines = [], over = 0;
    var take = function (bank, n) { var u = Math.max(0, Math.min(Math.max(0, avail[bank]), n)); if (u) lines.push([bank === 'pto' ? 'PTO' : 'Vacation', u]); return n - u; };
    if (f.type === 'vacation') over = take('vacation', days);
    else if (f.type === 'pto' || f.type === 'leave_early') over = take('pto', days);
    else { var rest = take('vacation', days); rest = take('pto', rest); if (rest > 0) lines.push(['Mark Jr. decides (unpaid or company-paid)', rest]); }
    var closedIn = Object.keys(closed).filter(function (d) { return d >= f.start && d <= (f.end || f.start); });
    var h = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><span><b>' + esc(range(f.start, f.type === 'leave_early' ? f.start : f.end)) + '</b><br><span class="s13 muted">' + esc(label) + '</span></span>' +
      '<span style="font-size:24px;font-weight:600;color:var(--navy)">' + num(days) + '</span></div>';
    h += '<div style="margin-top:8px">' + lines.map(function (l) { return '<div class="split-row"><span>' + esc(l[0]) + '</span><b>' + num(l[1]) + '</b></div>'; }).join('') + '</div>';
    if (closedIn.length) h += '<span class="small muted">Plant closed (' + closedIn.map(fmtShort).join(', ') + ') never counts.</span>';
    h += '</div>';
    if (over > 0) h += '<div class="warnbox">' + ic.warn + ' Over your balance by ' + plural(over, 'day') + '. You can still send it; Jesus and Mark Jr. will see it flagged and the extra days are unpaid.</div>';
    if (f.type === 'vacation') {
      var start = new Date(f.start + 'T05:00:00'); // phone's local time (Chicago)
      if ((start.getTime() - Date.now()) / 3600000 < 36) h += '<div class="errbox">' + ic.warn + " Less than 36 hours' notice. The app will block this vacation request; call Mark Jr. if it's urgent.</div>";
    }
    return h;
  }
  function submitRequest(e) {
    e.preventDefault();
    var f = S.form, err = $('#rerr'); err.style.display = 'none';
    if (!f.start) { err.textContent = 'Pick a date.'; err.style.display = 'block'; return; }
    var data = { type: f.type, start: f.start, end: f.type === 'leave_early' ? f.start : (f.end || f.start), note: f.note };
    if (f.type === 'leave_early') { data.hours = leaveHours(f); if (!data.hours) { err.textContent = 'Pick when you\'re leaving.'; err.style.display = 'block'; return; } }
    if (f.type === 'family') data.coverage = f.coverage;
    var btn = e.target.querySelector('button[type=submit]'); busy(btn, true);
    api('submitRequest', data).then(function (r) {
      busy(btn, false);
      if (r.tooLate) { S.blocked = { start: f.start, phone: r.phone }; return go('toolate'); }
      if (!r.ok) { err.textContent = r.error; err.style.display = 'block'; return; }
      S.form = null; S.me = null; toast('Sent. You\'ll get a notification when it\'s decided.', 'ok'); go('home');
    });
  }
  PAGES.toolate = function () {
    var b = S.blocked || {};
    var phone = b.phone || (S.me && S.me.markjrPhone) || '';
    shell(topbar('Request time off', '', 'request') + '<div class="wrap"><div class="card alert" role="alert">' +
      '<div class="ic" style="color:var(--red)">' + ic.clock.replace(/16/g, '28') + '</div><h2 style="margin:0;font-size:18px;color:var(--red)">Too late to request in the app</h2>' +
      '<p style="margin:0;color:#3A4452">Vacation requests need at least 36 hours\' notice. ' + (b.start ? fmtDay(b.start) + ' is too soon.' : '') + '</p>' +
      '<p style="margin:0;color:#3A4452">If it\'s urgent, call Mark Jr. directly.</p>' +
      (phone ? '<a class="btn" href="tel:' + esc(phone.replace(/[^\d+]/g, '')) + '">' + ic.phone + 'Call Mark Jr.</a>' : '<div class="warnbox">Mark Jr.\'s number isn\'t set up yet.</div>') +
      '<a class="linkbtn" href="#/request">Pick a later date</a></div>' +
      '<p class="small muted">Jesus and Mark Jr. can see that this was tried.</p></div>', 'home');
  };

  /* ======================= call off ======================= */
  var REASONS = [['sick_self', 'Sick (myself)', 'Uses a sick day'], ['sick_family', 'Sick (family member)', 'Uses a sick day'],
                 ['personal', 'Personal', 'Uses PTO'], ['emergency', 'Emergency', 'Uses PTO'], ['other', 'Other', 'Jesus or Mark Jr. picks which bank']];
  PAGES.calloff = function () {
    needMe(function () {
      if (!S.co) S.co = { reason: '', days: 1, note: '' };
      var c = S.co, b = S.me.balances;
      var now = new Date();
      var html = topbar('Call off', DAYS[now.getDay()] + ', ' + MONTHS[now.getMonth()] + ' ' + now.getDate() + ' · ' + now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), 'home') +
        '<div class="wrap"><div><span class="label">Why are you calling off?</span><div style="display:flex;flex-direction:column;gap:8px" role="radiogroup">' +
        REASONS.map(function (r) {
          return '<button class="reason ' + (c.reason === r[0] ? 'on' : '') + '" role="radio" aria-checked="' + (c.reason === r[0]) + '" data-act="coreason" data-k="' + r[0] + '">' +
            '<span><b style="font-weight:600">' + r[1] + '</b><br><span class="small muted">' + r[2] + '</span></span><span class="radio"></span></button>';
        }).join('') + '</div></div>' +
        '<div><span class="label">How many work days?</span><div class="stepper"><button data-act="codays" data-d="-1" aria-label="Fewer">−</button><span>' + c.days + '</span><button data-act="codays" data-d="1" aria-label="More">+</button></div></div>' +
        '<div class="field"><label class="label" for="cn" style="margin:0">Note (optional)</label><textarea class="input" id="cn" rows="2" maxlength="500" placeholder="Anything Jesus or Mark Jr. should know">' + esc(c.note) + '</textarea></div>' +
        '<div class="info">' + ic.lock + '<span>Only Jesus and Mark Jr. see your reason and note. Everyone else just sees that you\'re out.</span></div>' +
        '<div><span class="label">Everyone\'s phones get this right away</span><div class="card notif-preview"><div class="ic">RF</div><div style="flex:1"><div style="display:flex;justify-content:space-between;font-size:13px"><b>Ramarc Time Off</b><span class="muted">now</span></div>' +
        '<div style="font-size:14px">' + esc(S.me.user.name) + ' is out ' + (c.days === 1 ? 'today' : 'for ' + c.days + ' work days') + '.</div></div></div></div>' +
        '<span class="s13 muted" id="coimp">' + impact(c, b) + '</span>' +
        '<button class="btn danger" data-act="cosend"' + (c.reason ? '' : ' disabled') + '>Call off and notify everyone</button></div>';
      shell(html, 'home');
      $('#cn').addEventListener('input', function (e) { c.note = e.target.value; });
    });
  };
  function impact(c, b) {
    if (!c.reason) return 'Pick a reason.';
    var bank = c.reason.indexOf('sick') === 0 ? 'sick' : (c.reason === 'other' ? null : 'pto');
    if (!bank) return 'Jesus or Mark Jr. will pick which bank it comes from.';
    var left = bank === 'sick' ? b.sick.left : b.pto.left - b.pto.pending;
    var used = Math.max(0, Math.min(left, c.days)), over = c.days - used;
    return 'Uses ' + plural(used, bank === 'sick' ? 'sick day' : 'PTO day') + ' · ' + num(Math.max(0, left - used)) + ' left after.' +
      (over > 0 ? ' <b style="color:var(--red)">' + plural(over, 'day') + ' over your balance (unpaid).</b>' : '');
  }
  ACT.coreason = function (el) { S.co.reason = el.dataset.k; PAGES.calloff(); };
  ACT.codays = function (el) { S.co.days = Math.max(1, Math.min(10, S.co.days + +el.dataset.d)); PAGES.calloff(); };
  ACT.cosend = function (el) {
    if (!S.co.reason) return;
    confirmSheet('Call off and notify everyone?', 'Everyone gets a notification that you\'re out. Your reason stays private.', 'Call off', function (btn) {
      busy(btn, true);
      api('callOff', { reason: S.co.reason, days: S.co.days, note: S.co.note }).then(function (r) {
        closeSheet();
        if (!r.ok) return toast(r.error, 'err');
        S.co = null; S.me = null; toast('Logged. Everyone has been notified.', 'ok'); go('home');
      });
    }, true);
  };

  /* ======================= calendar ======================= */
  PAGES.calendar = function () {
    needMe(function () {
      if (!S.calMonth) S.calMonth = S.me.today.slice(0, 7);
      var key = 'cal_' + S.calMonth;
      if (!S.cache[key]) { loading('Team calendar', 'home'); return api('calendar', { month: S.calMonth }).then(function (r) { if (!r.ok) return errorPage(r.error); S.cache[key] = r; PAGES.calendar(); }); }
      var data = S.cache[key], p = S.calMonth.split('-'), y = +p[0], mo = +p[1];
      var first = S.calMonth + '-01', lead = dow(first), daysIn = new Date(Date.UTC(y, mo, 0)).getUTCDate();
      var colorOf = function (e) { return e.type === 'calloff' || e.status === 'logged' ? '#C53030' : e.status === 'pending' ? '#D98A00' : '#1F3A5F'; };
      var cells = '';
      for (var i = 0; i < lead; i++) cells += '<span></span>';
      for (var d = 1; d <= daysIn; d++) {
        var ds = S.calMonth + '-' + ('0' + d).slice(-2), w = dow(ds);
        var on = data.entries.filter(function (e) { return e.start <= ds && e.end >= ds && w !== 0 && w !== 6; });
        var cls = ['d']; if (ds === data.today) cls.push('today'); if (ds === S.calDay) cls.push('sel'); if (data.closed[ds]) cls.push('closed'); if (w === 0 || w === 6) cls.push('wknd');
        cells += '<button class="' + cls.join(' ') + '" data-act="calday" data-d="' + ds + '" aria-label="' + fmtDay(ds) + (on.length ? ', ' + on.length + ' out' : '') + '"><span>' + d + '</span><span class="dots">' +
          on.slice(0, 3).map(function (e) { return '<i style="background:' + colorOf(e) + '"></i>'; }).join('') + '</span></button>';
      }
      var list = data.entries.filter(function (e) { return !S.calDay || (e.start <= S.calDay && e.end >= S.calDay); })
        .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      var html = topbar('Team calendar', S.me.user.approver ? 'You can see reasons' : 'Everyone can view', 'home') + '<div class="wrap">' +
        '<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="cal-head"><button class="iconbtn" data-act="calnav" data-d="-1" aria-label="Previous month">' + ic.back + '</button>' +
        '<b style="font-size:16px">' + MONTHS_LONG[mo - 1] + ' ' + y + '</b><button class="iconbtn" data-act="calnav" data-d="1" aria-label="Next month">' + ic.fwd + '</button></div>' +
        '<div class="cal">' + DAYS.map(function (x) { return '<span class="dow">' + x[0] + '</span>'; }).join('') + '</div><div class="cal">' + cells + '</div>' +
        '<div class="legend"><span><i style="background:#1F3A5F"></i>Approved</span><span><i style="background:#D98A00"></i>Pending</span><span><i style="background:#C53030"></i>Out (called off)</span><span><i style="background:#9AA4B2"></i>Plant closed</span></div></div>' +
        '<div class="h2"><h2>' + (S.calDay ? 'Who\'s off · ' + fmtDay(S.calDay) : 'Who\'s off this month') + '</h2>' + (S.calDay ? '<button class="linkbtn" data-act="calday" data-d="">Whole month</button>' : '') + '</div>';
      if (S.calDay && data.closed[S.calDay]) html += '<div class="card s13">Plant closed: ' + esc(data.closed[S.calDay]) + '</div>';
      if (!list.length) html += '<div class="card muted s13">Nobody is off.</div>';
      else html += '<div class="card flush list">' + list.map(function (e) {
        var label = e.typeLabel === 'Out' ? 'Out' : (e.type === 'calloff' ? 'Out (called off)' + (e.reasonLabel ? ' · ' + e.reasonLabel : '') : e.typeLabel);
        return '<div><span class="who"><span class="avatar">' + esc(initials(e.name)) + '</span><span><b style="font-size:14px">' + esc(e.name) + '</b><br><span class="small muted">' + esc(range(e.start, e.end) + ' · ' + label) + '</span></span></span>' + statusPill(e) + '</div>';
      }).join('') + '</div>';
      shell(html + '</div>', 'calendar');
    });
  };
  ACT.calnav = function (el) {
    var p = S.calMonth.split('-'), y = +p[0], m = +p[1] + +el.dataset.d;
    if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
    S.calMonth = y + '-' + ('0' + m).slice(-2); S.calDay = null; PAGES.calendar();
  };
  ACT.calday = function (el) { S.calDay = el.dataset.d && S.calDay !== el.dataset.d ? el.dataset.d : null; PAGES.calendar(); };

  /* ======================= team balances ======================= */
  PAGES.team = function () {
    needMe(function () {
      if (!S.cache.team) { loading('Team balances', 'home'); return api('team').then(function (r) { if (!r.ok) return errorPage(r.error); S.cache.team = r.team; S.cache.teamYear = r.year; PAGES.team(); }); }
      var cell = function (n) { return '<td class="' + (n < 0 ? 'neg' : '') + '">' + num(n) + '</td>'; };
      shell(topbar('Team balances', 'Days left · ' + (S.cache.teamYear || ''), 'home') + '<div class="wrap"><div class="card flush"><table class="table"><thead><tr><th>Name</th><th>Vacation</th><th>PTO</th><th>Sick</th></tr></thead><tbody>' +
        S.cache.team.map(function (t) {
          return '<tr><td><b>' + esc(t.name) + '</b><br><span class="small muted">' + esc(t.location || '') + (t.until ? ' · last day ' + esc(fmtShort(t.until)) : '') + '</span></td>' + cell(t.vacation) + cell(t.pto) + cell(t.sick) + '</tr>';
        }).join('') + '</tbody></table></div><p class="small muted">Everyone can see balances. Reasons for time off are never shown here. Red means over balance; the extra is unpaid.</p>' +
        '<button class="btn outline" data-act="refreshteam">Refresh</button></div>', 'team');
    });
  };
  ACT.refreshteam = function () { S.cache.team = null; PAGES.team(); };

  /* ======================= weekend clock-in ======================= */
  PAGES.weekend = function () {
    needMe(function () {
      var m = S.me, open = m.openShift;
      var html = topbar('Weekend clock in', m.weekend ? fmtDay(m.today) : 'Saturdays and Sundays only', 'home') + '<div class="wrap">';
      if (open) {
        html += '<div class="clock"><span class="s13" style="opacity:.8">On the clock since ' + new Date(open.clock_in).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '</span>' +
          '<span class="big" id="tick">0:00:00</span><span class="s13" style="opacity:.9;display:flex;gap:6px;align-items:center">' + ic.pin + 'Ramarc plant</span>' +
          '<button class="btn" data-act="clockout">Clock out</button></div>';
        html += prodCard(open.production, true);
      } else if (m.weekend) {
        if (S.prod == null) S.prod = false;
        html += prodCard(S.prod, false) + '<button class="btn green" data-act="clockin" style="height:56px">Clock in</button>';
      } else {
        html += '<div class="card muted">Clock in shows on Saturdays and Sundays. Weekend work adds PTO: a production day earns 1 PTO; otherwise 1 PTO once you reach 4 hours (max 1 per day).</div>';
      }
      html += '<div class="h2"><h2>Weekend shifts</h2></div>';
      var hist = (m.shifts || []).filter(function (s) { return s.status !== 'open'; });
      if (!hist.length) html += '<div class="card muted s13">No weekend shifts yet.</div>';
      else html += '<div class="card flush list">' + hist.map(function (s) {
        var st = { needs_ok: 'Needs OK', confirmed: 'PTO added', rejected: 'Not counted' }[s.status] || s.status;
        return '<div><span><b style="font-size:14px">' + esc(fmtDay(s.date)) + '</b><br><span class="small muted">' + hm(s.minutes) + ' · ' + (s.production ? 'production' : 'no production') + ' · ' + plural(s.earned, 'PTO day') + '</span></span><span class="pill ' + esc(s.status) + '">' + esc(st) + '</span></div>';
      }).join('') + '</div>';
      html += '<p class="small muted">PTO is added once Jesus or Mark Jr. confirms the shift. Forgot to clock out? They can fix the time.</p></div>';
      shell(html, 'home');
      if (open) {
        var t0 = new Date(open.clock_in).getTime();
        var tick = function () { var s = Math.max(0, Math.floor((Date.now() - t0) / 1000)); var el = document.getElementById('tick'); if (el) el.textContent = Math.floor(s / 3600) + ':' + ('0' + Math.floor(s % 3600 / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); };
        tick(); S.timer = setInterval(tick, 1000);
      }
    });
  };
  function prodCard(prod, live) {
    var mins = live ? Math.floor((Date.now() - new Date(S.me.openShift.clock_in).getTime()) / 60000) : 0;
    var earned = prod ? 1 : (mins >= 240 ? 1 : 0);
    var line = prod ? 'Production day: 1 PTO' : (live ? (earned ? '1 PTO earned (4 hours reached)' : '0 PTO so far · ' + hm(Math.max(0, 240 - mins)) + ' to go') : 'No production: 1 PTO once you reach 4 hours');
    return '<div class="card" style="display:flex;flex-direction:column;gap:12px"><b>Is there production today?</b><div class="grid2">' +
      '<button class="chip ' + (prod ? 'on' : '') + '" data-act="prod" data-v="1">Yes</button><button class="chip ' + (!prod ? 'on' : '') + '" data-act="prod" data-v="0">No</button></div>' +
      '<div class="earn"><span class="n">' + (live ? earned : (prod ? 1 : '4h')) + '</span><span><b style="color:var(--green);font-size:14px">' + line + '</b><br><span class="small" style="color:#27543C">Production days earn 1 PTO no matter the hours. Max 1 PTO per day.</span></span></div></div>';
  }
  ACT.prod = function (el) {
    var v = el.dataset.v === '1';
    if (S.me.openShift) { api('setProduction', { production: v }).then(function (r) { if (!r.ok) return toast(r.error, 'err'); S.me.openShift.production = v; PAGES.weekend(); }); }
    else { S.prod = v; PAGES.weekend(); }
  };
  ACT.clockin = function (el) { busy(el, true, 'Clocking in…'); api('clockIn', { production: !!S.prod }).then(function (r) { if (!r.ok) { busy(el, false); return toast(r.error, 'err'); } S.prod = null; S.me = null; toast('Clocked in', 'ok'); PAGES.weekend(); }); };
  ACT.clockout = function (el) {
    confirmSheet('Clock out now?', 'Jesus or Mark Jr. will confirm the shift and add your PTO.', 'Clock out', function (btn) {
      busy(btn, true); api('clockOut').then(function (r) { closeSheet(); if (!r.ok) return toast(r.error, 'err'); S.me = null; toast('Clocked out: ' + hm(r.minutes) + ', ' + plural(r.earned, 'PTO day'), 'ok'); PAGES.weekend(); });
    });
  };

  /* ======================= approvals ======================= */
  PAGES.approvals = function () {
    needMe(function () {
      if (!S.me.user.approver) return go('home');
      if (!S.cache.appr) { loading('Approvals'); return api('approvals').then(function (r) { if (!r.ok) return errorPage(r.error); S.cache.appr = r; PAGES.approvals(); }); }
      var a = S.cache.appr, tab = S.apprTab;
      var needN = a.needMe.length + a.shifts.length;
      var html = '<header class="top" style="flex-direction:column;align-items:stretch;gap:12px"><div style="display:flex;justify-content:space-between;align-items:center"><h1 style="font-size:22px">Approvals</h1>' +
        '<span class="pill info">Signed in: ' + esc(S.me.user.name.split(' ')[0]) + '</span></div><div class="tabs" role="tablist">' +
        [['need', 'Needs you' + (needN ? ' · ' + needN : '')], ['waiting', 'Waiting'], ['history', 'History']].map(function (t) {
          return '<button role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? 'on' : '') + '" data-act="atab" data-t="' + t[0] + '">' + t[1] + '</button>';
        }).join('') + '</div></header><div class="wrap">';
      if (tab === 'need') {
        if (!needN) html += '<div class="card muted">You\'re all caught up.</div>';
        a.needMe.forEach(function (r) { html += apprCard(r, true); });
        a.shifts.forEach(function (s) { html += shiftCard(s); });
      } else if (tab === 'waiting') {
        if (!a.waiting.length) html += '<div class="card muted">Nothing waiting on the other approver.</div>';
        a.waiting.forEach(function (r) { html += apprCard(r, false); });
      } else {
        a.history.forEach(function (r) { html += apprCard(r, false); });
      }
      html += '<div class="info">' + ic.infoI + '<span>Both must approve; one denial denies the request. Mark Jr. approves every request, his own and Jesus\'s included.</span></div>';
      html += '<button class="btn outline" data-act="refreshappr">Refresh</button></div>';
      shell(html, 'approvals');
    });
  };
  ACT.atab = function (el) { S.apprTab = el.dataset.t; PAGES.approvals(); };
  ACT.refreshappr = function () { S.cache.appr = null; S.me = null; PAGES.approvals(); };
  function apprCard(r, act) {
    var when = r.type === 'leave_early' ? fmtDay(r.start) + ' · ' + num(r.hours) + ' hrs early' : range(r.start, r.end) + ' · ' + plural(r.days, 'day');
    var h = '<div class="card req"><div class="who"><span class="avatar">' + esc(initials(r.name)) + '</span><span style="flex:1"><b>' + esc(r.name) + '</b><br><span class="s13 muted">' +
      esc(r.typeLabel + (r.reasonLabel ? ' (' + r.reasonLabel + ')' : '') + ' · ' + when) + '</span></span>' + (act ? '' : statusPill(r)) + '</div>';
    if (r.note) h += '<p style="margin:0;font-size:14px;color:#3A4452;background:var(--bg);border-radius:10px;padding:10px 12px">“' + esc(r.note) + '”</p>';
    var st = splitText(r.split); if (st) h += '<span class="s13">' + esc(st) + '</span>';
    var marks = [];
    (r.required || []).forEach(function (x) {
      var v = r.approvals && r.approvals[x];
      marks.push('<span class="mark ' + (v === 'approved' ? 'ok' : v === 'denied' ? 'no' : 'warn') + '">' + (v === 'approved' ? ic.check : v === 'denied' ? ic.x : ic.clock) + approverName(x) + (v ? ' ' + v : x === S.me.user.username ? ': waiting on you' : ': waiting') + '</span>');
    });
    if (r.split && r.split.over) marks.push('<span class="mark no">' + ic.warn + 'Over balance by ' + plural(r.split.over, 'day') + ' (unpaid)</span>');
    if (r.needsNote) marks.push('<span class="mark warn">' + ic.warn + 'More than 3 days in a row: a note can be asked for</span>');
    (r.overlaps || []).forEach(function (o) { marks.push('<span class="mark no">' + ic.warn + 'Overlaps: ' + esc(o) + '</span>'); });
    if (r.coverage && (r.coverage.production || r.coverage.payroll || r.coverage.usda)) marks.push('<span class="mark wait">Covering: ' + esc([r.coverage.production && 'production ' + r.coverage.production, r.coverage.payroll && 'payroll ' + r.coverage.payroll, r.coverage.usda && 'USDA/BRC ' + r.coverage.usda].filter(Boolean).join(', ')) + '</span>');
    if (marks.length) h += '<div style="display:flex;flex-direction:column;gap:6px;font-size:13px">' + marks.join('') + '</div>';
    if (act) {
      if (r.split && r.split.decide) {
        var opts = r.type === 'calloff' ? [['sick', 'Sick'], ['pto', 'PTO'], ['vacation', 'Vacation'], ['unpaid', 'Unpaid']] : [['unpaid', 'Unpaid'], ['company', 'Company-paid']];
        h += '<label class="s13" style="display:flex;flex-direction:column;gap:6px"><b>' + plural(r.split.decide, 'day') + ' left to decide: how are they paid?</b><select class="input" id="dec_' + esc(r.id) + '">' +
          opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></label>';
      }
      if (r.type === 'calloff') h += '<button class="btn sm" data-act="decide" data-id="' + esc(r.id) + '" data-v="approved">Save</button>';
      else h += '<div class="grid2"><button class="btn ghost-red sm" data-act="decide" data-id="' + esc(r.id) + '" data-v="denied">Deny</button><button class="btn green sm" data-act="decide" data-id="' + esc(r.id) + '" data-v="approved">Approve</button></div>';
    } else if (r.status === 'approved' && r.start >= S.me.today) {
      h += '<button class="btn ghost-red sm" data-act="cancel" data-id="' + esc(r.id) + '">Cancel this time off</button>';
    }
    return h + '</div>';
  }
  ACT.decide = function (el) {
    var id = el.dataset.id, sel = document.getElementById('dec_' + id);
    busy(el, true, '…');
    api('decide', { id: id, decision: el.dataset.v, decideAs: sel ? sel.value : undefined }).then(function (r) {
      if (!r.ok) { busy(el, false); return toast(r.error, 'err'); }
      toast(el.dataset.v === 'denied' ? 'Denied' : (r.status === 'approved' ? 'Approved. They\'ve been notified.' : 'Saved'), 'ok');
      S.cache = {}; S.me = null; PAGES.approvals();
    });
  };
  function shiftCard(s) {
    return '<div class="card req"><div class="who"><span class="avatar">' + esc(initials(s.name)) + '</span><span style="flex:1"><b>' + esc(s.name) + '</b><br><span class="s13 muted">Weekend shift · ' + esc(fmtDay(s.date)) + '</span></span><span class="pill needs_ok">Needs OK</span></div>' +
      '<span class="s13">' + new Date(s.clock_in).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ' – ' + (s.clock_out ? new Date(s.clock_out).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '?') + ' · ' + hm(s.minutes) + ' · ' + (s.production ? 'production' : 'no production') + ' → <b>' + plural(s.earned, 'PTO day') + '</b></span>' +
      '<div class="row2"><label class="s13">Hours worked<input class="input" type="number" step="0.25" min="0" id="sh_m_' + esc(s.id) + '" value="' + Math.round(s.minutes / 15) / 4 + '"></label>' +
      '<label class="s13">Production?<select class="input" id="sh_p_' + esc(s.id) + '"><option value="1"' + (s.production ? ' selected' : '') + '>Yes</option><option value="0"' + (!s.production ? ' selected' : '') + '>No</option></select></label></div>' +
      '<div class="grid2"><button class="btn ghost-red sm" data-act="shift" data-id="' + esc(s.id) + '" data-ok="0">Don\'t count</button><button class="btn green sm" data-act="shift" data-id="' + esc(s.id) + '" data-ok="1">Confirm</button></div></div>';
  }
  ACT.shift = function (el) {
    var id = el.dataset.id; busy(el, true, '…');
    api('confirmShift', { id: id, ok: el.dataset.ok === '1', minutes: Math.round(+document.getElementById('sh_m_' + id).value * 60), production: document.getElementById('sh_p_' + id).value === '1' })
      .then(function (r) { if (!r.ok) { busy(el, false); return toast(r.error, 'err'); } toast('Saved', 'ok'); S.cache = {}; S.me = null; PAGES.approvals(); });
  };

  /* ======================= year end ======================= */
  PAGES.yearend = function () {
    needMe(function () {
      if (!S.me.user.approver && !S.me.user.editor) return go('more');
      var year = S.ye || S.me.today.slice(0, 4);
      if (!S.cache['ye' + year]) { loading('Year end', 'more'); return api('yearEnd', { year: year }).then(function (r) { if (!r.ok) return errorPage(r.error); S.cache['ye' + year] = r; PAGES.yearend(); }); }
      var d = S.cache['ye' + year];
      var exp = d.rows.filter(function (r) { return r.vacationExpiring > 0; });
      var html = topbar('Year end ' + year, 'Approvers and editors only', 'more') + '<div class="wrap">' +
        '<div class="warnbox"><b>Vacation expires Dec 31, no rollover.</b> Reminders go out Dec 1, 14 and 21 to anyone with days left.</div>' +
        '<div class="h2"><h2>Vacation about to expire</h2></div><div class="card flush list">' + (exp.length ? exp.map(function (r) { return '<div><span>' + esc(r.name) + '</span><b>' + plural(r.vacationExpiring, 'day') + '</b></div>'; }).join('') : '<div class="muted">Nobody</div>') + '</div>' +
        '<div class="h2"><h2>Buyout list for payroll</h2></div><div class="card flush"><table class="table"><thead><tr><th>Name</th><th>PTO</th><th>Sick</th><th>Total</th></tr></thead><tbody>' +
        d.rows.filter(function (r) { return r.total > 0; }).map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td>' + num(r.pto) + '</td><td>' + num(r.sick) + '</td><td><b>' + plural(r.total, 'day') + '</b></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="h2"><h2>Unpaid and company-paid days</h2></div><div class="card flush list">' + (d.unpaid.length ? d.unpaid.map(function (u) {
          return '<div><span><b style="font-size:14px">' + esc(u.name) + '</b><br><span class="small muted">' + esc(u.type + ' · ' + u.dates) + '</span></span><span class="s13">' + (u.unpaid ? num(u.unpaid) + ' unpaid' : '') + (u.company ? ' ' + num(u.company) + ' company-paid' : '') + '</span></div>';
        }).join('') : '<div class="muted">None</div>') + '</div>' +
        '<button class="btn" data-act="csv">Export for payroll (CSV)</button>' +
        '<div class="grid2"><button class="btn outline sm" data-act="yeyear" data-d="-1">' + (+year - 1) + '</button><button class="btn outline sm" data-act="yeyear" data-d="1">' + (+year + 1) + '</button></div></div>';
      shell(html, 'more');
    });
  };
  ACT.yeyear = function (el) { S.ye = String(+(S.ye || S.me.today.slice(0, 4)) + +el.dataset.d); PAGES.yearend(); };
  ACT.csv = function () {
    var year = S.ye || S.me.today.slice(0, 4), d = S.cache['ye' + year], q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
    var lines = [['Name', 'Vacation expiring', 'PTO buyout', 'Sick buyout', 'Total buyout', 'Unpaid days'].map(q).join(',')];
    d.rows.forEach(function (r) { lines.push([r.name, r.vacationExpiring, r.pto, r.sick, r.total, r.unpaid].map(q).join(',')); });
    lines.push(''); lines.push(['Name', 'Dates', 'Type', 'Unpaid', 'Company-paid'].map(q).join(','));
    d.unpaid.forEach(function (u) { lines.push([u.name, u.dates, u.type, u.unpaid, u.company].map(q).join(',')); });
    var file = new File([lines.join('\n')], 'Ramarc time off ' + year + '.csv', { type: 'text/csv' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: file.name }).catch(function () {}); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  };

  /* ======================= more / admin ======================= */
  PAGES.more = function () {
    needMe(function () {
      var u = S.me.user, row = function (href, t, s) { return '<a href="' + href + '" style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid var(--line2);text-decoration:none;color:inherit"><span><b style="font-size:15px">' + t + '</b>' + (s ? '<br><span class="small muted">' + s + '</span>' : '') + '</span>' + ic.fwd + '</a>'; };
      var html = '<header class="top"><h1 style="font-size:22px">More</h1></header><div class="wrap"><div class="card flush">' +
        row('#/notifications', 'Notifications', pushOn() ? 'On for this phone' : 'Off: tap to turn on') + row('#/weekend', 'Weekend clock in', 'Earn PTO for weekend work') +
        row('#/team', 'Team balances', 'Everyone\'s days left') + (u.approver || u.editor ? row('#/yearend', 'Year end & payroll', 'Buyout list, unpaid days, export') : '') +
        (u.editor ? row('#/admin', 'People & passwords', 'Set yearly days, reset passwords, add people') : '') + row('#/help', 'Install help', 'Add the app to your home screen') + '</div>' +
        '<div class="card flush">' + '<a href="#/changepw" style="display:flex;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--line2);text-decoration:none;color:inherit"><b>Change password</b>' + ic.fwd + '</a>' +
        '<button data-act="logout" style="width:100%;text-align:left;padding:14px 16px;border:none;background:#fff;color:var(--red);font-weight:600;cursor:pointer">Log out</button></div>' +
        '<p class="small muted" style="text-align:center">Signed in as ' + esc(u.name) + ' (' + esc(u.username) + ')<br>' + esc(C.APP_NAME || '') + '</p></div>';
      shell(html, 'more');
    });
  };
  PAGES.changepw = function () {
    PAGES.password();
    var f = document.getElementById('oldf'); if (f) f.style.display = 'flex';
  };
  PAGES.help = function () {
    shell(topbar('Install help', '', 'more') + '<div class="wrap">' +
      '<div class="card"><b>iPhone</b><ol style="margin:8px 0 0;padding-left:20px;line-height:1.7"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (square with an arrow).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open <b>Time Off</b> from the new icon and log in.</li><li>Go to <b>More → Notifications</b> and tap <b>Turn on</b>, then <b>Allow</b>.</li></ol><p class="small muted">Needs iOS 16.4 or newer (Settings → General → About → iOS Version).</p></div>' +
      '<div class="card"><b>Android</b><ol style="margin:8px 0 0;padding-left:20px;line-height:1.7"><li>Open this page in <b>Chrome</b>.</li><li>Tap <b>⋮</b> → <b>Install app</b> (or <b>Add to Home screen</b>).</li><li>Open it, log in, and turn on notifications under <b>More</b>.</li></ol></div></div>', 'more');
  };

  PAGES.admin = function () {
    needMe(function () {
      if (!S.me.user.editor) return go('more');
      if (!S.cache.users) { loading('People & passwords', 'more'); return api('users').then(function (r) { if (!r.ok) return errorPage(r.error); S.cache.users = r.users; PAGES.admin(); }); }
      var html = topbar('People & passwords', 'Editors: Jesus, Jason, Melissa', 'more') + '<div class="wrap"><div class="info">' + ic.infoI + '<span>Set each person\'s yearly vacation, PTO and sick days here. Balances reset every January 1.</span></div><div class="card flush list">' +
        S.cache.users.map(function (x) {
          return '<div><span><b style="font-size:14px">' + esc(x.name) + '</b>' + (x.active ? '' : ' <span class="pill cancelled">Off</span>') + '<br><span class="small muted">' + esc(x.username) + ' · ' + num(x.vac_days) + ' vac · ' + num(x.pto_days) + ' PTO · ' + num(x.sick_days) + ' sick</span></span>' +
            '<button class="btn outline sm" style="width:auto" data-act="edituser" data-u="' + esc(x.username) + '">Edit</button></div>';
        }).join('') + '</div><button class="btn" data-act="edituser" data-u="">Add a person</button></div>';
      shell(html, 'more');
    });
  };
  ACT.edituser = function (el) {
    var x = (S.cache.users || []).filter(function (u) { return u.username === el.dataset.u; })[0] || { username: '', name: '', vac_days: 0, pto_days: 0, sick_days: 0, active: true, email: '', location: '', active_until: '' };
    var isNew = !x.username;
    var bg = document.createElement('div'); bg.className = 'sheet-bg';
    bg.innerHTML = '<form class="sheet" id="uf"><h3>' + (isNew ? 'Add a person' : esc(x.name)) + '</h3>' +
      (isNew ? '<label class="s13">Username (what they type to log in)<input class="input" id="f_username" autocapitalize="none" required></label>' : '') +
      '<label class="s13">Name<input class="input" id="f_name" value="' + esc(x.name) + '" required></label>' +
      '<div class="grid3"><label class="s13">Vacation<input class="input" type="number" step="0.5" min="0" id="f_vac" value="' + x.vac_days + '"></label><label class="s13">PTO<input class="input" type="number" step="0.5" min="0" id="f_pto" value="' + x.pto_days + '"></label><label class="s13">Sick<input class="input" type="number" step="0.5" min="0" id="f_sick" value="' + x.sick_days + '"></label></div>' +
      '<label class="s13">Email (backup notifications)<input class="input" type="email" id="f_email" value="' + esc(x.email) + '"></label>' +
      '<label class="s13">Location<input class="input" id="f_loc" value="' + esc(x.location) + '"></label>' +
      '<label class="s13">Last day (login turns off after this date)<input class="input" type="date" id="f_until" value="' + esc(x.active_until) + '"></label>' +
      (isNew ? '' : '<label class="s13" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="f_active"' + (x.active ? ' checked' : '') + ' style="width:22px;height:22px"> Active (can log in)</label>') +
      '<button class="btn" type="submit">Save</button>' + (isNew ? '' : '<button class="btn outline" type="button" id="f_reset">Reset password</button>') +
      '<button class="btn outline" type="button" id="f_close">Close</button></form>';
    document.body.appendChild(bg);
    bg.querySelector('#f_close').onclick = closeSheet;
    if (!isNew) bg.querySelector('#f_reset').onclick = function (e) {
      busy(e.target, true, 'Resetting…');
      api('resetPassword', { username: x.username }).then(function (r) { closeSheet(); if (!r.ok) return toast(r.error, 'err'); confirmSheet('New temporary password', 'Give <b>' + esc(x.name) + '</b> this password: <b style="font-size:22px;letter-spacing:2px">' + esc(r.tempPassword) + '</b><br>They\'ll set their own the next time they log in.', 'Done', closeSheet); });
    };
    bg.querySelector('#uf').addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (id) { var el = bg.querySelector('#' + id); return el ? el.value : undefined; };
      var user = { username: isNew ? g('f_username') : x.username, name: g('f_name'), vac_days: g('f_vac'), pto_days: g('f_pto'), sick_days: g('f_sick'), email: g('f_email'), location: g('f_loc'), active_until: g('f_until') };
      if (!isNew) user.active = bg.querySelector('#f_active').checked;
      var btn = e.target.querySelector('button[type=submit]'); busy(btn, true, 'Saving…');
      api('saveUser', { user: user }).then(function (r) {
        closeSheet(); if (!r.ok) return toast(r.error, 'err');
        S.cache.users = null; S.cache.team = null;
        if (r.tempPassword) confirmSheet('Person added', 'Username: <b>' + esc(user.username.toLowerCase()) + '</b><br>Temporary password: <b style="font-size:22px;letter-spacing:2px">' + esc(r.tempPassword) + '</b>', 'Done', function () { closeSheet(); PAGES.admin(); });
        else { toast('Saved', 'ok'); PAGES.admin(); }
      });
    });
  };

  /* ======================= notifications ======================= */
  var fbReady = false, messaging = null;
  function pushOn() { return store('rt_push') === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted'; }
  function firebaseSetup() {
    if (fbReady) return !!messaging;
    fbReady = true;
    try {
      if (!window.firebase || !C.FIREBASE || /PASTE/.test(C.FIREBASE.apiKey)) return false;
      firebase.initializeApp(C.FIREBASE);
      messaging = firebase.messaging();
      messaging.onMessage(function (p) {
        var n = p.notification || {};
        toast((n.title ? n.title + ': ' : '') + (n.body || ''), 'ok');
        S.cache = {}; S.me = null; route();
      });
      return true;
    } catch (e) { return false; }
  }
  PAGES.notifications = function () {
    needMe(function () {
      var ios = isIOS(), inst = standalone(), supported = 'Notification' in window && 'serviceWorker' in navigator;
      var html = topbar('Notifications', '', 'more') + '<div class="wrap">';
      if (ios && !inst) {
        html += '<div class="warnbox"><b>Install the app first.</b> iPhones only allow notifications from the home-screen app: in Safari tap <b>Share → Add to Home Screen</b>, then open the app from the new icon and come back here.</div>';
      } else if (!supported) {
        html += '<div class="warnbox">This phone or browser can\'t receive notifications. On iPhone, update to iOS 16.4 or newer.</div>';
      } else if (pushOn()) {
        html += '<div class="card" style="display:flex;gap:12px;align-items:center"><span style="color:var(--green)">' + ic.check + '</span><span><b>Notifications are on</b><br><span class="s13 muted">You\'ll get call-offs, approvals and reminders.</span></span></div>' +
          '<button class="btn outline" data-act="testpush">Send me a test notification</button><button class="btn outline" data-act="pushon">Turn on again (if they stopped)</button>';
      } else if (Notification.permission === 'denied') {
        html += '<div class="warnbox">Notifications are blocked for this app. ' + (ios ? 'Open <b>Settings → Notifications → Time Off</b> and turn on Allow Notifications.' : 'Open your phone\'s app settings for Time Off and allow notifications.') + '</div><button class="btn" data-act="pushon">Try again</button>';
      } else {
        html += '<div class="card"><b>Get notified right away</b><p class="s13 muted" style="margin:6px 0 0">When someone calls off, when your request is approved or denied, and year-end reminders.</p></div><button class="btn" data-act="pushon">Turn on notifications</button>';
      }
      html += '<p class="small muted">Tip: Focus or Do Not Disturb can hold notifications back. Email is used as a backup for approvals and call-offs.</p></div>';
      shell(html, 'more');
    });
  };
  ACT.pushon = function (el) {
    busy(el, true, 'Turning on…');
    var fail = function (msg) { busy(el, false); toast(msg, 'err'); };
    if (!firebaseSetup()) return fail('Notifications aren\'t set up yet (Firebase settings in config.js).');
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') return fail('Notifications were not allowed.');
      return navigator.serviceWorker.register('firebase-messaging-sw.js').then(function (reg) {
        return navigator.serviceWorker.ready.then(function () { return messaging.getToken({ vapidKey: C.VAPID_KEY, serviceWorkerRegistration: reg }); });
      }).then(function (token) {
        if (!token) return fail('Could not turn on notifications. Try again.');
        return api('registerPush', { fcmToken: token, platform: (isIOS() ? 'iOS' : /android/i.test(navigator.userAgent) ? 'Android' : 'Other') + (standalone() ? ' app' : ' browser') }).then(function (r) {
          if (!r.ok) return fail(r.error);
          store('rt_push', '1'); toast('Notifications are on', 'ok'); PAGES.notifications();
        });
      });
    }).catch(function (e) { fail('Could not turn on notifications: ' + (e && e.message ? e.message : e)); });
  };
  ACT.testpush = function (el) { busy(el, true); api('testPush').then(function (r) { busy(el, false); toast(r.ok && r.sent ? 'Sent. It should arrive in a few seconds.' : 'Nothing was sent. Tap "Turn on again".', r.ok && r.sent ? 'ok' : 'err'); }); };

  /* ---------- start ---------- */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('firebase-messaging-sw.js').catch(function () {});
  if (pushOn()) firebaseSetup();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && S.token && S.me && (Date.now() - (S.lastLoad || 0) > 60000)) { S.cache = {}; S.me = null; S.lastLoad = Date.now(); route(); }
  });
  route();
  setInterval(function () { var pg = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0]; if (document.visibilityState !== 'visible' || !S.token || document.querySelector('.sheet-bg') || ['home', 'approvals', 'team', 'calendar'].indexOf(pg) < 0) return; var y = window.scrollY; S.cache = {}; S.me = null; S.lastLoad = Date.now(); PAGES[pg](); setTimeout(function () { window.scrollTo(0, y); }, 600); }, 30000);
})();
