/* =========================================================
   App: state, sound, screens, quiz engine (engine shared with Physics/8thGrade)
   ========================================================= */
var KEY = 'sci8_v1';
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
  return '<div class="top">' + (back ? '<button class="iconbtn" data-back aria-label="חזרה">➜</button>' : '<span class="logo">⚗️</span>') +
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
  var h = '<div class="start"><h1>מדעים בכיף ⚗️</h1><p class="sub">אטומים, יסודות והטבלה המחזורית · כיתה ח׳</p><p>בחרו חבר שילווה אתכם במסע:</p><div class="buddies">';
  BUDDIES.forEach(function (k) { h += '<button class="buddy" data-k="' + k + '"><img src="' + mon(k) + '" alt=""><span>' + MONS[k].name + '</span></button>'; });
  show(h + '</div></div>', function () {
    $$('.buddy').forEach(function (b) { b.onclick = function () { Snd.init(); Snd.correct(); S.buddy = b.dataset.k; save(); if (S.music) Music.start(); home(); }; });
  });
}

/* ---------------- home ---------------- */
var LINES = ['יאללה, נפרק את המבחן הזה! 💪', 'טיפ: קודם "לומדים", אחר כך "מעבדה", ואז "מתרגלים".', 'טור עומד, שורה שוכבת. משפחה = טור!', 'סוג אחד של אטומים = יסוד. שני סוגים = תרכובת.', 'מימן בטור 1, אבל הוא לא מתכת אלקלית!', 'מספר אטומי = מספר הפרוטונים.', 'כל תשובה נכונה = מטבעות 🪙', 'סימול: אות ראשונה גדולה, שנייה קטנה.', 'בשאלות אוריינות התשובה בדרך כלל כבר בקטע 🔍', 'אספו מטבעות וקנו קלפי מדענים 🃏'];
function home() {
  var tot = 0; TOPICS.forEach(function (t) { tot += S.stars[t.id] || 0; });
  var h = topbar('מדעים בכיף') + '<div class="wrap"><div class="hero"><img class="bob" src="' + mon(S.buddy || 'shushi') + '" alt=""><div class="bubble">' + P(LINES) + '</div></div>';
  h += '<div class="prog"><span>⭐ ' + tot + ' / ' + TOPICS.length * 3 + '</span><div class="bar"><i style="width:' + (tot / (TOPICS.length * 3) * 100) + '%"></i></div></div><div class="grid">';
  TOPICS.forEach(function (t, i) {
    var st = S.stars[t.id] || 0;
    h += '<button class="tcard" data-t="' + t.id + '" style="--c:' + t.col + '"><img class="tm ' + (st >= 2 ? '' : 'gray') + '" src="' + mon(t.mon) + '" alt=""><div class="tn">' + (i + 1) + '. ' + (t.short || t.title) + '</div><div class="tch">' + t.ch + '</div><div class="ts">' + starsHTML(st, 18) + '</div></button>';
  });
  h += '</div><div class="modes"><button class="mode m1" id="goCh"><b>🔥 אתגר הישרדות</b><span>שאלות מכל הנושאים · 3 לבבות · שיא: ' + (S.best || 0) + '</span></button>' +
    '<button class="mode m2" id="goEx"><b>📝 מבחן לדוגמה</b><span>20 שאלות · ציון בסוף' + (S.exam != null ? ' · ציון אחרון: ' + S.exam : '') + '</span></button>' +
    '<button class="mode m4" id="goPT"><b>🔬 הטבלה המחזורית</b><span>טבלה מלאה: לוחצים על יסוד ומגלים עליו הכול</span></button>' +
    '<button class="mode m5" id="goDrill"><b>⚡ אימון ממוקד</b><span>סימולים · שורה וטור · מספר אטומי · משפחות</span></button>' +
    '<button class="mode m3" id="goCards"><b>🃏 אוסף המדענים</b><span>קנו קלפים במטבעות וגלו סיפורים מעניינים · ' + Object.keys(S.cards).length + ' / ' + CARDS.length + '</span></button></div>' +
    '<p class="foot">מפלצות אפורות מתעוררות כשמשיגים ⭐⭐ בנושא · <a href="#" id="reset">איפוס התקדמות</a> · <a href="#" id="chg">החלפת חבר</a></p></div>';
  show(h, function () {
    bindTop();
    $$('.tcard').forEach(function (b) { b.onclick = function () { Snd.tap(); topicScreen(b.dataset.t, 'learn'); }; });
    $('#goCh').onclick = function () { Snd.tap(); startQuiz('challenge'); };
    $('#goEx').onclick = function () { Snd.tap(); startQuiz('exam'); };
    $('#goCards').onclick = function () { Snd.tap(); cardsScreen(); };
    $('#goPT').onclick = function () { Snd.tap(); openTable(); };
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
function litQs(g) { return g.qs.map(function (q) { q = Object.assign({}, q); q.topic = 'lit'; q.lit = g; return q; }); }
function litPick(n) { // texts seen least recently come first
  var r = S.lit = S.lit || [], a = SH(LIT).sort(function (x, y) { return r.indexOf(x.id) - r.indexOf(y.id); }).slice(0, n);
  a.forEach(function (g) { S.lit = S.lit.filter(function (i) { return i !== g.id; }).concat([g.id]); }); save(); return a;
}
function mkQ(t) { // one question from a topic: generator, bank or text
  if (t.groups) return P(litQs(P(t.groups)));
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
function buildSet(t, n) { if (t.groups) { var o = []; litPick(2).forEach(function (g) { o = o.concat(litQs(g)); }); return o; } var r = SH(pickFrom(t, n, .5, {})); save(); return r; }
function examSet() { // 16 questions from the material (at least 2 per topic) + one literacy text with 4 questions
  var seen = {}, out = [], ts = TOPICS.filter(function (t) { return !t.groups; }), extra = SH(ts).slice(0, Math.max(0, 16 - 2 * ts.length));
  ts.forEach(function (t) { out = out.concat(pickFrom(t, 2 + (extra.indexOf(t) >= 0 ? 1 : 0), .5, seen)); });
  save(); var L = litQs(litPick(1)[0]), drop = R(0, L.length - 1);
  return SH(out).concat(L.filter(function (q, i) { return i !== drop; }));
}
function buildDrill(id, n) { // drill: cycle through the topic's generators so every question type shows up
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
  if (mode === 'exam') qs = examSet();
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
  var t = topicById(q.topic), title = Q.mode === 'topic' ? t.title : Q.mode === 'exam' ? 'מבחן לדוגמה' : Q.mode === 'drill' ? '⚡ אימון ממוקד' : 'אתגר הישרדות';
  var hud = '';
  if (Q.mode === 'challenge') { hud = '<div class="hud"><span class="lives">' + '❤️'.repeat(Q.lives) + '<span class="dead">' + '🤍'.repeat(3 - Q.lives) + '</span></span><span>ניקוד: <b>' + Q.score + '</b></span>' + (Q.streak >= 3 ? '<span class="combo">🔥 x' + (1 + Math.floor(Q.streak / 3)) + '</span>' : '') + '</div>'; }
  else hud = '<div class="qbar"><i style="width:' + (Q.i / Q.qs.length * 100) + '%"></i></div><div class="qn">שאלה ' + (Q.i + 1) + ' מתוך ' + Q.qs.length + (Q.mode === 'exam' ? ' · ' + t.title : '') + (Q.mode === 'drill' ? ' · <span class="fpill" style="background:' + q.drill.col + '">' + ltr(q.drill.f) + '</span>' : '') + '</div>';
  var h = topbar(title, true) + '<div class="wrap">' + hud + '<div class="qcard">' + (q.lit ? '<div class="passage"><h3>' + q.lit.ti + '</h3>' + q.lit.body + '</div>' : '') + '<div class="qq">' + q.q + '</div>' + (q.fig ? '<div class="figbox">' + q.fig + '</div>' : '') + '<div class="ans ' + (q.wide ? 'wide' : '') + (q.t === 'tf' ? ' tf' : '') + '">';
  if (q.t === 'num') h += '<div class="numrow"><input id="num" inputmode="decimal" autocomplete="off" placeholder="התשובה"><span class="unit ltr">' + (q.u || '') + '</span><button class="btn" id="chk">בדיקה</button></div>';
  else if (q.t === 'tap') h += '<div class="tapq">' + ptable({}) + '</div>';
  else q._o.forEach(function (o, i) { h += '<button class="opt" data-i="' + i + '">' + o + '</button>'; });
  h += '</div><div id="fb"></div></div><div class="qbuddy"><img id="qb" src="' + mon(S.buddy || 'shushi') + '" alt=""></div></div>';
  show(h, function () {
    bindTop(function () { if (Q.mode === 'topic') topicScreen(Q.topic, 'learn'); else if (Q.mode === 'drill') drillScreen(); else home(); });
    centerMarked();
    $$('.opt').forEach(function (b) { b.onclick = function () { answer(+b.dataset.i); }; });
    if (q.t === 'tap') $$('.pe').forEach(function (b) { b.onclick = function () { answer(b.dataset.s); }; });
    if (q.t === 'num') { var inp = $('#num'); if (!q.lit) inp.focus(); $('#chk').onclick = function () { answer(inp.value); }; inp.onkeydown = function (e) { if (e.key === 'Enter') answer(inp.value); }; }
  });
}
function centerMarked() { $$('.ptfig .ptw').forEach(function (w) { var m = $('.hl', w); if (m) w.scrollLeft = m.offsetLeft - w.clientWidth / 2; }); } // phones: scroll to the marked element
function parseNum(s) { s = String(s).replace(/[−–]/g, '-').replace(',', '.').replace(/[^0-9.\-]/g, ''); return s === '' || s === '-' ? NaN : parseFloat(s); }
function answer(v) {
  var q = Q.qs[Q.i]; if (q._done) return;
  var ok, given;
  if (q.t === 'num') { var x = parseNum(v); if (isNaN(x)) { toast('כתבו מספר 🙂'); return; } given = x + ' ' + (q.u || ''); ok = Math.abs(x - q.a) <= Math.max(0.01, Math.abs(q.a) * 0.02); }
  else if (q.t === 'tap') { ok = q.ok.indexOf(v) >= 0; given = nm(BY[v]); }
  else { ok = v === q._a; given = q._o[v]; }
  q._done = 1; Q.log.push({ q: q, ok: ok, given: given });
  if (ok) Q.ok++;
  if (Q.mode === 'exam') { Snd.tap(); setTimeout(next, 150); return; }
  // feedback
  $$('.opt').forEach(function (b, i) { b.disabled = true; if (i === q._a) b.classList.add('good'); else if (i === v && !ok) b.classList.add('bad'); });
  if (q.t === 'tap') $$('.pe').forEach(function (b) { b.disabled = true; if (q.ok.indexOf(b.dataset.s) >= 0) b.classList.add('pgood'); else if (b.dataset.s === v) b.classList.add('pbad'); });
  if (q.t === 'tap' && !ok) { var rt = $('.pe.pgood'), sw = $('.ptw'); sw.scrollLeft = rt.offsetLeft - sw.clientWidth / 2; } // bring the right element into view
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
    h = '<div class="res"><img class="big ' + (won ? 'hop' : '') + '" src="' + mon(S.buddy || 'shushi') + '" alt=""><h2>' + Q.ok + ' / ' + Q.qs.length + ' נכונות</h2><p class="msg">' + (pct === 100 ? 'מושלם! 🏆' : won ? 'מצוין! 💪' : 'כדאי לחזור על כרטיסי הלימוד ולנסות עוד סבב.') + '</p>' +
      '<div class="nav"><button class="btn ghost" id="r1">לבחירת אימון</button><button class="btn sun" id="r2">עוד סבב ↻</button></div></div>';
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
    wrong.forEach(function (l) { var q = l.q; h += '<div class="rev">' + (q.lit ? '<small>' + q.lit.ti + '</small>' : '') + '<div class="qq">' + q.q + '</div>' + (q.fig ? '<div class="figbox">' + q.fig + '</div>' : '') + '<div class="yours">ענית: ' + (q.wide ? '<div class="figbox">' + l.given + '</div>' : l.given) + '</div><div class="right">התשובה הנכונה: ' + (q.t === 'num' ? '<span class="ltr">' + fmt(q.a) + ' ' + (q.u || '') + '</span>' : q.t === 'tap' ? q.ok.map(function (s) { return nm(BY[s]); }).join(', ') : q.wide ? '<div class="figbox">' + q._o[q._a] + '</div>' : q._o[q._a]) + '</div><div class="ex">' + (q.e || '') + '</div></div>'; });
    h += '<div class="nav"><button class="btn ghost" id="r1">לדף הבית</button><button class="btn sun" id="r2">מבחן חדש ↻</button></div></div>';
  }
  show(topbar('תוצאות', true) + '<div class="wrap">' + h + '</div>', function () {
    bindTop(home); centerMarked();
    if (won) { Snd.win(); confetti(); } else if (Q.mode === 'challenge') Snd.lose(); else Snd.star(0);
    $$('.rstars img').forEach(function (im, i) { im.style.animationDelay = (i * .25) + 's'; im.classList.add('popin'); });
    $('#r1').onclick = function () { Snd.tap(); if (Q.mode === 'topic') topicScreen(Q.topic, 'learn'); else if (Q.mode === 'drill') drillScreen(); else home(); };
    $('#r2').onclick = function () { Snd.tap(); startQuiz(Q.mode, Q.topic); };
  });
}

/* ---------------- speed training ---------------- */
function drillScreen() {
  S.drill = S.drill || {};
  var h = topbar('⚡ אימון ממוקד', true) + '<div class="wrap"><p class="li">בחרו מה לתרגל ותקבלו 10 שאלות – כל סבב עם יסודות אחרים.</p>';
  DRILLS.forEach(function (d) {
    h += '<div class="dcard" style="--c:' + d.col + '"><div class="df">' + ltr(d.f) + '</div><div class="dn">' + d.n + (S.drill[d.id] != null ? ' · שיא: ' + S.drill[d.id] + '%' : '') + '</div><p class="li" style="text-align:center">' + d.d + '</p>' +
      '<button class="btn sm" data-d="' + d.id + '" style="background:' + d.col + ';box-shadow:0 4px 0 rgba(0,0,0,.25)">תרגול 10 שאלות ←</button></div>';
  });
  h += '<button class="mode m4 all" data-d="all"><b>🎲 הכול מעורבב</b><span>שאלות מכל האימונים יחד' + (S.drill.all != null ? ' · שיא: ' + S.drill.all + '%' : '') + '</span></button></div>';
  show(h, function () {
    bindTop(home);
    $$('[data-d]').forEach(function (b) { b.onclick = function () { Snd.tap(); startQuiz('drill', b.dataset.d); }; });
  });
}

/* ---------------- scientist cards collection ---------------- */
function cardsScreen() {
  var own = Object.keys(S.cards).length;
  var h = topbar('אוסף המדענים', true) + '<div class="wrap"><p class="li">כל קלף מספר על מדען אמיתי: מה גילה, ועובדה מפתיעה אחת. קונים במטבעות שמרוויחים מתשובות נכונות ומהמעבדות.</p>' +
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
  h += '</div>' + (own === CARDS.length ? '<p class="msg" style="text-align:center">🏆 אספת את כל המדענים!</p>' : '') + '</div>';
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

/* ---------------- boot ---------------- */
window.addEventListener('DOMContentLoaded', function () {
  root = document.getElementById('app');
  var f = document.createElement('button'); f.className = 'fab'; f.innerHTML = '🔬 הטבלה המחזורית'; f.onclick = openTable; document.body.appendChild(f);
  if (S.buddy) home(); else startScreen();
});
