/* =========================================================
   App: state, sound, screens, quiz engine, labs
   ========================================================= */
var KEY = 'phys8_v1';
var S = load();
function load() {
  var d = { buddy: null, coins: 0, stars: {}, done: {}, best: 0, exam: null, sound: true, music: true, seen: {}, cards: {} };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) for (var k in s) d[k] = s[k]; } catch (e) { }
  return d;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function mon(k) { return MONS[k].png; }
var BUDDIES = ['shushi', 'gogo', 'bibi', 'momo', 'toto', 'zigi'];

/* ---------------- sound (WebAudio synth) ---------------- */
var Snd = {
  ctx: null, sfx: null, mus: null,
  init: function () {
    try {
      if (!this.ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.sfx = this.ctx.createGain(); this.sfx.connect(this.ctx.destination); this.mus = this.ctx.createGain(); this.mus.gain.value = .55; this.mus.connect(this.ctx.destination); }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { }
  },
  tone: function (f, t0, d, type, vol, to, bus) {
    if (!this.ctx) return; if (!bus && !S.sound) return;
    try {
      var c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .25, t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(bus || this.sfx); o.start(t); o.stop(t + d + .05);
    } catch (e) { }
  },
  noise: function (t0, d, vol, f0, f1, ft, bus) {
    if (!this.ctx) return; if (!bus && !S.sound) return;
    try {
      var c = this.ctx, t = c.currentTime + t0, n = Math.ceil(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), a = buf.getChannelData(0);
      for (var i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
      var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; fl.type = ft || 'bandpass'; fl.Q.value = 1.2;
      fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.03, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(fl); fl.connect(g); g.connect(bus || this.sfx); s.start(t); s.stop(t + d + .02);
    } catch (e) { }
  },
  tap: function () { this.tone(620, 0, .07, 'triangle', .12); },
  correct: function () { var n = [523.25, 659.25, 783.99, 1046.5]; for (var i = 0; i < n.length; i++) this.tone(n[i], i * .085, .26, 'triangle', .24); },
  wrong: function () { this.tone(250, 0, .2, 'sine', .24, 160); this.tone(190, .14, .26, 'sine', .2, 120); },
  coin: function () { this.tone(988, 0, .08, 'square', .08); this.tone(1318, .07, .16, 'square', .08); },
  star: function (i) { this.tone(660 + i * 220, 0, .3, 'triangle', .26); this.tone(990 + i * 330, .06, .3, 'sine', .12); },
  win: function () { var n = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568]; for (var i = 0; i < n.length; i++) this.tone(n[i], i * .11, .34, 'triangle', .24); },
  lose: function () { var n = [392, 349.2, 311.1, 261.6]; for (var i = 0; i < n.length; i++) this.tone(n[i], i * .16, .32, 'sine', .2); },
  whoosh: function () { this.noise(0, .35, .2, 400, 3000); },
  thud: function () { this.tone(110, 0, .25, 'sine', .35, 40); this.noise(0, .08, .15, 900, null, 'lowpass'); },
  sparkle: function (t0, n, dur) { var p = [1568, 1760, 2093, 2349, 2637, 3136]; for (var i = 0; i < n; i++) this.tone(P(p), t0 + Math.random() * dur, .18, 'triangle', .07); }
};

/* background music: gentle synth loop (C – Am – F – G) */
var Music = {
  timer: null, step: 0,
  chords: [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]],
  start: function () {
    if (this.timer || !S.music || !Snd.ctx) return;
    var self = this;
    this.timer = setInterval(function () {
      var b = self.step % 16, bar = Math.floor(self.step / 16) % 4, ch = self.chords[bar], bus = Snd.mus;
      if (b === 0 || b === 10) Snd.tone(ch[0] / 2, 0, .45, 'sine', .14, null, bus);
      if (b % 2 === 0) Snd.tone(ch[[0, 1, 2, 1][(b / 2) % 4]] * 2, 0, .22, 'triangle', .035, null, bus);
      if (b === 4 || b === 12) Snd.noise(0, .06, .025, 2500, null, 'highpass', bus);
      if (b % 4 === 2) Snd.noise(0, .025, .012, 8000, null, 'highpass', bus);
      if (bar === 3 && b === 14) Snd.tone(ch[2] * 2, 0, .3, 'sine', .03, null, bus);
      self.step++;
    }, 140);
  },
  stop: function () { clearInterval(this.timer); this.timer = null; }
};
document.addEventListener('pointerdown', function () { Snd.init(); if (S.music) Music.start(); }, { passive: true });

/* ---------------- shell ---------------- */
var root, cleanup = null;
function show(html, after) {
  if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
  root.innerHTML = html; root.scrollTop = 0; window.scrollTo(0, 0);
  if (after) after();
}
function topbar(title, back) {
  return '<div class="top">' + (back ? '<button class="iconbtn" data-back aria-label="חזרה">➜</button>' : '<span class="logo">⚡</span>') +
    '<div class="ttl">' + title + '</div><span class="pill"><img src="' + IMG.coin + '" alt="">' + S.coins + '</span>' +
    '<button class="iconbtn" id="bMus" title="מוזיקה">' + (S.music ? '🎵' : '<s>🎵</s>') + '</button>' +
    '<button class="iconbtn" id="bSnd" title="צלילים">' + (S.sound ? '🔊' : '🔇') + '</button></div>';
}
function bindTop(backFn) {
  var b = $('[data-back]'); if (b) b.onclick = function () { Snd.tap(); backFn(); };
  $('#bMus').onclick = function () { S.music = !S.music; save(); if (S.music) { Snd.init(); Music.start(); } else Music.stop(); this.innerHTML = S.music ? '🎵' : '<s>🎵</s>'; };
  $('#bSnd').onclick = function () { S.sound = !S.sound; save(); this.innerHTML = S.sound ? '🔊' : '🔇'; Snd.tap(); };
}
function addCoins(n) { S.coins += n; save(); var p = $('.top .pill'); if (p) { p.innerHTML = '<img src="' + IMG.coin + '" alt="">' + S.coins; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } }
function starsHTML(n, size) { var s = ''; for (var i = 0; i < 3; i++) s += '<img src="' + (i < n ? IMG.star : IMG.star_empty) + '" style="width:' + (size || 20) + 'px" alt="">'; return s; }
function toast(t) { var d = document.createElement('div'); d.className = 'toast'; d.innerHTML = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2300); }
function confetti() {
  for (var i = 0; i < 26; i++) { var d = document.createElement('img'); d.src = P([IMG.star, IMG.coin]); d.className = 'conf'; d.style.left = Math.random() * 100 + 'vw'; d.style.animationDelay = Math.random() * .6 + 's'; d.style.width = (16 + Math.random() * 18) + 'px'; document.body.appendChild(d); setTimeout(function (x) { x.remove(); }.bind(null, d), 2600); }
}

/* ---------------- start: pick a buddy ---------------- */
function startScreen() {
  var h = '<div class="start"><h1>פיזיקה בכיף ⚡</h1><p class="sub">תנועה וכוחות · כיתה ח׳ · "מתעמקים בפיזיקה"</p><p>בחרו חבר שילווה אתכם במסע:</p><div class="buddies">';
  BUDDIES.forEach(function (k) { h += '<button class="buddy" data-k="' + k + '"><img src="' + mon(k) + '" alt=""><span>' + MONS[k].name + '</span></button>'; });
  show(h + '</div></div>', function () {
    $$('.buddy').forEach(function (b) { b.onclick = function () { Snd.init(); Snd.correct(); S.buddy = b.dataset.k; save(); if (S.music) Music.start(); home(); }; });
  });
}

/* ---------------- home ---------------- */
var LINES = ['יאללה, נפרק את המבחן הזה! 💪', 'טיפ: קודם "לומדים", אחר כך "מעבדה", ואז "מתרגלים".', 'כוח שקול אפס = מצב רגוע 😎', 'זוכרים? אין "כוח הדחף"! יש התמדה.', 'בגרף, קודם כל בודקים מה כתוב על הציר!', 'כל תשובה נכונה = מטבעות 🪙', 'בחרו נושא – ואני כבר מחכה במעבדה 🧪', 'הנורמלי תמיד ניצב למשטח. תמיד!', 'אספו מטבעות וקנו קלפי פיזיקאים 🃏', 'על הירח הייתי קופץ פי 6 יותר גבוה! 🌕'];
function home() {
  var tot = 0; TOPICS.forEach(function (t) { tot += S.stars[t.id] || 0; });
  var h = topbar('פיזיקה בכיף') + '<div class="wrap"><div class="hero"><img class="bob" src="' + mon(S.buddy || 'shushi') + '" alt=""><div class="bubble">' + P(LINES) + '</div></div>';
  h += '<div class="prog"><span>⭐ ' + tot + ' / ' + TOPICS.length * 3 + '</span><div class="bar"><i style="width:' + (tot / (TOPICS.length * 3) * 100) + '%"></i></div></div><div class="grid">';
  TOPICS.forEach(function (t, i) {
    var st = S.stars[t.id] || 0;
    h += '<button class="tcard" data-t="' + t.id + '" style="--c:' + t.col + '"><img class="tm ' + (st >= 2 ? '' : 'gray') + '" src="' + mon(t.mon) + '" alt=""><div class="tn">' + (i + 1) + '. ' + (t.short || t.title) + '</div><div class="tch">' + t.ch + '</div><div class="ts">' + starsHTML(st, 18) + '</div></button>';
  });
  h += '</div><div class="modes"><button class="mode m1" id="goCh"><b>🔥 אתגר הישרדות</b><span>שאלות מכל הנושאים · 3 לבבות · שיא: ' + (S.best || 0) + '</span></button>' +
    '<button class="mode m2" id="goEx"><b>📝 מבחן לדוגמה</b><span>20 שאלות · ציון בסוף' + (S.exam != null ? ' · ציון אחרון: ' + S.exam : '') + '</span></button>' +
    '<button class="mode m4" id="goDrill"><b>🧮 מכונת נוסחאות</b><span>' + ltr('F = k·Δx') + ' · ' + ltr('ΣF = m·a') + ' · ' + ltr('W = m·g') + ' – תרגול חישובים</span></button>' +
    '<button class="mode m3" id="goCards"><b>🃏 אוסף הפיזיקאים</b><span>קנו קלפים במטבעות וגלו סיפורים מעניינים · ' + Object.keys(S.cards).length + ' / ' + CARDS.length + '</span></button></div>' +
    '<p class="foot">מפלצות אפורות מתעוררות כשמשיגים ⭐⭐ בנושא · <a href="#" id="reset">איפוס התקדמות</a> · <a href="#" id="chg">החלפת חבר</a></p></div>';
  show(h, function () {
    bindTop();
    $$('.tcard').forEach(function (b) { b.onclick = function () { Snd.tap(); topicScreen(b.dataset.t, 'learn'); }; });
    $('#goCh').onclick = function () { Snd.tap(); startQuiz('challenge'); };
    $('#goEx').onclick = function () { Snd.tap(); startQuiz('exam'); };
    $('#goCards').onclick = function () { Snd.tap(); cardsScreen(); };
    $('#goDrill').onclick = function () { Snd.tap(); drillScreen(); };
    $('#reset').onclick = function (e) { e.preventDefault(); if (confirm('למחוק את כל ההתקדמות (כוכבים, מטבעות, שיאים)?')) { localStorage.removeItem(KEY); S = load(); startScreen(); } };
    $('#chg').onclick = function (e) { e.preventDefault(); startScreen(); };
  });
}

/* ---------------- topic: learn / lab / practice ---------------- */
function topicScreen(id, tab, idx) {
  var t = topicById(id); idx = idx || 0;
  var h = topbar(t.title, true) + '<div class="wrap"><div class="tabs">' +
    '<button data-tab="learn" class="' + (tab === 'learn' ? 'on' : '') + '">📖 לומדים</button>' +
    '<button data-tab="lab" class="' + (tab === 'lab' ? 'on' : '') + '">🧪 מעבדה</button>' +
    '<button data-tab="quiz" class="' + (tab === 'quiz' ? 'on' : '') + '">✏️ מתרגלים</button></div><div id="tb"></div></div>';
  show(h, function () {
    bindTop(home);
    $$('.tabs button').forEach(function (b) { b.onclick = function () { Snd.tap(); if (b.dataset.tab === 'quiz') startQuiz('topic', id); else topicScreen(id, b.dataset.tab); }; });
    if (tab === 'learn') learn(t, idx);
    if (tab === 'lab') labTab(t, idx);
  });
}
function learn(t, i) {
  var L = t.lessons[i], dots = '';
  t.lessons.forEach(function (x, j) { dots += '<i class="' + (j === i ? 'on' : j < i ? 'past' : '') + '"></i>'; });
  var last = i === t.lessons.length - 1;
  $('#tb').innerHTML = '<div class="lesson" style="--c:' + t.col + '"><div class="lh"><img src="' + mon(t.mon) + '" alt=""><div><small>' + t.ch + ' · כרטיס ' + (i + 1) + ' מתוך ' + t.lessons.length + '</small><h2>' + L.h + '</h2></div></div>' +
    '<div class="lb">' + L.b + '</div>' + (L.fig ? '<div class="figbox">' + L.fig() + '</div>' : '') + '</div>' +
    '<div class="dots">' + dots + '</div><div class="nav"><button class="btn ghost sm" id="prv" ' + (i ? '' : 'disabled') + '>→ הקודם</button>' +
    (last ? '<button class="btn sun" id="toLab">למעבדה 🧪</button>' : '<button class="btn" id="nxt">הבא ←</button>') + '</div>';
  S.seen[t.id] = Math.max(S.seen[t.id] || 0, i + 1); save();
  if (i) $('#prv').onclick = function () { Snd.tap(); learn(t, i - 1); };
  if (!last) $('#nxt').onclick = function () { Snd.tap(); learn(t, i + 1); };
  else $('#toLab').onclick = function () { Snd.tap(); topicScreen(t.id, 'lab'); };
}
function labTab(t, i) {
  var labs = LABS[t.id], h = '<div class="labtabs">';
  if (labs.length > 1) labs.forEach(function (l, j) { h += '<button data-l="' + j + '" class="' + (i === j ? 'on' : '') + '">' + l.name + '</button>'; });
  h += '</div><div class="lab" id="lab"></div><div class="nav"><span></span><button class="btn sun" id="toQ">לתרגול ✏️</button></div>';
  $('#tb').innerHTML = h;
  $$('.labtabs button').forEach(function (b) { b.onclick = function () { Snd.tap(); topicScreen(t.id, 'lab', +b.dataset.l); }; });
  $('#toQ').onclick = function () { Snd.tap(); startQuiz('topic', t.id); };
  var lab = labs[i] || labs[0];
  cleanup = lab.run($('#lab'), t) || null;
}

/* ---------------- quiz engine ---------------- */
var Q = null;
function mkQ(t) { // one question from a topic: generator or bank
  var q, useGen = t.gens.length && Math.random() < .5;
  do { q = useGen ? P(t.gens)() : P(t.bank); } while (!validQ(q));
  q = Object.assign({}, q); q.topic = t.id;
  if (typeof q.fig === 'function') q.fig = q.fig();
  return q;
}
function validQ(q) { return q.t !== 'mc' || q.o.filter(function (x, i) { return q.o.indexOf(x) === i; }).length === q.o.length; } // no duplicate options
function remember(q) { S.recent = (S.recent || []).concat([q.q]).slice(-90); } // fixed questions seen lately
function freshBank(t) { var r = S.recent || []; var fresh = t.bank.filter(function (b) { return r.indexOf(b.q) < 0; }); return SH(fresh).concat(SH(t.bank.filter(function (b) { return r.indexOf(b.q) >= 0; }))); }
// pick n questions from a topic: share of fixed questions (rotated so recent ones come last), the rest generated,
// trying not to use the same generator twice
function pickFrom(t, n, bankShare, seen) {
  var out = [], bank = freshBank(t), bi = 0, gens = SH(t.gens.map(function (g, i) { return i; })), gi = 0, tries = 0;
  while (out.length < n && tries++ < 200) {
    var fromBank = (bi < bank.length) && (!t.gens.length || Math.random() < bankShare), q;
    if (fromBank) q = Object.assign({}, bank[bi++]);
    else { q = Object.assign({}, t.gens[gens[gi % gens.length]]()); gi++; }
    if (!validQ(q)) continue;
    var key = q.q + (q.t === 'mc' ? q.o[0] : '');
    if (seen[key] && tries < 150) continue; seen[key] = 1;
    if (fromBank) remember(q);
    q.topic = t.id; if (typeof q.fig === 'function') q.fig = q.fig(); out.push(q);
  }
  return out;
}
function buildSet(t, n) { var r = SH(pickFrom(t, n, .5, {})); save(); return r; }
function examSet(n) { // every topic at least twice, a few topics get a third question; ~70% generated
  var seen = {}, out = [], extra = SH(TOPICS).slice(0, Math.max(0, n - 2 * TOPICS.length)).map(function (t) { return t.id; });
  TOPICS.forEach(function (t) { out = out.concat(pickFrom(t, 2 + (extra.indexOf(t.id) >= 0 ? 1 : 0), .3, seen)); });
  save(); return SH(out).slice(0, n);
}
function buildDrill(id, n) { // formula machine: cycle through the formula's generators so every question type shows up
  var ds = id === 'all' ? DRILLS : DRILLS.filter(function (d) { return d.id === id; }), pool = [];
  ds.forEach(function (d) { d.gens.forEach(function (g) { pool.push([g, d]); }); });
  var out = [], seen = {}, order = SH(pool), tries = 0;
  while (out.length < n && tries++ < 200) {
    var pg = order[tries % order.length], q = Object.assign({}, pg[0]());
    if (!validQ(q) || seen[q.q]) continue; seen[q.q] = 1;
    q.topic = pg[1].topic; q.drill = pg[1]; if (typeof q.fig === 'function') q.fig = q.fig(); out.push(q);
  }
  return out;
}
function startQuiz(mode, id) {
  var qs = [];
  if (mode === 'drill') qs = buildDrill(id, 10);
  if (mode === 'topic') qs = buildSet(topicById(id), 10);
  if (mode === 'exam') qs = examSet(20);
  Q = { mode: mode, topic: id, qs: qs, i: 0, ok: 0, lives: 3, streak: 0, score: 0, log: [] };
  if (mode === 'challenge') Q.qs = [mkQ(P(TOPICS))];
  askQ();
}
function prepare(q) { // shuffle options, remember correct index
  if (q._o) return;
  if (q.t === 'mc') { var idx = q.o.map(function (x, i) { return i; }), sh = SH(idx); q._o = sh.map(function (i) { return q.o[i]; }); q._a = sh.indexOf(0); }
  if (q.t === 'tf') { q._o = ['✔ נכון', '✘ לא נכון']; q._a = q.a ? 0 : 1; }
}
function askQ() {
  var q = Q.qs[Q.i]; prepare(q);
  var t = topicById(q.topic), title = Q.mode === 'topic' ? t.title : Q.mode === 'exam' ? 'מבחן לדוגמה' : Q.mode === 'drill' ? '🧮 מכונת נוסחאות' : 'אתגר הישרדות';
  var hud = '';
  if (Q.mode === 'challenge') { hud = '<div class="hud"><span class="lives">' + '❤️'.repeat(Q.lives) + '<span class="dead">' + '🤍'.repeat(3 - Q.lives) + '</span></span><span>ניקוד: <b>' + Q.score + '</b></span>' + (Q.streak >= 3 ? '<span class="combo">🔥 x' + (1 + Math.floor(Q.streak / 3)) + '</span>' : '') + '</div>'; }
  else hud = '<div class="qbar"><i style="width:' + (Q.i / Q.qs.length * 100) + '%"></i></div><div class="qn">שאלה ' + (Q.i + 1) + ' מתוך ' + Q.qs.length + (Q.mode === 'exam' ? ' · ' + t.title : '') + (Q.mode === 'drill' ? ' · <span class="fpill" style="background:' + q.drill.col + '">' + ltr(q.drill.f) + '</span>' : '') + '</div>';
  var h = topbar(title, true) + '<div class="wrap">' + hud + '<div class="qcard"><div class="qq">' + q.q + '</div>' + (q.fig ? '<div class="figbox">' + q.fig + '</div>' : '') + '<div class="ans ' + (q.wide ? 'wide' : '') + (q.t === 'tf' ? ' tf' : '') + '">';
  if (q.t === 'num') h += '<div class="numrow"><input id="num" inputmode="decimal" autocomplete="off" placeholder="התשובה"><span class="unit ltr">' + (q.u || '') + '</span><button class="btn" id="chk">בדיקה</button></div>';
  else q._o.forEach(function (o, i) { h += '<button class="opt" data-i="' + i + '">' + o + '</button>'; });
  h += '</div><div id="fb"></div></div><div class="qbuddy"><img id="qb" src="' + mon(S.buddy || 'shushi') + '" alt=""></div></div>';
  show(h, function () {
    bindTop(function () { if (Q.mode === 'topic') topicScreen(Q.topic, 'learn'); else if (Q.mode === 'drill') drillScreen(); else home(); });
    $$('.opt').forEach(function (b) { b.onclick = function () { answer(+b.dataset.i); }; });
    if (q.t === 'num') { var inp = $('#num'); inp.focus(); $('#chk').onclick = function () { answer(inp.value); }; inp.onkeydown = function (e) { if (e.key === 'Enter') answer(inp.value); }; }
  });
}
function parseNum(s) { s = String(s).replace(/[−–]/g, '-').replace(',', '.').replace(/[^0-9.\-]/g, ''); return s === '' || s === '-' ? NaN : parseFloat(s); }
function answer(v) {
  var q = Q.qs[Q.i]; if (q._done) return;
  var ok, given;
  if (q.t === 'num') { var x = parseNum(v); if (isNaN(x)) { toast('כתבו מספר 🙂'); return; } given = x + ' ' + (q.u || ''); ok = Math.abs(x - q.a) <= Math.max(0.01, Math.abs(q.a) * 0.02); }
  else { ok = v === q._a; given = q._o[v]; }
  q._done = 1; Q.log.push({ q: q, ok: ok, given: given });
  if (ok) Q.ok++;
  if (Q.mode === 'exam') { Snd.tap(); setTimeout(next, 150); return; }
  // feedback
  $$('.opt').forEach(function (b, i) { b.disabled = true; if (i === q._a) b.classList.add('good'); else if (i === v && !ok) b.classList.add('bad'); });
  if ($('#num')) { $('#num').disabled = true; $('#chk').disabled = true; $('#num').classList.add(ok ? 'good' : 'bad'); }
  var qb = $('#qb');
  if (ok) {
    Snd.correct(); Q.streak++; var gain = 5; addCoins(gain);
    if (Q.mode === 'challenge') Q.score += 10 * (1 + Math.floor((Q.streak - 1) / 3));
    qb.className = 'hop';
  } else {
    Snd.wrong(); Q.streak = 0; if (Q.mode === 'challenge') Q.lives--;
    qb.className = 'wob';
  }
  var right = q.t === 'num' ? '<div>התשובה: <b class="ltr">' + fmt(q.a) + ' ' + (q.u || '') + '</b></div>' : '';
  $('#fb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? P(['מעולה! ✔', 'נכון! ✔', 'בול! ✔', 'יפה מאוד! ✔']) : 'לא בדיוק ✘') + '</b>' + right + '<div>' + (q.e || '') + '</div><button class="btn ' + (ok ? 'leaf' : '') + '" id="nx">' + (Q.mode === 'challenge' && Q.lives <= 0 ? 'לתוצאות' : 'המשך ←') + '</button></div>';
  $('#nx').onclick = function () { Snd.tap(); next(); };
  $('#fb').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function next() {
  if (Q.mode === 'challenge') { if (Q.lives <= 0) return results(); Q.qs.push(mkQ(P(TOPICS))); Q.i++; return askQ(); }
  Q.i++; if (Q.i >= Q.qs.length) return results(); askQ();
}
function results() {
  var h = '', pct = Math.round(Q.ok / Math.max(1, Q.log.length) * 100), won = false;
  if (Q.mode === 'topic') {
    var t = topicById(Q.topic), st = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0, prev = S.stars[t.id] || 0;
    if (st > prev) { S.stars[t.id] = st; save(); }
    won = st >= 2;
    var woke = st >= 2 && prev < 2;
    h = '<div class="res"><img class="big ' + (st >= 2 ? 'hop' : 'gray') + '" src="' + mon(t.mon) + '" alt=""><h2>' + Q.ok + ' / ' + Q.qs.length + ' נכונות</h2><div class="rstars">' + starsHTML(st, 46) + '</div>' +
      (woke ? '<p class="msg">🎉 ' + MONS[t.mon].name + ' התעורר והצטרף לצוות שלך!</p>' : st < 2 ? '<p class="msg">צריך 7 נכונות כדי להעיר את ' + MONS[t.mon].name + '. כדאי לחזור על הכרטיסים ולנסות שוב 💪</p>' : '<p class="msg">כל הכבוד!</p>') +
      '<div class="nav"><button class="btn ghost" id="r1">חזרה לנושא</button><button class="btn sun" id="r2">עוד סבב ↻</button></div></div>';
  } else if (Q.mode === 'drill') {
    S.drill = S.drill || {}; if (pct > (S.drill[Q.topic] || 0)) { S.drill[Q.topic] = pct; save(); } won = pct >= 80;
    h = '<div class="res"><img class="big ' + (won ? 'hop' : '') + '" src="' + mon(S.buddy || 'shushi') + '" alt=""><h2>' + Q.ok + ' / ' + Q.qs.length + ' נכונות</h2><p class="msg">' + (pct === 100 ? 'מכונת נוסחאות אנושית! 🤖' : won ? 'מצוין! הנוסחה כבר בידיים שלך 💪' : 'כדאי לקרוא שוב את ההסברים ולנסות עוד סבב – כל סבב עם מספרים חדשים.') + '</p>' +
      '<div class="nav"><button class="btn ghost" id="r1">לבחירת נוסחה</button><button class="btn sun" id="r2">עוד סבב ↻</button></div></div>';
  } else if (Q.mode === 'challenge') {
    var rec = Q.score > (S.best || 0); if (rec) { S.best = Q.score; save(); } won = rec && Q.score > 0;
    h = '<div class="res"><img class="big hop" src="' + mon(S.buddy || 'shushi') + '" alt=""><h2>ניקוד: ' + Q.score + '</h2><p class="msg">' + Q.ok + ' תשובות נכונות ברצף הזה' + (rec ? '<br>🏆 שיא חדש!' : '<br>השיא שלך: ' + S.best) + '</p><div class="nav"><button class="btn ghost" id="r1">לדף הבית</button><button class="btn sun" id="r2">שוב! 🔥</button></div></div>';
  } else {
    S.exam = pct; save(); won = pct >= 80;
    var by = {}; Q.log.forEach(function (l) { var b = by[l.q.topic] = by[l.q.topic] || [0, 0]; b[1]++; if (l.ok) b[0]++; });
    h = '<div class="res"><h2>הציון שלך: <span class="grade">' + pct + '</span></h2><p class="msg">' + (pct >= 90 ? 'מוכן/ה למבחן! 🏆' : pct >= 75 ? 'יפה מאוד! עוד קצת חזרה על הנושאים החלשים 💪' : 'כדאי לחזור על הנושאים המסומנים באדום ולנסות שוב 📖') + '</p><div class="bytopic">';
    TOPICS.forEach(function (t) { var b = by[t.id]; if (!b) return; var p = b[0] / b[1]; h += '<div class="bt ' + (p >= .75 ? 'ok' : p >= .5 ? 'mid' : 'no') + '"><img src="' + mon(t.mon) + '" alt=""><span>' + (t.short || t.title) + '</span><b>' + b[0] + '/' + b[1] + '</b></div>'; });
    h += '</div><h3>תשובות שגויות – כדאי לקרוא:</h3>';
    var wrong = Q.log.filter(function (l) { return !l.ok; });
    if (!wrong.length) h += '<p>אין! מושלם 🎉</p>';
    wrong.forEach(function (l) { var q = l.q; h += '<div class="rev"><div class="qq">' + q.q + '</div>' + (q.fig ? '<div class="figbox">' + q.fig + '</div>' : '') + '<div class="yours">ענית: ' + (q.wide ? '(גרף אחר)' : l.given) + '</div><div class="right">התשובה הנכונה: ' + (q.t === 'num' ? '<span class="ltr">' + fmt(q.a) + ' ' + (q.u || '') + '</span>' : q.wide ? '<div class="figbox">' + q._o[q._a] + '</div>' : q._o[q._a]) + '</div><div class="ex">' + (q.e || '') + '</div></div>'; });
    h += '<div class="nav"><button class="btn ghost" id="r1">לדף הבית</button><button class="btn sun" id="r2">מבחן חדש ↻</button></div></div>';
  }
  show(topbar('תוצאות', true) + '<div class="wrap">' + h + '</div>', function () {
    bindTop(home);
    if (won) { Snd.win(); confetti(); } else if (Q.mode === 'challenge') Snd.lose(); else Snd.star(0);
    $$('.rstars img').forEach(function (im, i) { im.style.animationDelay = (i * .25) + 's'; im.classList.add('popin'); });
    $('#r1').onclick = function () { Snd.tap(); if (Q.mode === 'topic') topicScreen(Q.topic, 'learn'); else if (Q.mode === 'drill') drillScreen(); else home(); };
    $('#r2').onclick = function () { Snd.tap(); startQuiz(Q.mode, Q.topic); };
  });
}

/* =========================================================
   LABS – interactive simulations
   each lab: {name, run(el, topic) -> cleanup}
   ========================================================= */
function loop(fn) { var last = performance.now(), id = setInterval(function () { var now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; fn(dt); }, 25); return function () { clearInterval(id); }; }
function labHead(title, txt) { return '<h3 class="lt">' + title + '</h3><p class="li">' + txt + '</p>'; }

/* ---- 1. skaters: interaction / third law ---- */
var labSkaters = { name: 'גלגיליות', run: function (el) {
  el.innerHTML = labHead('מי יזוז מהר יותר?', 'שתי מפלצות על גלגיליות דוחפות זו את זו. שנו את המסות ולחצו "דחיפה!". שימו לב לחצים – הכוחות תמיד <b>שווים בגודלם ומנוגדים בכיוונם</b>.') +
    '<div class="stage ice ltrbox" id="st"><img id="ma" class="sk" src="' + mon('zigi') + '"><img id="mb" class="sk" src="' + mon('popi') + '"><svg id="ar" class="over"></svg></div>' +
    '<div class="ctrl"><label>מסה של ' + MONS.zigi.name + ' (שמאל): <b id="la">40</b> kg<input type="range" id="sa" min="20" max="100" step="10" value="40"></label>' +
    '<label>מסה של ' + MONS.popi.name + ' (ימין): <b id="lb">80</b> kg<input type="range" id="sb" min="20" max="100" step="10" value="80"></label></div>' +
    '<div class="nav"><button class="btn ghost sm" id="rs">↺ איפוס</button><button class="btn" id="go">💥 דחיפה!</button></div><div class="readout" id="ro">הכוח בדחיפה: 120N על כל אחת</div>';
  var st = $('#st', el), ma = $('#ma', el), mb = $('#mb', el), ar = $('#ar', el), xa, xb, va, vb, push, W;
  function reset() { W = st.clientWidth; xa = W / 2 - 60; xb = W / 2 + 4; va = vb = 0; push = 0; ar.innerHTML = ''; draw(); }
  function size(img, m) { var s = 38 + m * .5; img.style.height = s + 'px'; }
  function draw() { ma.style.left = xa + 'px'; mb.style.left = xb + 'px'; }
  $('#sa', el).oninput = function () { $('#la', el).textContent = this.value; size(ma, +this.value); reset(); };
  $('#sb', el).oninput = function () { $('#lb', el).textContent = this.value; size(mb, +this.value); reset(); };
  size(ma, 40); size(mb, 80);
  $('#rs', el).onclick = reset;
  $('#go', el).onclick = function () {
    reset(); Snd.thud(); push = .35;
    var mA = +$('#sa', el).value, mB = +$('#sb', el).value, F = 120, dt = .5;
    va = -F * dt / mA; vb = F * dt / mB;
    var cy = st.clientHeight / 2, cx = W / 2;
    ar.setAttribute('viewBox', '0 0 ' + W + ' ' + st.clientHeight);
    ar.innerHTML = arrow(cx - 10, cy - 50, cx - 80, cy - 50, '#E5484D', 5, '120N') + arrow(cx + 10, cy - 50, cx + 80, cy - 50, '#2F7FEA', 5, '120N');
    $('#ro', el).innerHTML = 'כוח: <b>120N</b> על כל אחת · מהירות ' + MONS.zigi.name + ': <b>' + fmt(-va) + ' m/s</b> · מהירות ' + MONS.popi.name + ': <b>' + fmt(vb) + ' m/s</b><br>' + (mA === mB ? 'מסות שוות ← מהירויות שוות!' : 'למי שהמסה שלה קטנה יותר – ההתמדה קטנה יותר, ולכן היא מקבלת מהירות גדולה יותר.');
  };
  setTimeout(reset, 30);
  return loop(function (dt) {
    if (push > 0) { push -= dt; if (push <= 0) ar.innerHTML = ''; }
    if (va || vb) { xa += va * 60 * dt; xb += vb * 60 * dt; va *= .995; vb *= .995; if (xa < 0) { xa = 0; va = 0; } if (xb > W - 60) { xb = W - 60; vb = 0; } draw(); }
  });
} };

/* ---- 2a. free body diagram builder ---- */
var SCEN = [
  { n: 'ספר מונח במנוחה על שולחן', sc: { scene: 'table' }, a: { W: 'd', N: 'u' }, e: 'כבידה כלפי מטה, והשולחן (משטח) דוחף כלפי מעלה – נורמלי. אין חיכוך כי אף אחד לא מנסה להזיז את הספר הצידה.' },
  { n: 'מנורה תלויה בחוט מהתקרה', sc: { scene: 'hang', obj: 'lamp' }, a: { W: 'd', T: 'u' }, e: 'כבידה כלפי מטה, והחוט מושך כלפי מעלה – מתיחות. אין משטח שהמנורה נשענת עליו.' },
  { n: 'משקולת תלויה על קפיץ, במנוחה', sc: { scene: 'spring' }, a: { W: 'd', S: 'u' }, e: 'הקפיץ נמתח ולכן מושך את המשקולת למעלה (כוח אלסטי). הכבידה מושכת למטה.' },
  { n: 'ארגז נגרר בחבל ימינה על הרצפה (נע)', sc: { scene: 'floor', rope: 'r' }, a: { W: 'd', N: 'u', T: 'r', f: 'l' }, e: 'כבידה ↓, נורמלי ↑, החבל מושך ימינה (מתיחות), והחיכוך נגד התנועה – שמאלה.' },
  { n: 'ארגז נדחף ביד שמאלה על הרצפה (נע)', sc: { scene: 'floor', hand: 'r' }, a: { W: 'd', N: 'u', F: 'l', f: 'r' }, e: 'היד מצד ימין דוחפת שמאלה; הארגז נע שמאלה ולכן החיכוך ימינה.' },
  { n: 'כדור באמצע מעופו אחרי זריקה (בלי התנגדות אוויר)', sc: { scene: 'air', obj: 'ball' }, a: { W: 'd' }, e: 'שום דבר לא נוגע בכדור – רק כבידה! אין "כוח זריקה" שנשאר בכדור.' },
  { n: 'ספר נלחץ ביד אל קיר (משמאל) ולא נופל', sc: { scene: 'wall', hand: 'r' }, a: { W: 'd', N: 'r', F: 'l', f: 'u' }, e: 'היד דוחפת שמאלה אל הקיר; הקיר דוחף ימינה (נורמלי – ניצב לקיר!); החיכוך עם הקיר כלפי מעלה מאזן את הכבידה.' },
  { n: 'ארגז במנוחה על הרצפה, אף אחד לא נוגע בו', sc: { scene: 'floor' }, a: { W: 'd', N: 'u' }, e: 'מלכודת! אין דחיפה ואין ניסיון לזוז – ולכן אין חיכוך.' }
];
var labFBD = { name: 'שרטוט כוחות', run: function (el) {
  var si = 0, ch = {};
  function render() {
    var s = SCEN[si], sc = Object.assign({}, s.sc, { forces: ch });
    var h = labHead('בונים שרטוט כוחות', 'לכל כוח – בחרו את הכיוון שלו, או "אין" אם הוא לא פועל. אחר כך לחצו "בדיקה".') +
      '<div class="scn"><button class="iconbtn" id="pv">→</button><b>' + (si + 1) + '. ' + s.n + '</b><button class="iconbtn" id="nx">←</button></div>' +
      '<div class="fbdwrap"><div class="figbox">' + fbd(sc) + '</div><div class="frows">';
    Object.keys(FORCES).forEach(function (k) {
      h += '<div class="frow" data-k="' + k + '"><span class="fn" style="color:' + FORCES[k].c + '">' + FORCES[k].n + '</span><span class="fb2">';
      [['', 'אין'], ['u', '↑'], ['d', '↓'], ['l', '←'], ['r', '→']].forEach(function (d) { h += '<button data-d="' + d[0] + '" class="' + ((ch[k] || '') === d[0] ? 'on' : '') + '">' + d[1] + '</button>'; });
      h += '</span><span class="mk"></span></div>';
    });
    h += '</div></div><div class="nav"><button class="btn ghost sm" id="clr">ניקוי</button><button class="btn" id="chk">בדיקה ✔</button></div><div id="fres"></div>';
    el.innerHTML = h;
    $$('.frow', el).forEach(function (r) { $$('button', r).forEach(function (b) { b.onclick = function () { Snd.tap(); if (b.dataset.d) ch[r.dataset.k] = b.dataset.d; else delete ch[r.dataset.k]; render(); }; }); });
    $('#pv', el).onclick = function () { si = (si + SCEN.length - 1) % SCEN.length; ch = {}; render(); };
    $('#nx', el).onclick = function () { si = (si + 1) % SCEN.length; ch = {}; render(); };
    $('#clr', el).onclick = function () { ch = {}; render(); };
    $('#chk', el).onclick = function () {
      var all = true;
      $$('.frow', el).forEach(function (r) { var k = r.dataset.k, good = (ch[k] || '') === (s.a[k] || ''); if (!good) all = false; $('.mk', r).textContent = good ? '✔' : '✘'; r.className = 'frow ' + (good ? 'g' : 'b'); });
      if (all) { Snd.correct(); var key = 'fbd' + si; if (!S.done[key]) { S.done[key] = 1; addCoins(10); toast('+10 🪙'); } }
      else Snd.wrong();
      $('#fres', el).innerHTML = '<div class="fb ' + (all ? 'ok' : 'no') + '"><b>' + (all ? 'מושלם! ✔' : 'עוד לא – תקנו את השורות המסומנות ב-✘') + '</b><div>' + (all ? s.e : 'רמז: שאלו "מי נוגע בגוף?" – וכבידה יש תמיד.') + '</div>' + (all ? '<button class="btn leaf sm" id="nn">לתרחיש הבא ←</button>' : '<button class="btn ghost sm" id="sh">הראו לי את הפתרון</button>') + '</div>';
      if (all) $('#nn', el).onclick = function () { si = (si + 1) % SCEN.length; ch = {}; render(); };
      else $('#sh', el).onclick = function () { ch = Object.assign({}, s.a); render(); $('#fres', el).innerHTML = '<div class="fb ok"><div>' + s.e + '</div></div>'; };
    };
  }
  render();
} };

/* ---- 2b. spring / Hooke ---- */
var labSpring = { name: 'קפיץ (חוק הוק)', run: function (el) {
  var m = 0, k = .5, pts = [];
  function render() {
    var F = m / 1000 * G, dx = F / k, px = 10 * dx, L0 = 70, h = '';
    var svg = '<svg class="fig" viewBox="0 0 230 330" width="230" height="330"><rect x="20" y="0" width="190" height="10" fill="#7C93AE"/>';
    for (var c = 0; c <= 24; c += 2) svg += '<line x1="180" y1="' + (14 + L0 + c * 10) + '" x2="' + (c % 10 ? 188 : 196) + '" y2="' + (14 + L0 + c * 10) + '" stroke="#4E5E80"/>' + (c % 4 === 0 ? '<text x="200" y="' + (18 + L0 + c * 10) + '" font-size="10" fill="#4E5E80">' + c + '</text>' : '');
    svg += '<text x="176" y="' + (L0 + 4) + '" font-size="10" text-anchor="end" fill="#4E5E80">cm</text>';
    var len = L0 + px, n = 12, pp = '100,10 100,16';
    for (var i = 0; i < n; i++) pp += ' ' + (100 + (i % 2 ? -16 : 16)) + ',' + (16 + (i + .5) * (len - 12) / n);
    pp += ' 100,' + (10 + len);
    svg += '<polyline points="' + pp + '" fill="none" stroke="' + (k === .5 ? '#2C9A48' : '#1F2B47') + '" stroke-width="3"/>';
    svg += '<line x1="60" y1="' + (14 + L0) + '" x2="180" y2="' + (14 + L0) + '" stroke="#E5484D" stroke-dasharray="4 3"/>';
    var y = 10 + len;
    for (var j = 0; j < m / 100; j++) svg += '<rect x="78" y="' + (y + j * 16) + '" width="44" height="15" rx="3" fill="#8A97AD" stroke="#4E5E80"/><text x="100" y="' + (y + j * 16 + 11) + '" font-size="9" text-anchor="middle" fill="#fff">100g</text>';
    if (!m) svg += '<line x1="100" y1="' + y + '" x2="100" y2="' + (y + 8) + '" stroke="#555" stroke-width="3"/>';
    svg += '</svg>';
    var gp = '<svg class="fig" viewBox="0 0 220 200" width="220" height="200">' + '<line x1="30" y1="170" x2="210" y2="170" stroke="#1F2B47" stroke-width="2"/><line x1="30" y1="170" x2="30" y2="10" stroke="#1F2B47" stroke-width="2"/><text x="210" y="188" font-size="11" text-anchor="end">Δx (cm)</text><text x="34" y="14" font-size="11">F (N)</text>';
    for (var g = 1; g <= 6; g++) gp += '<line x1="26" y1="' + (170 - g * 25) + '" x2="210" y2="' + (170 - g * 25) + '" stroke="#E3ECF6"/><text x="22" y="' + (174 - g * 25) + '" font-size="10" text-anchor="end">' + g + '</text>';
    for (var q = 2; q <= 12; q += 2) gp += '<text x="' + (30 + q * 14) + '" y="184" font-size="10" text-anchor="middle">' + q + '</text>';
    pts.forEach(function (p) { gp += '<circle cx="' + (30 + p[0] * 14) + '" cy="' + (170 - p[1] * 25) + '" r="5" fill="' + (p[2] === .5 ? '#2C9A48' : '#1F2B47') + '"/>'; });
    gp += '</svg>';
    h = labHead('מה מיוחד בקפיץ?', 'תלו משקולות של 100 גרם (משקל ' + ltr('1N') + ' כל אחת) ובדקו כמה הקפיץ מתארך. כל מדידה מסומנת בגרף – רואים קו ישר? זה <b>חוק הוק</b>: ' + ltr('F = k·Δx')) +
      '<div class="fbdwrap"><div class="figbox">' + svg + '</div><div class="figbox">' + gp + '<div class="readout">משקל: <b>' + fmt(F) + ' N</b><br>התארכות: <b>' + fmt(dx) + ' cm</b><br>' + (m ? ltr('k = F/Δx = ' + fmt(F) + '/' + fmt(dx) + ' = ' + k + ' N/cm') : 'תלו משקולת…') + '</div></div></div>' +
      '<div class="nav"><button class="btn ghost sm" id="mn">− משקולת</button><button class="btn" id="pl">+ משקולת 100g</button></div>' +
      '<div class="nav"><button class="btn sm ' + (k === .5 ? 'leaf' : 'ghost') + '" id="k1">קפיץ רך (' + ltr('k=0.5') + ')</button><button class="btn sm ' + (k === 1 ? '' : 'ghost') + '" id="k2">קפיץ קשה (' + ltr('k=1') + ')</button></div>';
    el.innerHTML = h;
    $('#pl', el).onclick = function () { if (m >= 600 || (k === .5 && m >= 600)) return toast('מספיק משקולות 😅'); m += 100; Snd.tone(300 + m / 2, 0, .2, 'triangle', .2, 200 + m / 3); var F2 = m / 100, d2 = F2 / k; if (d2 <= 12) pts.push([d2, F2, k]); render(); };
    $('#mn', el).onclick = function () { if (m > 0) { m -= 100; Snd.tap(); render(); } };
    $('#k1', el).onclick = function () { k = .5; m = 0; render(); };
    $('#k2', el).onclick = function () { k = 1; m = 0; render(); };
  }
  render();
} };

/* ---- 3a. tug of war ---- */
var labTug = { name: 'משיכת חבל', run: function (el) {
  var L = [], Rt = [], x = 0, v = 0, on = false, MON_L = ['zigi', 'kiki', 'bubu', 'gogo'], MON_R = ['popi', 'toto', 'lulu', 'momo'];
  el.innerHTML = labHead('משיכת חבל', 'הוסיפו מפלצות לכל צד (כל אחת מושכת בכוח אחר) ולחצו "משכו!". החבל זז לכיוון <b>הכוח השקול</b>. נסו ליצור שיווי משקל עם 3 מפלצות!') +
    '<div class="stage tug ltrbox" id="st"><div class="team l" id="tl"></div><div class="rope" id="rp"><div class="knot"></div></div><div class="team r" id="tr"></div><div class="flag"></div><svg class="over" id="ar"></svg></div>' +
    '<div class="readout big" id="ro"></div>' +
    '<div class="addrow ltrbox"><div><small>➕ שמאל</small>' + [60, 80, 100, 150].map(function (f) { return '<button class="chip" data-s="l" data-f="' + f + '">' + f + 'N</button>'; }).join('') + '</div>' +
    '<div><small>➕ ימין</small>' + [60, 80, 100, 150].map(function (f) { return '<button class="chip" data-s="r" data-f="' + f + '">' + f + 'N</button>'; }).join('') + '</div></div>' +
    '<div class="nav"><button class="btn ghost sm" id="rs">↺ איפוס</button><button class="btn" id="go">💪 משכו!</button></div>';
  var st = $('#st', el);
  function sum(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
  function draw() {
    var tl = $('#tl', el), tr = $('#tr', el), off = x * 14;
    tl.innerHTML = L.map(function (f, i) { return '<div class="tm" data-i="' + i + '"><img src="' + mon(MON_L[i]) + '"><b>' + f + 'N</b></div>'; }).join('');
    tr.innerHTML = Rt.map(function (f, i) { return '<div class="tm" data-i="' + i + '"><img src="' + mon(MON_R[i]) + '"><b>' + f + 'N</b></div>'; }).join('');
    tl.style.transform = tr.style.transform = $('#rp', el).style.transform = 'translateX(' + off + 'px)';
    var net = sum(Rt) - sum(L), w = st.clientWidth, cx = w / 2;
    $('#ro', el).innerHTML = '<span class="ltr">ΣF = ' + sum(Rt) + ' − ' + sum(L) + ' = ' + net + 'N</span> ' + (net ? '← ' + Math.abs(net) + 'N ' + (net > 0 ? 'ימינה' : 'שמאלה') : '← שיווי משקל ⚖️');
    var ar = $('#ar', el); ar.setAttribute('viewBox', '0 0 ' + w + ' ' + st.clientHeight);
    ar.innerHTML = net ? arrow(cx + off, 26, cx + off + Math.sign(net) * (30 + Math.abs(net) / 3), 26, '#E5484D', 5, 'ΣF') : '';
    $$('.tm', tl).forEach(function (d) { d.onclick = function () { L.splice(+d.dataset.i, 1); Snd.tap(); draw(); }; });
    $$('.tm', tr).forEach(function (d) { d.onclick = function () { Rt.splice(+d.dataset.i, 1); Snd.tap(); draw(); }; });
  }
  $$('.chip', el).forEach(function (b) { b.onclick = function () { var a = b.dataset.s === 'l' ? L : Rt; if (a.length >= 4) return toast('עד 4 בכל צד'); a.push(+b.dataset.f); Snd.coin(); draw(); }; });
  $('#rs', el).onclick = function () { L = []; Rt = []; x = v = 0; on = false; draw(); };
  $('#go', el).onclick = function () {
    x = v = 0; on = true; Snd.whoosh();
    if (L.length + Rt.length > 2 && sum(L) === sum(Rt) && L.length && Rt.length) { var key = 'tug'; if (!S.done[key]) { S.done[key] = 1; addCoins(10); toast('שיווי משקל! +10 🪙'); } }
  };
  draw();
  return loop(function (dt) {
    if (!on) return;
    var net = sum(Rt) - sum(L), mass = 40 * Math.max(1, L.length + Rt.length);
    v += net / mass * dt * 3; x += v * dt;
    if (Math.abs(x) > 9) { x = Math.sign(x) * 9; on = false; Snd.win(); toast('🏆 הצד ה' + (x > 0 ? 'ימני' : 'שמאלי') + ' ניצח!'); }
    draw();
  });
} };

/* ---- 3b. parallelogram ---- */
var labPara = { name: 'כלל המקבילית', run: function (el) {
  el.innerHTML = labHead('כלל המקבילית', 'שני כוחות פועלים מאותה נקודה. שנו את הגדלים ואת הזווית ביניהם – וראו איך משתנה <b>הכוח השקול</b> (האלכסון האדום).') +
    '<div class="figbox" id="pf"></div><div class="readout big" id="ro"></div>' +
    '<div class="ctrl"><label>' + ltr('F₁') + ' = <b id="l1">6</b>N<input type="range" id="a" min="0" max="10" value="6"></label><label>' + ltr('F₂') + ' = <b id="l2">8</b>N<input type="range" id="b" min="0" max="10" value="8"></label>' +
    '<label>זווית בין הכוחות: <b id="l3">90</b>°<input type="range" id="th" min="0" max="180" step="15" value="90"></label></div>';
  function draw() {
    var a = +$('#a', el).value, b = +$('#b', el).value, th = +$('#th', el).value * Math.PI / 180;
    $('#l1', el).textContent = a; $('#l2', el).textContent = b; $('#l3', el).textContent = $('#th', el).value;
    var sc = 15, ox = 170, oy = 170, ax = ox + a * sc, ay = oy, bx = ox + b * sc * Math.cos(th), by = oy - b * sc * Math.sin(th), rx = ax + bx - ox, ry = ay + by - oy;
    var s = '<svg class="fig" viewBox="0 0 360 200" width="360" height="200"><polygon points="' + ox + ',' + oy + ' ' + ax + ',' + ay + ' ' + rx + ',' + ry + ' ' + bx + ',' + by + '" fill="#F3ECFF" stroke="#C9B6EE" stroke-dasharray="5 4"/>';
    if (a) s += arrow(ox, oy, ax, ay, '#2F7FEA', 4, 'F₁');
    if (b) s += arrow(ox, oy, bx, by, '#2C9A48', 4, 'F₂');
    var Rm = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(th));
    if (Rm > .05) s += arrow(ox, oy, rx, ry, '#E5484D', 5, 'ΣF');
    $('#pf', el).innerHTML = s + '<circle cx="' + ox + '" cy="' + oy + '" r="4"/></svg>';
    var deg = +$('#th', el).value, note = deg === 0 ? ' – אותו כיוון: מחברים!' : deg === 180 ? ' – כיוונים מנוגדים: מחסירים!' : deg === 90 ? ' – ניצבים: ' + ltr('√(F₁² + F₂²)') : '';
    $('#ro', el).innerHTML = 'ΣF = <b class="ltr">' + fmt(Rm) + ' N</b>' + note;
  }
  $$('input', el).forEach(function (i) { i.oninput = draw; }); draw();
} };

/* ---- 4a. puck & friction (inertia) ---- */
var SURF = [{ n: 'שטיח', mu: .35, bg: '#C98B6B' }, { n: 'עץ', mu: .15, bg: '#D9B07A' }, { n: 'קרח', mu: .03, bg: '#CFEFFF' }, { n: 'בלי חיכוך 🌌', mu: 0, bg: '#1E2747' }];
var labPuck = { name: 'הדיסקית וגלילאו', run: function (el) {
  var si = 1, x = 1, v = 0, push = false, t = 0, hist = [], run = false, v0 = 4;
  el.innerHTML = labHead('ניסוי גלילאו', 'בחרו משטח ותנו לדיסקית מכה. מה קורה כשהחיכוך קטן יותר? ומה קורה <b>בלי חיכוך בכלל</b>? נסו גם "יד שדוחפת" – כוח שמאזן בדיוק את החיכוך.') +
    '<div class="surfs">' + SURF.map(function (s, i) { return '<button class="chip ' + (i === si ? 'on' : '') + '" data-i="' + i + '">' + s.n + '</button>'; }).join('') + '</div>' +
    '<div class="stage track ltrbox" id="st"><div class="puck" id="pk"><img src="' + mon('toto') + '"></div><svg class="over" id="ar"></svg></div>' +
    '<div class="ctrl"><label>עוצמת המכה (מהירות התחלתית): <b id="lv">4</b> m/s<input type="range" id="sv" min="1" max="8" value="4"></label><label class="cb"><input type="checkbox" id="ph"> יד שדוחפת כל הזמן בכוח השווה לחיכוך</label></div>' +
    '<div class="nav"><button class="btn ghost sm" id="rs">↺ איפוס</button><button class="btn" id="go">🏒 מכה!</button></div><div class="readout" id="ro"></div><div class="figbox" id="gr"></div>';
  var st = $('#st', el), pk = $('#pk', el), ar = $('#ar', el);
  function setS(i) { si = i; st.style.background = SURF[i].bg; $$('.surfs .chip', el).forEach(function (b, j) { b.classList.toggle('on', j === i); }); }
  $$('.surfs .chip', el).forEach(function (b) { b.onclick = function () { Snd.tap(); setS(+b.dataset.i); reset(); }; });
  $('#sv', el).oninput = function () { v0 = +this.value; $('#lv', el).textContent = v0; };
  $('#ph', el).onchange = function () { push = this.checked; };
  function reset() { x = 1; v = 0; t = 0; hist = [[0, 0]]; run = false; draw(); }
  $('#rs', el).onclick = reset;
  $('#go', el).onclick = function () { reset(); v = v0; run = true; Snd.thud(); Snd.whoosh(); };
  function draw() {
    var W = st.clientWidth, H = st.clientHeight, px = x / 20 * (W - 50);
    pk.style.left = px + 'px';
    ar.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var s = '', cy = H / 2 + 6, cx = px + 25, mu = SURF[si].mu;
    if (v > 0 && mu > 0) s += arrow(cx - 26, cy + 14, cx - 26 - 20 - mu * 120, cy + 14, '#D9820B', 4, 'f');
    if (v > 0 && push && mu > 0) s += arrow(cx + 26, cy - 14, cx + 26 + 20 + mu * 120, cy - 14, '#1F2B47', 4, 'F');
    ar.innerHTML = s;
    var net = v > 0 && !push && mu > 0;
    $('#ro', el).innerHTML = 'זמן: <b>' + t.toFixed(1) + 's</b> · מהירות: <b>' + v.toFixed(2) + ' m/s</b> · ' + (v > 0 ? (net ? 'כוח שקול נגד התנועה ← הדיסקית <b>מאטה</b>' : 'כוח שקול <b>אפס</b> ← מהירות <b>קבועה</b> (התמדה!)') : (t > 0 ? 'נעצרה.' : 'מוכנה'));
    $('#gr', el).innerHTML = graph({ k: 'v', tmax: 12, ymin: 0, ymax: 8, W: 340, H: 170, lines: [{ pts: hist.length > 1 ? hist : [[0, 0]], c: '#2F7FEA' }] });
  }
  setTimeout(function () { setS(si); reset(); }, 30);
  var acc = 0;
  return loop(function (dt) {
    if (!run) return;
    var mu = SURF[si].mu;
    if (!push) v = Math.max(0, v - mu * G * dt);
    x += v * dt; t += dt; if (x > 20) x -= 20;
    if (t <= 12) hist.push([t, v]);
    if (v <= 0 || t > 12) run = false;
    acc += dt; if (acc > .05 || !run) { acc = 0; draw(); }
  });
} };

/* ---- 4b. the bus ---- */
var labBus = { name: 'האוטובוס', run: function (el) {
  var v = 0, a = 0, off = 0, tilt = 0;
  el.innerHTML = labHead('התמדה באוטובוס', 'נהגו באוטובוס וצפו בנוסע. מה קורה לו כשהאוטובוס מאיץ? בולם? נוסע במהירות קבועה?') +
    '<div class="stage bus ltrbox" id="st"><div class="road" id="rd"></div><div class="busbody"><div class="win"></div><img id="pas" src="' + mon(S.buddy || 'shushi') + '"></div></div>' +
    '<div class="nav"><button class="btn berry" id="br">🛑 בלימה</button><button class="btn leaf" id="ga">⛽ גז</button></div><div class="readout" id="ro"></div>';
  var pas = $('#pas', el), rd = $('#rd', el), mode = 0;
  function hold(b, m) { b.onpointerdown = function () { mode = m; }; b.onpointerup = b.onpointerleave = function () { mode = 0; }; }
  hold($('#ga', el), 1); hold($('#br', el), -1);
  return loop(function (dt) {
    a = mode === 1 ? 4 : mode === -1 && v > 0 ? -8 : 0;
    v = Math.max(0, Math.min(20, v + a * dt)); if (v === 0 && a < 0) a = 0;
    off = (off + v * dt * 30) % 80; rd.style.backgroundPosition = (-off) + 'px 0';
    var target = -a * 3; tilt += (target - tilt) * Math.min(1, dt * 6); pas.style.transform = 'rotate(' + tilt + 'deg)';
    $('#ro', el).innerHTML = 'מהירות: <b>' + v.toFixed(1) + ' m/s</b> · ' + (a > 0 ? 'האוטובוס <b>מאיץ</b> ← הנוסע "נשאר מאחור" ונוטה <b>אחורה</b>' : a < 0 ? 'האוטובוס <b>בולם</b> ← הנוסע ממשיך לנוע ונוטה <b>קדימה</b>' : v > 0 ? 'מהירות <b>קבועה</b> ← הנוסע עומד ישר, כאילו האוטובוס עומד' : 'עומדים בתחנה');
  });
} };

/* ---- 5/6. drive the car: live x-t and v-t ---- */
function carLab(kind) { return { name: kind === 'x' ? 'נהגו במכונית' : 'נהגו במכונית', run: function (el) {
  var x = 2, v = 0, t = 0, run = false, hist = [], target = null, TM = 12;
  el.innerHTML = labHead('נהגו במכונית 🚗', 'קבעו מהירות עם המחוון (גם שלילית = נסיעה לאחור) ולחצו "סע". הגרפים נבנים בזמן אמת. <b>אתגר:</b> נסו לצייר בדיוק את הגרף המקווקו!') +
    '<div class="stage road2 ltrbox" id="st"><div class="ruler" id="ru"></div><img id="car" class="car" src="' + IMG.car + '"></div>' +
    '<div class="ctrl"><label>מהירות: <b id="lv" class="ltr">0</b> m/s<input type="range" id="sv" min="-4" max="4" step="1" value="0"></label></div>' +
    '<div class="nav"><button class="btn ghost sm" id="rs">↺ איפוס</button><button class="btn sun sm" id="ch">🎯 אתגר</button><button class="btn" id="go">▶ סע</button></div>' +
    '<div class="readout" id="ro"></div><div class="figrow" id="gr"></div>';
  var st = $('#st', el), car = $('#car', el), sv = $('#sv', el);
  var ru = ''; for (var i = 0; i <= 20; i += 2) ru += '<span style="left:' + (i / 20 * 100) + '%">' + i + '</span>'; $('#ru', el).innerHTML = ru;
  sv.oninput = function () { v = +sv.value; $('#lv', el).textContent = v; Snd.tone(400 + v * 40, 0, .06, 'triangle', .08); };
  function tgtVal(tt) { var r = null; target.seg.forEach(function (s) { if (tt >= s.t0 && tt <= s.t1) r = kind === 'x' ? s.x0 + s.v * (tt - s.t0) : s.v; }); return r; }
  function reset() { x = target ? target.seg[0].x0 : 2; t = 0; run = false; hist = [[0, x, v]]; $('#go', el).textContent = '▶ סע'; draw(); }
  $('#rs', el).onclick = function () { target = null; TM = 12; v = 0; sv.value = 0; $('#lv', el).textContent = 0; reset(); };
  $('#ch', el).onclick = function () { target = genXT(3); TM = target.pts[target.pts.length - 1][0]; v = 0; sv.value = 0; $('#lv', el).textContent = 0; reset(); toast('שחזרו את הקו המקווקו בגרף ה' + (kind === 'x' ? 'מיקום' : 'מהירות') + '!'); };
  $('#go', el).onclick = function () { if (t >= TM) reset(); run = !run; this.textContent = run ? '⏸ עצור' : '▶ סע'; Snd.tap(); };
  function draw() {
    var W = st.clientWidth; car.style.left = (x / 20 * (W - 40) - 13) + 'px'; car.style.transform = 'rotate(' + (v < 0 ? -90 : 90) + 'deg)';
    var xs = hist.map(function (h) { return [h[0], h[1]]; }), vs = hist.map(function (h) { return [h[0], h[2]]; });
    var lx = [{ pts: xs, c: '#E5484D' }], lv = [{ pts: vs, c: '#2F7FEA' }];
    if (target) { if (kind === 'x') lx.unshift({ pts: target.pts, c: '#8A4FD8', dash: 1, w: 6 }); else lv.unshift({ pts: vtFromSeg(target.seg), c: '#8A4FD8', dash: 1, w: 6 }); }
    $('#gr', el).innerHTML = graph({ k: 'x', tmax: TM, ymin: 0, ymax: 20, W: 300, H: 190, lines: lx }) + graph({ k: 'v', tmax: TM, ymin: -4, ymax: 4, W: 300, H: 190, lines: lv });
    if (kind === 'v') $('#gr', el).insertBefore($('#gr', el).lastChild, $('#gr', el).firstChild);
    $('#ro', el).innerHTML = 'זמן: <b>' + t.toFixed(1) + 's</b> · מיקום: <b>' + x.toFixed(1) + 'm</b> · מהירות: <b class="ltr">' + v + ' m/s</b>';
  }
  function finish() {
    run = false; $('#go', el).textContent = '↻ שוב';
    if (!target) return;
    var err = 0, n = 0; hist.forEach(function (h) { var g = tgtVal(h[0]); if (g != null) { err += Math.abs((kind === 'x' ? h[1] : h[2]) - g); n++; } });
    err /= Math.max(1, n); var sc = Math.max(0, Math.round(100 - err * (kind === 'x' ? 12 : 35))), stn = sc >= 85 ? 3 : sc >= 65 ? 2 : sc >= 40 ? 1 : 0;
    $('#ro', el).innerHTML = 'דיוק: <b>' + sc + '%</b> ' + starsHTML(stn, 22) + (stn === 3 ? ' – נהג/ת מקצוען/ית! 🏁' : ' – טיפ: שנו את המהירות בדיוק בזמנים שבהם הקו המקווקו מתעקם.');
    if (stn) { Snd.win(); addCoins(stn * 5); if (stn === 3) confetti(); } else Snd.lose();
  }
  setTimeout(reset, 30);
  var acc = 0;
  return loop(function (dt) {
    if (!run) return;
    t = Math.min(TM, t + dt); x += v * dt;
    if (x < 0 || x > 20) { x = Math.max(0, Math.min(20, x)); if (v) { Snd.thud(); v = 0; sv.value = 0; $('#lv', el).textContent = 0; } }
    hist.push([t, x, v]);
    acc += dt; if (acc > .08) { acc = 0; draw(); }
    if (t >= TM) { draw(); finish(); }
  });
} }; }

/* ---- gravity: jumping on other worlds ---- */
var labWorlds = { name: 'קופצים בעולמות', run: function (el) {
  var wi = 0, m = 50, y = 0, vy = 0, air = false, gone = false, PXM = 30, V0 = 3;
  el.innerHTML = labHead('מסה ומשקל בעולמות אחרים 🚀', 'בחרו לאן לטוס, קבעו את המסה ולחצו "קפיצה". שימו לב: <b>המסה לא משתנה</b> אף פעם – רק <b>המשקל</b> (כוח הכבידה). ומה מראה המשקל בזמן שאתם באוויר?') +
    '<div class="surfs">' + WORLDS.map(function (w, i) { return '<button class="chip" data-i="' + i + '">' + w.e + ' ' + w.n + '</button>'; }).join('') + '</div>' +
    '<div class="stage world ltrbox" id="st"><div class="wground" id="wg"></div><div class="wscale" id="sc"><span id="sd">0 N</span></div><img id="wb" src="' + mon(S.buddy || 'shushi') + '"><svg class="over" id="ar"></svg><div class="wnote" id="wn"></div></div>' +
    '<div class="ctrl"><label>מסה: <b id="lm">50</b> kg<input type="range" id="sm" min="10" max="120" step="5" value="50"></label></div>' +
    '<div class="nav"><button class="btn ghost sm" id="rs">↺ חזרה לקרקע</button><button class="btn" id="go">⬆️ קפיצה!</button></div>' +
    '<div class="readout" id="ro"></div><div class="wbars" id="bars"></div>';
  var st = $('#st', el), wb = $('#wb', el), ar = $('#ar', el);
  function W() { return WORLDS[wi]; }
  function setW(i) {
    wi = i; y = 0; vy = 0; air = false; gone = false; var w = W();
    st.style.background = w.sky; $('#wg', el).style.background = w.ground || 'transparent'; $('#wg', el).style.display = w.ground ? '' : 'none';
    $$('.surfs .chip', el).forEach(function (b, j) { b.classList.toggle('on', j === i); });
    $('#wn', el).innerHTML = w.e + ' ' + w.note;
    draw(); bars();
  }
  function base() { return W().ground ? 50 : 90; }
  function draw() {
    var w = W(), H = st.clientHeight, Wd = st.clientWidth, b = base();
    $('#sc', el).style.bottom = b + 'px';
    wb.style.bottom = (b + 22 + y * PXM) + 'px';
    var weight = m * w.g, press = air || !w.g ? 0 : weight;
    $('#sd', el).textContent = fmt(press) + ' N';
    ar.setAttribute('viewBox', '0 0 ' + Wd + ' ' + H);
    var cy = H - (b + 22 + y * PXM) - 40, cx = Wd / 2 + 60;
    ar.innerHTML = w.g ? arrow(cx, cy, cx, cy + 12 + Math.min(130, w.g * 5), '#E5484D', 5, 'W') : '';
    var h = w.g ? V0 * V0 / (2 * w.g) : 0;
    $('#ro', el).innerHTML = 'מסה: <b>' + m + ' kg</b> (בכל מקום!) · ' + ltr('g = ' + w.g + ' N/kg') + '<br>משקל: <b class="ltr">W = m·g = ' + m + '·' + w.g + ' = ' + fmt(weight) + ' N</b>' +
      '<br>משקל אמבטיה (מכויל לכדור הארץ) יציג: <b>' + fmt(weight / 10) + ' "ק"ג"</b>' +
      '<br>גובה קפיצה (באותו כוח רגליים): <b>' + (w.g ? fmt(h) + ' m' : 'אינסופי – בלי כבידה אין מה שיחזיר אותך!') + '</b>';
  }
  function bars() {
    var mx = m * 25, h = '<div class="wbt">המשקל של ' + m + 'kg בכל עולם:</div>';
    WORLDS.forEach(function (w, i) { var v = m * w.g; h += '<div class="wbar ' + (i === wi ? 'on' : '') + '"><span>' + w.e + ' ' + w.n + '</span><i style="width:' + Math.max(1, v / mx * 100) + '%"></i><b class="ltr">' + fmt(v) + ' N</b></div>'; });
    $('#bars', el).innerHTML = h;
  }
  $$('.surfs .chip', el).forEach(function (b) { b.onclick = function () { Snd.whoosh(); setW(+b.dataset.i); }; });
  $('#sm', el).oninput = function () { m = +this.value; $('#lm', el).textContent = m; draw(); bars(); };
  $('#rs', el).onclick = function () { setW(wi); };
  $('#go', el).onclick = function () {
    if (air || gone) return; air = true; vy = V0; Snd.tone(300, 0, .3, 'triangle', .2, 900);
    if (!W().g) setTimeout(function () { if (gone || air) toast('בלי כבידה – הוא ממשיך לעלות במהירות קבועה (התמדה!) 🚀'); }, 1200);
  };
  setTimeout(function () { setW(0); }, 30);
  return loop(function (dt) {
    if (!air) return;
    var g = W().g; vy -= g * dt; y += vy * dt;
    if (g && y <= 0) { y = 0; vy = 0; air = false; Snd.thud(); }
    if (!g && y * PXM > st.clientHeight) { air = false; gone = true; }
    draw();
  });
} };

/* ---- Newton's second law: cart with adjustable force, mass, friction ---- */
var labCart = { name: 'עגלה ומנוע', run: function (el) {
  var F = 20, m = 5, f = 0, t = 0, x = 0, v = 0, run = false, hist = [], runs = [], TM = 4, COLS = ['#2F7FEA', '#E5484D', '#2C9A48', '#8A4FD8'];
  el.innerHTML = labHead('עגלה ומנוע 🛒', 'קבעו כוח, מסה וחיכוך ולחצו "סע". כל ניסוי נשמר בגרף מהירות–זמן – <b>השיפוע הוא התאוצה</b>. נסו: הכפילו את הכוח. ואחר כך הכפילו את המסה. מה קורה לשיפוע?') +
    '<div class="stage track ltrbox" id="st" style="background:#D9E4EE"><div class="cart" id="ct"><img src="' + mon('gogo') + '"><i></i><i></i></div><svg class="over" id="ar"></svg></div>' +
    '<div class="ctrl"><label>כוח המנוע: <b id="lF">20</b> N<input type="range" id="sF" min="0" max="60" step="5" value="20"></label>' +
    '<label>מסה: <b id="lm">5</b> kg<input type="range" id="sm" min="1" max="20" step="1" value="5"></label>' +
    '<label>כוח חיכוך: <b id="lf">0</b> N<input type="range" id="sf" min="0" max="30" step="5" value="0"></label></div>' +
    '<div class="readout big" id="calc"></div>' +
    '<div class="nav"><button class="btn ghost sm" id="rs">🗑️ ניקוי הגרף</button><button class="btn" id="go">▶ סע</button></div>' +
    '<div class="readout" id="ro"></div><div class="figbox" id="gr"></div><div class="legend" id="lg"></div>';
  var st = $('#st', el), ct = $('#ct', el), ar = $('#ar', el);
  function acc() { return F > f ? (F - f) / m : 0; }
  function calc() {
    var net = F > f ? F - f : 0;
    $('#calc', el).innerHTML = F > f ? '<span class="ltr">ΣF = ' + F + ' − ' + f + ' = ' + net + 'N</span> ← <span class="ltr">a = ΣF/m = ' + net + '/' + m + ' = ' + fmt(acc()) + ' m/s²</span>'
      : 'הכוח לא גדול מהחיכוך ← העגלה לא זזה (' + ltr('ΣF = 0, a = 0') + ')';
  }
  function draw() {
    var W = st.clientWidth, H = st.clientHeight, px = ((x % 20) / 20) * (W - 90);
    ct.style.left = px + 'px';
    ar.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var s = '', cy = 70;
    if (F) s += arrow(px + 85, cy, px + 90 + F * 1.6, cy, '#1F2B47', 4, 'F');
    if (f && (v > 0 || F > 0)) s += arrow(px + 5, cy + 14, px - f * 1.6, cy + 14, '#D9820B', 4, 'f');
    ar.innerHTML = s;
    var all = runs.concat(hist.length > 1 ? [{ pts: hist, c: COLS[runs.length % COLS.length] }] : []), ymax = 10;
    all.forEach(function (r) { r.pts.forEach(function (p) { ymax = Math.max(ymax, Math.ceil(p[1] / 5) * 5); }); });
    $('#gr', el).innerHTML = graph({ k: 'v', tmax: TM, ymin: 0, ymax: ymax, W: 340, H: 200, lines: all.length ? all : [{ pts: [[0, 0]] }] });
    $('#ro', el).innerHTML = 'זמן: <b>' + t.toFixed(1) + 's</b> · מהירות: <b>' + v.toFixed(1) + ' m/s</b>';
  }
  function legend() { $('#lg', el).innerHTML = runs.map(function (r) { return '<span><i style="background:' + r.c + '"></i>' + r.lab + '</span>'; }).join(''); }
  [['sF', 'lF', function (v2) { F = v2; }], ['sm', 'lm', function (v2) { m = v2; }], ['sf', 'lf', function (v2) { f = v2; }]].forEach(function (c) {
    $('#' + c[0], el).oninput = function () { if (run) return; c[2](+this.value); $('#' + c[1], el).textContent = this.value; calc(); draw(); };
  });
  $('#rs', el).onclick = function () { runs = []; hist = []; t = x = v = 0; run = false; legend(); draw(); };
  $('#go', el).onclick = function () {
    if (run) return; t = x = v = 0; hist = [[0, 0]]; run = true; Snd.whoosh();
    if (!acc()) toast('הכוח לא מנצח את החיכוך – העגלה לא תזוז');
  };
  calc(); setTimeout(draw, 30);
  var tick = 0;
  return loop(function (dt) {
    if (!run) return;
    var a = acc(); t = Math.min(TM, t + dt); v += a * dt; x += v * dt; hist.push([t, v]);
    tick += dt; if (tick > .06) { tick = 0; draw(); }
    if (t >= TM) {
      run = false; if (runs.length >= 4) runs.shift();
      runs.push({ pts: hist, c: COLS[runs.length % COLS.length], lab: 'F=' + F + 'N, m=' + m + 'kg, f=' + f + 'N → a=' + fmt(a) });
      hist = []; legend(); draw(); Snd.coin();
    }
  });
} };

/* ---------------- formula machine ---------------- */
function drillScreen() {
  S.drill = S.drill || {};
  var h = topbar('🧮 מכונת נוסחאות', true) + '<div class="wrap"><p class="li">בחרו נוסחה ותקבלו 10 שאלות חישוב – כל סבב עם מספרים חדשים ועם כל סוגי השאלות (גם "הפוכות": מוצאים מסה, קבוע, תאוצה…).</p>';
  DRILLS.forEach(function (d) {
    h += '<div class="dcard" style="--c:' + d.col + '"><div class="df">' + ltr(d.f) + '</div><div class="dn">' + d.n + (S.drill[d.id] != null ? ' · שיא: ' + S.drill[d.id] + '%' : '') + '</div><table class="tbl dv">' +
      d.v.map(function (r) { return '<tr><td><b>' + ltr(r[0]) + '</b></td><td>' + r[1] + '</td><td>' + ltr(r[2]) + '</td></tr>'; }).join('') + '</table>' +
      '<button class="btn sm" data-d="' + d.id + '" style="background:' + d.col + ';box-shadow:0 4px 0 rgba(0,0,0,.25)">תרגול 10 שאלות ←</button></div>';
  });
  h += '<button class="mode m4 all" data-d="all"><b>🎲 הכל מעורבב</b><span>שאלות משלוש הנוסחאות יחד' + (S.drill.all != null ? ' · שיא: ' + S.drill.all + '%' : '') + '</span></button>' +
    '<p class="tip">💡 טריק: כל נוסחה אפשר "להפוך". ב-' + ltr('F = k·Δx') + ': מחפשים ' + ltr('k') + '? ' + ltr('k = F/Δx') + '. מחפשים ' + ltr('Δx') + '? ' + ltr('Δx = F/k') + '. ותמיד בודקים יחידות: גרם ← ק"ג, ס"מ ← מטר אם צריך.</p></div>';
  show(h, function () {
    bindTop(home);
    $$('[data-d]').forEach(function (b) { b.onclick = function () { Snd.tap(); startQuiz('drill', b.dataset.d); }; });
  });
}

/* ---------------- physicist cards collection ---------------- */
function cardsScreen() {
  var own = Object.keys(S.cards).length;
  var h = topbar('אוסף הפיזיקאים', true) + '<div class="wrap"><p class="li">כל קלף מספר על מדען אמיתי: מה גילה, ועובדה מפתיעה אחת. קונים במטבעות שמרוויחים מתשובות נכונות ומהמעבדות.</p>' +
    '<div class="prog"><span>🃏 ' + own + ' / ' + CARDS.length + '</span><div class="bar"><i style="width:' + own / CARDS.length * 100 + '%"></i></div></div><div class="cgrid">';
  CARDS.forEach(function (c) {
    var rr = RARITY[c.r];
    if (S.cards[c.id]) {
      h += '<div class="pcard" id="c_' + c.id + '"><div class="ph" style="background:' + rr.c + '"><span class="pic">' + c.ic + '</span><div><b>' + c.n + '</b><small>' + c.y + ' · ' + rr.n + '</small></div></div>' +
        '<div class="pb"><p>' + c.who + '</p><p class="pd"><b>🔍 הגילוי:</b> ' + c.d + '</p><p class="pw"><b>🤯 הידעת?</b> ' + c.w + '</p></div></div>';
    } else {
      var miss = c.p - S.coins;
      h += '<div class="pcard locked"><div class="ph" style="background:' + rr.c + '"><span class="pic">' + c.ic + '</span><div><b>???</b><small>' + rr.n + ' · ' + c.y + '</small></div></div>' +
        '<div class="pb lockb"><div class="q">?</div><button class="btn sun sm buy" data-id="' + c.id + '" ' + (miss > 0 ? 'disabled' : '') + '><img src="' + IMG.coin + '" alt=""> ' + c.p + '</button>' + (miss > 0 ? '<small>חסרים עוד ' + miss + ' מטבעות</small>' : '<small>אפשר לקנות!</small>') + '</div></div>';
    }
  });
  h += '</div>' + (own === CARDS.length ? '<p class="msg" style="text-align:center">🏆 אספת את כל הפיזיקאים! אתה בחברה טובה.</p>' : '') + '</div>';
  show(h, function () {
    bindTop(home);
    $$('.buy').forEach(function (b) { b.onclick = function () {
      var c = CARDS.filter(function (x) { return x.id === b.dataset.id; })[0];
      if (S.coins < c.p || S.cards[c.id]) return;
      S.coins -= c.p; S.cards[c.id] = 1; save();
      Snd.win(); Snd.sparkle(.2, 12, .8);
      cardsScreen();
      var el = $('#c_' + c.id); if (el) { el.classList.add('flip'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      if (Object.keys(S.cards).length === CARDS.length) confetti(); else toast('קלף חדש: ' + c.n + '!');
    }; });
  });
}

var LABS = { inter: [labSkaters], forces: [labFBD, labSpring], grav: [labWorlds], net: [labTug, labPara], newton: [labPuck, labBus], newton2: [labCart], xt: [carLab('x')], vt: [carLab('v')] };

/* ---------------- boot ---------------- */
window.addEventListener('DOMContentLoaded', function () {
  root = document.getElementById('app');
  if (S.buddy) home(); else startScreen();
});
