(function () {
  'use strict';
  const WORDS = window.WORDS, TOPICS = window.TOPICS, CONFUSE = window.CONFUSE, LESSONS = window.LESSONS, BASICS = window.BASICS, TEXTS = window.TEXTS;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app'), KEY = 'unit2spies';
  const wordBy = Object.fromEntries(WORDS.map(w => [w.en, w]));
  const qBy = Object.fromEntries(TOPICS.flatMap(t => t.q).map(q => [q.id, q]));
  const topicBy = Object.fromEntries(TOPICS.map(t => [t.id, t]));

  // ================= saved progress =================
  // w[en] / g[id] = { b: level 0-5, t: last time, x: number of mistakes, ok: last answer was right }
  let S = { w: {}, g: {}, days: {}, exams: [], lessons: {}, texts: {}, mute: false };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first visit or blocked storage */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

  const HOUR = 36e5, WAIT = [0, HOUR / 6, 18 * HOUR, 42 * HOUR, 90 * HOUR, 160 * HOUR];
  const rec = (box, id) => box[id] || (box[id] = { b: 0, t: 0, x: 0 });
  const lvl = en => (S.w[en] || { b: 0 }).b;
  const lamp = en => !S.w[en] ? 0 : Math.min(3, Math.max(1, lvl(en)));
  const due = r => !r || !r.t || Date.now() - r.t > WAIT[r.b];
  function mark(q, ok, step = 1) {
    const r = rec(q.word ? S.w : S.g, q.word || q.id);
    r.b = ok ? Math.min(5, r.b + step) : Math.max(q.word ? 1 : 0, r.b - 2);
    if (!ok) r.x++;
    r.ok = ok; r.t = Date.now();
    S.days[dayKey()] = (S.days[dayKey()] || 0) + 1;
    save();
  }
  const lit = () => WORDS.filter(w => lvl(w.en) >= 3).length;
  const vocabPct = () => Math.round(100 * WORDS.reduce((a, w) => a + Math.min(3, lvl(w.en)), 0) / (3 * WORDS.length));
  const topicPct = t => Math.round(100 * t.q.filter(q => (S.g[q.id] || {}).ok).length / t.q.length);
  const grammarPct = () => { const T = TOPICS.filter(t => !t.drill); return Math.round(T.reduce((a, t) => a + topicPct(t), 0) / T.length); };
  const isHard = w => { const r = S.w[w.en]; return r && r.x > 0 && r.b < 3; };
  function streak() {
    const d = new Date(); let n = 0;
    if (!S.days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (S.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ================= helpers =================
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Hebrew text with English inside: isolate each English run so punctuation stays in place
  const rich = s => !isHe(s) ? `<bdi dir="ltr">${esc(s)}</bdi>` : esc(s).replace(/&quot;/g, '"').replace(/[A-Za-z](?:[A-Za-z0-9'’+,=\/… –-]|[.:](?! ))*[A-Za-z0-9]|[A-Za-z]/g, m => `<bdi dir="ltr">${m}</bdi>`).replace(/→/g, '←');
  const isHe = s => /[\u0590-\u05FF]/.test(s);
  const auto = s => isHe(s) ? rich(s) : `<bdi dir="ltr">${esc(s)}</bdi>`;
  function norm(s) {
    return s.toLowerCase().replace(/[‘’´`]/g, "'").replace(/\b(has|have|did|does|do|is|are|was|were)n'?t\b/g, '$1 not')
      .replace(/'ve\b/g, ' have').replace(/['().,!?…]/g, '').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function dist(a, b) {
    let p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
    return p[b.length];
  }
  const ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5a9 9 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const canSpeak = 'speechSynthesis' in window;
  function speak(text) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[()]/g, '').replace(/\.\.\./g, ','));
    const v = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    u.voice = v.find(v => /en.US/i.test(v.lang) && /natural|google/i.test(v.name)) || v.find(v => /en.US/i.test(v.lang)) || v[0] || null;
    u.lang = 'en-US'; u.rate = .9;
    speechSynthesis.speak(u);
  }
  const sayBtn = (t, cls = '') => canSpeak ? `<button class="say ${cls}" data-say="${esc(t)}" aria-label="השמע">${ICON}</button>` : '';
  let ac;
  function tone(ok) {
    if (S.mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      (ok ? [660, 880] : [220]).forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09;
        o.frequency.value = f; o.type = ok ? 'sine' : 'triangle'; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .24);
      });
    } catch (e) { /* no audio */ }
  }

  // ================= building questions =================
  const plain = ex => ex.replace(/[{}]/g, '');
  const kinds = w => w.pos.split(', ');
  const clash = (a, b) => a === b || CONFUSE.some(g => g.includes(a.en) && g.includes(b.en));
  function others(w, n) {
    const ok = WORDS.filter(x => !clash(w, x));
    const same = shuffle(ok.filter(x => kinds(x).some(k => kinds(w).includes(k))));
    return same.concat(shuffle(ok.filter(x => !same.includes(x)))).slice(0, n);
  }
  const wordInfo = w => `${w.en} = ${w.he}`;
  const VQ = {
    card: w => ({ k: 'card', word: w.en, w }),
    en: w => ({ k: 'c', word: w.en, instr: 'מה פירוש המילה?', big: w.en, say: w.en, o: shuffle([w, ...others(w, 3)]).map(x => x.he), a: w.he, e: `${wordInfo(w)}` , ex: plain(w.ex) }),
    he: w => ({ k: 'c', word: w.en, instr: 'איך אומרים באנגלית?', big: w.he, o: shuffle([w, ...others(w, 3)]).map(x => x.en), a: w.en, e: wordInfo(w), ex: plain(w.ex), after: w.en }),
    listen: w => ({ k: 'c', word: w.en, instr: 'הקשב ובחר את הפירוש', listen: w.en, o: shuffle([w, ...others(w, 3)]).map(x => x.he), a: w.he, e: wordInfo(w), ex: plain(w.ex) }),
    def: w => ({ k: 'c', word: w.en, instr: 'לאיזו מילה מתאימה ההגדרה?', q: w.def, o: shuffle([w, ...others(w, 3)]).map(x => x.en), a: w.en, e: wordInfo(w), ex: plain(w.ex), after: w.en }),
    cloze: w => ({ k: 'c', word: w.en, instr: 'איזו מילה מתאימה למשפט?', q: w.ex.replace(/\{.*?\}/g, '___'), o: shuffle([w, ...others(w, 3)]).map(x => x.en), a: w.en, e: wordInfo(w), ex: plain(w.ex), after: w.en }),
    spell: w => ({ k: 'spell', word: w.en, w, instr: 'כתוב את המילה באנגלית', big: w.he, a: w.en, e: wordInfo(w), ex: plain(w.ex), after: w.en }),
  };
  const MODES = [
    ['card', 'כרטיסיות', 'להכיר מילים חדשות: פירוש, הגדרה, משפט והגייה'],
    ['en', 'מה הפירוש?', 'מילה באנגלית, ארבעה פירושים'],
    ['he', 'מעברית לאנגלית', 'פירוש בעברית, ארבע מילים'],
    ['listen', 'הקשבה', 'שומעים את המילה ובוחרים פירוש'],
    ['def', 'הגדרות באנגלית', 'מתאים במיוחד ל־Bonus Words'],
    ['cloze', 'השלמת משפטים', 'בוחרים את המילה שמתאימה למשפט'],
    ['spell', 'איות', 'כותבים את המילה באנגלית'],
    ['match', 'זוגות נגד השעון', 'מחברים שש מילים לפירושים שלהן'],
  ].filter(m => m[0] !== 'listen' || canSpeak);
  const SCOPES = [
    ['all', 'כל המילים', () => true], ['1', 'Part 1', w => w.part === 1], ['2', 'Part 2', w => w.part === 2],
    ['3', 'Speak Your Mind', w => w.part === 3], ['4', 'Bonus Words', w => w.part === 4],
    ['new', 'חדשות', w => !S.w[w.en]], ['hard', 'קשות לי', isHard]];
  let scope = 'all';
  const inScope = () => WORDS.filter(SCOPES.find(s => s[0] === scope)[2]);

  // weak and due items first, then unseen, then the rest
  const rank = r => !r ? 1 : (due(r) ? (r.b < 2 && r.x ? 0 : .8) : 3 + r.b);
  const pickWords = (list, n) => shuffle(list).sort((a, b) => rank(S.w[a.en]) - rank(S.w[b.en])).slice(0, n);
  const pickQs = (list, n) => shuffle(list).sort((a, b) => gRank(a) - gRank(b)).slice(0, n);
  const gRank = q => { const r = S.g[q.id]; return !r ? 1 : r.ok ? 2 + r.b : 0; };

  const isTask = q => /^[\u0590-\u05FF][^:]*:/.test(q);
  const LABEL = { c: 'בחר את התשובה הנכונה', t: 'השלם את המשפט', b: 'חבר את שני המשפטים למשפט אחד', x: 'מילה אחת שגויה. מצא אותה ולחץ עליה' };
  function GQ(q) {
    let text = q.q, instr = LABEL[q.k];
    if (isTask(text)) { const i = text.indexOf(':'); instr = q.k === 'c' ? 'איזה משפט מחבר נכון את שני המשפטים?' : text.slice(0, i); text = text.slice(i + 1).trim(); }
    if (q.k === 't' && /\(/.test(text) && q.topic !== 'pp7' && !topicBy[q.topic].drill) instr = q.topic === 'pp5' ? 'השלם ב־Past Simple או ב־Present Perfect' : 'השלם ב־Present Perfect';
    if (topicBy[q.topic].drill) instr = `כתוב את הצורה השלישית (V3) של ${q.q.split(' ')[0]}`;
    return { k: q.k, id: q.id, topic: q.topic, instr, q: text, o: q.o && (q.fixed ? q.o : shuffle(q.o)), pron: q.fixed, a: q.a, fix: q.fix, e: q.e };
  }
  function grammarMix(n, group) {
    const T = shuffle(TOPICS.filter(t => !t.drill && (!group || t.group === group))).sort((a, b) => topicPct(a) - topicPct(b));
    const out = [];
    for (let i = 0; out.length < n; i++) {
      const t = T[i % T.length], q = pickQs(t.q.filter(q => !out.includes(q)), 1)[0];
      if (q) out.push(q);
    }
    return out.map(GQ);
  }
  function dailyMission() {
    const ws = pickWords(WORDS, 9), first = [], later = [];
    ws.forEach(w => {
      const b = lvl(w.en);
      if (!S.w[w.en]) { first.push(VQ.card(w)); later.push(VQ.en(w)); }
      else later.push(VQ[b <= 1 ? 'he' : b === 2 ? 'cloze' : 'spell'](w));
    });
    const g = grammarMix(8), mix = [];
    const cards = first, rest = later;
    // three small waves: meet words → answer about them → grammar
    for (let i = 0; i < 3; i++) {
      const wave = ws.slice(i * 3, i * 3 + 3).map(w => w.en);
      mix.push(...cards.filter(c => wave.includes(c.word)), ...shuffle(rest.filter(c => wave.includes(c.word))), ...g.splice(0, i === 2 ? 2 : 3));
    }
    return mix;
  }
  function buildExam() {
    const bonus = shuffle(WORDS.filter(w => w.part === 4)).slice(0, 2);
    const ws = [...bonus, ...shuffle(WORDS.filter(w => w.part !== 4)).slice(0, 18)];
    const v = ws.map((w, i) => VQ[i < 2 ? 'def' : ['cloze', 'en', 'spell', 'def'][i % 4]](w));
    const from = (id, n) => shuffle(topicBy[id].q).slice(0, n).map(GQ);
    return [...shuffle(v), ...from('pp1', 2), ...from('pp2', 2), ...from('pp3', 2), ...from('pp4', 2), ...from('pp5', 2), ...from('r1', 2), ...from('r2', 2), ...from('r3', 2), ...from('r4', 2), ...from('r5', 2)];
  }

  // ================= session engine =================
  let run = null;
  function start(list, opt) {
    if (!list.length) return;
    run = Object.assign({ list: list.slice(), i: 0, total: list.length, right: 0, asked: 0, missed: [], log: [], done: 0 }, opt);
    if (location.hash === '#run') route(); else location.hash = '#run';
  }
  function show() {
    const q = run.list[run.i];
    if (!q) return finish();
    run.tries = 0; run.over = false; run.retry = false;
    const pct = 100 * (run.exam ? run.i : run.done) / run.total;
    app.innerHTML = `<div class="run">
      <div class="run-top"><button data-act="quit">✕ יציאה</button><div class="meter"><i style="width:${pct}%"></i></div>
      <span class="count"><bdi dir="ltr">${Math.min(run.total, (run.exam ? run.i : run.done) + 1)} / ${run.total}</bdi></span></div>
      <div id="q"></div>${q.topic && !run.exam ? '<button class="rule-btn" id="rule">הצג את הכלל</button>' : ''}</div><div id="fb" aria-live="polite"></div>`;
    if ($('#rule')) $('#rule').onclick = () => showRule(topicBy[q.topic]);
    ({ c: qChoice, t: qType, spell: qSpell, b: qBuild, x: qError, card: qCard })[q.k](q, $('#q'));
    window.scrollTo(0, 0);
  }
  const ruleHtml = t => `<ul>${t.lesson.map(l => `<li>${rich(l)}</li>`).join('')}</ul>`;
  function showRule(t) {
    const d = document.createElement('dialog');
    d.className = 'rule lesson'; d.setAttribute('aria-label', t.name);
    d.innerHTML = `<h2>${rich(t.name)}</h2>${ruleHtml(t)}${t.ex.map(e => `<p class="rule-ex"><b dir="ltr">${esc(e[0])}</b></p>`).join('')}<button class="btn">חזרה לשאלה</button>`;
    app.append(d);
    const shut = d.onclose = () => { d.remove(); const f = $('#next') || $('.fill'); if (f) f.focus(); };
    $('.btn', d).onclick = shut;
    d.onclick = e => { if (e.target === d) shut(); };
    d.showModal();
  }
  const gaps = (s, html) => esc(s).replace(/___/g, html);
  const instr = q => `<p class="instr">${rich(q.instr)}</p>`;

  function qChoice(q, el) {
    const long = q.o.some(o => o.length > 26), ltr = !isHe(q.o[0]);
    const head = q.listen ? `<div class="prompt word">${sayBtn(q.listen, 'big')}</div>`
      : q.big ? `<div class="prompt word"><span>${auto(q.big)}</span>${q.say ? sayBtn(q.say) : ''}</div>`
      : `<div class="prompt ltr">${gaps(q.q, '<span class="gap">&nbsp;</span>')}</div>`;
    el.innerHTML = instr(q) + head + `<div class="opts ${long ? 'long' : ''} ${q.pron ? 'pron' : ''} ${ltr ? 'ltr' : ''}">${q.o.map((o, i) => `<button class="opt" data-i="${i}">${auto(o)}</button>`).join('')}</div>`;
    if (q.listen) speak(q.listen);
    $$('.opt', el).forEach(b => b.onclick = () => {
      if (run.over) return;
      const val = q.o[b.dataset.i], ok = val === q.a;
      if (!run.exam) {
        $$('.opt', el).forEach(x => { x.disabled = true; if (q.o[x.dataset.i] === q.a) x.classList.add('good'); });
        if (!ok) b.classList.add('wrong');
        const parts = q.a.split(' … '), g = $$('.gap', el);
        if (q.word ? g.length === 1 : g.length) g.forEach((x, i) => { x.textContent = parts.length === g.length ? parts[i] : q.a; x.classList.add('good'); });
      }
      answer(q, ok, val);
    });
  }
  function qType(q, el) {
    let n = 0;
    const longest = Math.max(...q.a.flat().map(s => s.length));
    el.innerHTML = instr(q) + `<form autocomplete="off"><div class="prompt ltr">${gaps(q.q, '\u0001').replace(/\u0001/g, () => `<input class="fill" size="${longest + 3}" aria-label="השלמה ${++n}" autocapitalize="off" autocorrect="off" spellcheck="false">`)}</div>
      <button class="btn">בדיקה</button><p class="nudge" role="status"></p></form>`;
    const ins = $$('.fill', el); ins[0].focus();
    $('form', el).onsubmit = ev => {
      ev.preventDefault();
      if (run.over) return;
      const blank = ins.find(i => !i.value.trim());
      if (blank) { if (run.exam && ins.every(i => !i.value.trim()) && !run.tries++) $('.nudge', el).textContent = 'לא יודע? לחץ שוב כדי לדלג.'; else if (run.exam && ins.every(i => !i.value.trim())) return answer(q, false, '—'); return blank.focus(); }
      const good = ins.map((x, i) => q.a[i].some(a => norm(a) === norm(x.value)));
      if (!run.exam) { ins.forEach((x, i) => { x.classList.add(good[i] ? 'good' : 'wrong'); x.readOnly = true; }); $('.btn', el).disabled = true; }
      answer(q, good.every(Boolean), ins.map(x => x.value).join(' … '));
    };
  }
  function qSpell(q, el) {
    const w = q.w;
    el.innerHTML = instr(q) + `<div class="prompt">${rich(q.big)}<span class="def">${esc(w.def)}</span></div>
      <form autocomplete="off"><input class="fill solo" aria-label="המילה באנגלית" autocapitalize="off" autocorrect="off" spellcheck="false">
      <div class="btns"><button class="btn">בדיקה</button>${run.exam ? '' : '<button type="button" class="btn line" data-hint>רמז</button>'}</div><p class="nudge" role="status"></p></form>`;
    const inp = $('.fill', el), nudge = $('.nudge', el); inp.focus();
    const hint = $('[data-hint]', el);
    if (hint) hint.onclick = () => { run.tries++; nudge.innerHTML = `<bdi dir="ltr">${esc(w.en.replace(/\B[a-z]/g, '_').split('').join(' '))}</bdi>`; inp.focus(); };
    $('form', el).onsubmit = ev => {
      ev.preventDefault();
      if (run.over) return;
      const v = norm(inp.value), goals = [w.en, ...w.alt].map(norm);
      if (!v) { if (run.exam && run.tries++) return answer(q, false, '—'); if (run.exam) nudge.textContent = 'לא יודע? לחץ שוב כדי לדלג.'; return; }
      const ok = goals.some(g => g === v || g.replace(/ /g, '') === v.replace(/ /g, ''));
      if (!ok && !run.exam && !run.retry) {
        const syn = WORDS.find(x => norm(x.en) === v && clash(x, w));
        const near = goals.some(g => dist(g, v) <= (g.length >= 8 ? 2 : 1));
        if (syn || near) { run.retry = true; run.tries++; nudge.innerHTML = syn ? `מילה קרובה, אבל כאן מחפשים מילה שמתחילה ב־${rich(w.en[0])}` : 'כמעט! יש טעות קטנה באיות. נסה שוב.'; inp.select(); return; }
      }
      run.retry = false;
      if (!run.exam) { inp.classList.add(ok ? 'good' : 'wrong'); inp.readOnly = true; $$('.btn', el).forEach(b => b.disabled = true); }
      answer(q, ok, inp.value, run.tries ? 0 : 2);
    };
  }
  function qBuild(q, el) {
    const tiles = shuffle(q.a[0].split(' ').map((t, i) => ({ t, i })));
    let used = [];
    el.innerHTML = instr(q) + `<div class="prompt ${isHe(q.q) ? '' : 'ltr'}">${auto(q.q)}</div><div class="built" aria-label="המשפט שבנית"></div><div class="tiles"></div><button class="btn" disabled>בדיקה</button>`;
    const built = $('.built', el), bank = $('.tiles', el), go = $('.btn', el);
    const draw = () => {
      built.innerHTML = used.map(x => `<button class="tile" data-i="${x.i}">${esc(x.t)}</button>`).join('');
      bank.innerHTML = tiles.filter(x => !used.includes(x)).map(x => `<button class="tile" data-i="${x.i}">${esc(x.t)}</button>`).join('');
      go.disabled = used.length !== tiles.length;
      $$('.tile', built).forEach(b => b.onclick = () => { if (run.over) return; used = used.filter(x => x.i != b.dataset.i); draw(); });
      $$('.tile', bank).forEach(b => b.onclick = () => { used.push(tiles.find(x => x.i == b.dataset.i)); draw(); if (used.length === tiles.length) go.focus(); });
    };
    draw();
    go.onclick = () => {
      if (run.over) return;
      const s = used.map(x => x.t).join(' '), ok = q.a.some(a => norm(a) === norm(s));
      if (!run.exam) { built.classList.add(ok ? 'good' : 'wrong'); go.disabled = true; }
      answer(q, ok, s);
    };
  }
  function qError(q, el) {
    const parts = q.q.split(/(\*[^*]+\*)/).flatMap(p => p[0] === '*' ? [{ t: p.slice(1, -1), bad: 1 }] : p.split(' ').filter(Boolean).map(t => ({ t })));
    // punctuation that follows the wrong word belongs to it visually
    for (let i = parts.length - 1; i > 0; i--) if (/^[.,!?]+$/.test(parts[i].t)) { parts[i - 1].p = parts[i].t; parts.splice(i, 1); }
    el.innerHTML = instr(q) + `<div class="prompt ltr">${parts.map((p, i) => `<button class="tok" data-i="${i}">${esc(p.t + (p.p || ''))}</button>`).join(' ')}</div>`;
    $$('.tok', el).forEach(b => b.onclick = () => {
      if (run.over) return;
      const p = parts[b.dataset.i], ok = !!p.bad;
      if (!run.exam) $$('.tok', el).forEach(x => { x.disabled = true; if (parts[x.dataset.i].bad) x.classList.add(ok ? 'good' : 'wrong'); });
      answer(q, ok, p.t);
    });
  }
  function qCard(q, el) {
    const w = q.w;
    el.innerHTML = `<p class="instr">נסה להיזכר בפירוש, ואז הפוך את הכרטיס</p>
      <div class="card"><span class="big">${esc(w.en)}</span>${sayBtn(w.en)}<div id="back" hidden><p class="he">${rich(w.he)}</p><p class="d">${esc(w.def)}</p><p class="x">${esc(w.ex).replace(/\{(.*?)\}/g, '<b>$1</b>')}</p></div></div>
      <div class="btns"><button class="btn" id="flip">הפוך</button></div>`;
    $('#flip').focus();
    if (!S.mute) speak(w.en);
    $('#flip').onclick = () => {
      $('#back').hidden = false;
      $('.btns', el).innerHTML = '<button class="btn" data-k="1">הבנתי, הלאה</button><button class="btn line" data-k="0">תראה לי שוב אחר כך</button>';
      $('[data-k="1"]', el).focus();
      $$('[data-k]', el).forEach(b => b.onclick = () => {
        const r = rec(S.w, w.en); if (!r.b) r.b = 1; r.t = r.t || 1; save();
        if (b.dataset.k === '0' && !q.again) run.list.splice(Math.min(run.i + 4, run.list.length), 0, { ...q, again: 1 });
        else run.done++;
        run.i++; show();
      });
    };
  }

  const solution = q => q.k === 't' ? q.a.map(a => a[0]).join(' … ') : q.k === 'b' ? q.a[0] : q.k === 'x' ? `${q.q.match(/\*(.+?)\*/)[1]} → ${q.fix}` : q.a;
  function answer(q, ok, given, step = 1) {
    run.over = true;
    if (!q.again) {
      run.asked++; if (ok) run.right++; else run.missed.push(q);
      run.log.push({ q, ok, given });
      mark(q, ok, step);
    }
    if (run.exam) { run.i++; return show(); }
    tone(ok);
    if (ok) run.done++;
    else if (q.again >= 3) run.done++;
    else run.list.splice(Math.min(run.i + 4, run.list.length), 0, { ...q, again: (q.again || 0) + 1, o: q.o && (q.pron ? q.o : shuffle(q.o)) }); // comes back, up to 3 times
    if (q.after) speak(q.after);
    const fb = $('#fb');
    fb.innerHTML = `<div class="feedback ${ok ? 'good' : 'wrong'}"><div><div><h3>${ok ? ['נכון!', 'בול!', 'מדויק!', 'יפה!'][Math.random() * 4 | 0] : 'לא מדויק'}</h3>
      ${!ok || q.k === 'x' ? `<p>התשובה: <b>${solAuto(q)}</b></p>` : ''}<p>${rich(q.e)}</p>${q.ex ? `<p><bdi dir="ltr">${esc(q.ex)}</bdi></p>` : ''}</div><button class="btn" id="next">המשך</button></div></div>`;
    const t0 = Date.now(), nx = $('#next');
    nx.focus({ preventScroll: true });
    nx.onclick = () => { if (Date.now() - t0 < 250) return; run.i++; show(); };
  }
  const solAuto = q => q.k === 'x' && isHe(q.fix) ? `למחוק את <bdi dir="ltr">${esc(q.q.match(/\*(.+?)\*/)[1])}</bdi>` : auto(solution(q));
  const asText = q => q.big ? auto(q.big) : q.listen ? auto(q.listen) : auto((q.q || '').replace(/\*/g, ''));

  function finish() {
    const r = run, pct = r.asked ? Math.round(100 * r.right / r.asked) : 100;
    if (r.exam) { S.exams.push({ d: Date.now(), s: pct }); save(); }
    const part = f => { const l = r.log.filter(x => f(x.q)); return `${l.filter(x => x.ok).length} / ${l.length}`; };
    const bad = r.log.filter(x => !x.ok);
    const msg = !r.asked ? 'הכרת מילים חדשות. עכשיו כדאי לתרגל אותן באחד המצבים האחרים.' : pct >= 90 ? 'עבודה מצוינת.' : pct >= 70 ? 'כמעט שם. עבור על הטעויות ונסה שוב.' : 'זה בדיוק מה שהתרגול נועד לגלות. עבור על ההסברים ונסה שוב.';
    app.innerHTML = `<div class="page lesson"><h1>${r.exam ? 'תוצאת המבחן' : 'סיימת את הסבב'}</h1>
      ${r.asked ? `<div class="score">${pct}</div><p class="lead">${r.exam ? `אוצר מילים: <bdi dir="ltr">${part(q => q.word)}</bdi> · Present Perfect: <bdi dir="ltr">${part(q => !q.word && topicBy[q.topic].group === 'pp')}</bdi> · Relative Clauses: <bdi dir="ltr">${part(q => !q.word && topicBy[q.topic].group === 'rc')}</bdi><br>` : `${r.right} מתוך ${r.asked} נכונות בניסיון הראשון. `}${msg}</p>` : `<p class="lead">${msg}</p>`}
      ${bad.length ? `<h2>הטעויות שלך</h2><div class="review">${bad.map(x => `<div><div class="q">${asText(x.q)}</div><div><span class="bad">ענית: ${auto(x.given)}</span> · <span class="ok">נכון: ${solAuto(x.q)}</span></div><div>${rich(x.q.e)}</div></div>`).join('')}</div>` : ''}
      <div class="btns">${bad.length ? '<button class="btn" id="fixit">תרגל את הטעויות</button>' : ''}${r.more ? '<button class="btn line" id="more">סבב נוסף</button>' : ''}<a class="btn line" href="${r.back || '#home'}" style="text-decoration:none">חזרה</a></div></div>`;
    window.scrollTo(0, 0);
    run = null;
    const fx = $('#fixit'), mo = $('#more');
    if (fx) fx.onclick = () => start(shuffle(r.missed).map(q => q.word ? VQ[q.k === 'spell' ? 'spell' : 'he'](wordBy[q.word]) : GQ(qBy[q.id])), { back: r.back });
    if (mo) mo.onclick = r.more;
  }

  // ================= matching game =================
  function matchGame() {
    const ws = []; // no look-alike meanings on one board
    pickWords(inScope(), 105).forEach(w => { if (ws.length < 6 && !ws.some(x => clash(x, w))) ws.push(w); });
    const t0 = Date.now(), missed = new Set(); let sel = null, left = ws.length;
    const col = (list, f, side) => `<div>${list.map(w => `<button class="pair" data-s="${side}" data-w="${esc(w.en)}">${f(w)}</button>`).join('')}</div>`;
    app.innerHTML = `<div class="run"><div class="run-top"><a class="quit" href="#vocab">✕ יציאה</a><span class="count" id="clock" style="margin-inline-start:auto">0</span></div>
      <p class="instr">לחץ על מילה ואז על הפירוש שלה</p><div class="match">${col(shuffle(ws), w => rich(w.he), 'he')}${col(shuffle(ws), w => auto(w.en), 'en')}</div><div id="end" style="margin-top:28px"></div></div>`;
    const tick = setInterval(() => { const c = $('#clock'); if (!c || !left) return clearInterval(tick); c.textContent = `${Math.round((Date.now() - t0) / 1000)} שניות`; }, 500);
    $$('.pair').forEach(b => b.onclick = () => {
      if (b.classList.contains('done')) return;
      if (b.dataset.s === 'en') speak(b.dataset.w);
      if (!sel || sel.dataset.s === b.dataset.s) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
      const a = sel; sel = null; a.classList.remove('sel');
      if (a.dataset.w === b.dataset.w) {
        [a, b].forEach(x => { x.classList.add('done'); x.disabled = true; });
        tone(true); mark({ word: a.dataset.w }, !missed.has(a.dataset.w));
        if (!--left) {
          const s = Math.round((Date.now() - t0) / 1000), best = !S.best || s < S.best; if (best && ws.length === 6) { S.best = s; save(); }
          $('#end').innerHTML = `<h2>${s} שניות${best ? '. שיא חדש!' : `. השיא: ${S.best}`}</h2><div class="btns"><button class="btn" id="again">לוח נוסף</button><a class="btn line" href="#vocab" style="text-decoration:none">חזרה</a></div>`;
          $('#again').onclick = matchGame; $('#again').focus();
        }
      } else {
        missed.add(a.dataset.w); missed.add(b.dataset.w); tone(false);
        [a, b].forEach(x => { x.classList.add('wrong'); setTimeout(() => x.classList.remove('wrong'), 500); });
      }
    });
    window.scrollTo(0, 0);
  }

  // ================= screens =================
  const meter = p => `<span><span class="pct"><bdi dir="ltr">${p}%</bdi></span><span class="meter ${p >= 90 ? 'full' : ''}" style="display:block"><i style="width:${p}%"></i></span></span>`;
  const WALL = WORDS.map((w, i) => [w, (i * 47) % 105]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const AGENT = `<svg viewBox="0 0 215 300" aria-hidden="true"><defs><linearGradient id="beam"><stop offset="0" stop-color="#ffc53a" stop-opacity=".75"/><stop offset="1" stop-color="#ffc53a" stop-opacity="0"/></linearGradient></defs><path d="M160 164 620-60V300H330L160 190z" fill="url(#beam)" opacity=".45"/><path d="M0 300c2-70 14-112 58-126l44 0c26 8 36 30 40 58l4 68z" fill="#1b6e86"/><path d="M58 174l22 60 22-60z" fill="#0a2f3b"/><path d="M72 178l8 40 9-40z" fill="#ffc53a"/><path d="M50 98h58l-3 48c-2 18-14 32-26 32s-25-14-27-32z" fill="#d9e6e8"/><path d="M50 98h58l-1 24-26 5-31-5z" fill="#124656"/><path d="M4 100c30-14 120-16 152-2l-34-16-10-46c-20-10-50-9-66 1l-9 46z" fill="#1b6e86"/><path d="M37 82c26-8 62-8 85 0l-3-13c-24-7-56-7-79 0z" fill="#ffc53a"/><path d="M96 226l40-46 24 18-30 62z" fill="#17607a"/><path d="M126 168h30v28h-30z" fill="#d9e6e8" transform="rotate(-8 141 182)"/><path d="M134 160h28v30h-28z" fill="#0d2630"/></svg>`;

  function home() {
    const n = lit(), today = S.days[dayKey()] || 0, st = streak();
    const weak = TOPICS.filter(t => !t.drill && t.q.some(q => S.g[q.id])).sort((a, b) => topicPct(a) - topicPct(b))[0];
    app.innerHTML = `<section class="hero"><div class="hero-in"><div class="hero-text">
        <h1><em>${n}</em> מתוך ${WORDS.length}<br>מילים מוארות</h1>
        <p class="sub">כל מילה שענית עליה נכון כמה פעמים נדלקת על הקיר. המטרה: להאיר את כולן לפני המבחן.</p>
        <button class="btn sun" id="go">התחל משימה יומית</button>
        <p class="sub" style="margin:14px 0 0;font-size:17px">${today ? `ענית היום על ${today} שאלות${st > 1 ? `, ${st} ימים ברצף` : ''}.` : 'מילים ודקדוק יחד, לפי מה שעוד לא יושב טוב.'}</p></div>
      <div class="wall" aria-hidden="true">${AGENT}<p>${WALL.map(w => `<span class="l${lamp(w.en)}">${esc(w.en)}</span>`).join(' &nbsp;')}</p></div></div></section>
    <div class="page"><div class="cols">
      <section><h2>אוצר מילים</h2><div class="rows">
        ${[['1', 'Part 1'], ['2', 'Part 2'], ['3', 'Speak Your Mind'], ['4', 'Bonus Words']].map(([s, name]) => { const l = WORDS.filter(w => w.part == s); return `<button class="row" data-scope="${s}"><span><b>${auto(name)}</b><small>${l.length} מילים</small></span>${meter(Math.round(100 * l.reduce((a, w) => a + Math.min(3, lvl(w.en)), 0) / (3 * l.length)))}</button>`; }).join('')}
        <a class="row" href="#words"><span><b>רשימת המילים המלאה</b><small>פירוש, משפט לדוגמה והגייה</small></span></a></div></section>
      <section><h2>דקדוק</h2><div class="rows">
        ${[['pp', 'Present Perfect'], ['rc', 'Relative Clauses']].map(([g, name]) => { const T = TOPICS.filter(t => t.group === g && !t.drill); return `<a class="row" href="#grammar"><span><b>${auto(name)}</b><small>${T.length} נושאים, ${T.reduce((a, t) => a + t.q.length, 0)} שאלות</small></span>${meter(Math.round(T.reduce((a, t) => a + topicPct(t), 0) / T.length))}</a>`; }).join('')}
        ${weak && topicPct(weak) < 90 ? `<a class="row" href="#t-${weak.id}"><span><b>כדאי לחזק: ${rich(weak.name)}</b><small>הנושא עם הכי פחות תשובות נכונות שלך</small></span></a>` : ''}</div></section></div>
      ${examStrip()}</div>`;
    $('#go').onclick = () => { const f = () => start(dailyMission(), { more: f, back: '#home' }); f(); };
    $$('[data-scope]').forEach(b => b.onclick = () => { scope = b.dataset.scope; location.hash = '#vocab'; });
  }
  const examStrip = () => { const l = S.exams.slice(-3).map(e => e.s); return `<div class="exam-strip"><div><h2>מבחן לדוגמה</h2><p>40 שאלות, בלי רמזים. ציון והסברים בסוף.${l.length ? ` ציונים אחרונים: <bdi dir="ltr">${l.join(', ')}</bdi>` : ''}</p></div><a class="btn sun" href="#exam" style="text-decoration:none">למבחן</a></div>`; };

  function vocab() {
    if (!inScope().length) scope = 'all';
    app.innerHTML = `<div class="page"><h1>אוצר מילים</h1><p class="lead">בחר אילו מילים לתרגל, ואז איך. מתחילים בכרטיסיות, ומסיימים באיות.</p>
      <div class="chips">${SCOPES.map(([id, name, f]) => { const n = WORDS.filter(f).length; return `<button class="chip" data-s="${id}" aria-pressed="${scope === id}" ${n ? '' : 'disabled'}>${auto(name)} (${n})</button>`; }).join('')}</div>
      <div class="modes">${MODES.map(m => `<button class="row" data-m="${m[0]}"><span><b>${m[1]}</b><small>${rich(m[2])}</small></span></button>`).join('')}</div>
      <p style="margin-top:28px"><a href="#words" style="color:var(--petrol);font-weight:700">לרשימת המילים המלאה</a></p></div>`;
    $$('.chip').forEach(b => b.onclick = () => { scope = b.dataset.s; vocab(); });
    $$('[data-m]').forEach(b => b.onclick = () => {
      const m = b.dataset.m;
      if (m === 'match') return location.hash = '#match';
      const list = inScope(), go = () => { const pool = list.filter(w => m !== 'card' || !S.w[w.en]); start(pickWords(pool.length ? pool : list, m === 'card' ? 8 : 12).map(VQ[m]), { more: go, back: '#vocab' }); };
      go();
    });
  }
  function words() {
    app.innerHTML = `<div class="page"><h1>רשימת המילים</h1><p class="lead">${WORDS.length} מילים. הנורה ליד כל מילה מראה כמה היא כבר יושבת.</p>
      <input class="search" type="search" placeholder="חיפוש בעברית או באנגלית" aria-label="חיפוש מילה"><div class="words"></div></div>`;
    const inp = $('.search'), box = $('.words');
    const draw = () => {
      const f = inp.value.trim().toLowerCase(), l = WORDS.filter(w => !f || w.en.toLowerCase().includes(f) || w.he.includes(f));
      box.innerHTML = l.length ? l.map(w => `<div class="word">${sayBtn(w.en) || '<span></span>'}<div><div><bdi class="en" dir="ltr">${esc(w.en)}</bdi> ${w.pos === 'ph' ? '' : `<bdi class="pos" dir="ltr">(${w.pos})</bdi>`}<i class="lamp l${lamp(w.en)}"></i></div><div class="he">${rich(w.he)}</div><div class="ex">${esc(plain(w.ex))}</div></div></div>`).join('') : '<p style="padding:16px 0">לא נמצאה מילה כזו.</p>';
    };
    inp.oninput = draw; draw();
  }
  function basics() {
    const next = BASICS.find(c => !S.lessons[c.id]) || BASICS[0];
    app.innerHTML = `<div class="page lesson"><h1>${rich('Present Perfect')} מההתחלה</h1><p class="lead">שבעה פרקים קצרים, בלי להניח שאתה יודע משהו. אחרי כל רעיון יש שאלה אחת, ואם טעית תקבל רמז.</p>
      <div class="btns" style="margin-bottom:30px"><a class="btn" href="#l-${next.id}" style="text-decoration:none">${BASICS.every(c => S.lessons[c.id]) ? 'לעבור שוב מההתחלה' : BASICS.some(c => S.lessons[c.id]) ? 'המשך' : 'התחל'}</a></div>
      <div class="rows">${BASICS.map((c, i) => `<a class="row" href="#l-${c.id}"><span><b>${i + 1}. ${rich(c.name)}</b><small>${c.s.length} מסכים</small></span><span class="pct">${S.lessons[c.id] ? 'הושלם ✓' : ''}</span></a>`).join('')}</div></div>`;
  }
  function grammar() {
    const block = (g, name) => `<section><h2>${auto(name)}</h2><div class="rows">${g === 'pp' ? `<a class="row first" href="#basics"><span><b>לא ברור? מתחילים כאן</b><small>הסבר מההתחלה, עם ציורים. ${BASICS.filter(c => S.lessons[c.id]).length} מתוך ${BASICS.length} פרקים</small></span></a>` : ''}${TOPICS.filter(t => t.group === g).map(t => `<a class="row" href="#t-${t.id}"><span><b>${rich(t.name)}</b><small>${t.q.length} ${t.drill ? 'פעלים' : 'שאלות'}</small></span>${meter(topicPct(t))}</a>`).join('')}</div>
      <p style="margin-top:18px"><button class="btn line" data-mix="${g}">תרגול מעורב</button></p></section>`;
    app.innerHTML = `<div class="page"><h1>דקדוק</h1><p class="lead">בכל נושא יש שיעור מודרך קצר ואז תרגול. האחוז מראה על כמה מהשאלות בנושא ענית נכון.</p>
      <section class="texts"><h2>טקסט שלם, כמו בחוברת</h2><div class="rows">${TEXTS.map(x => `<a class="row" href="#x-${x.id}"><span><b>${auto(x.name)}</b><small>זמנים ומילות זיקה יחד, ${x.p.join('').split('{').length - 1} בחירות</small></span>${meter(S.texts[x.id] || 0)}</a>`).join('')}</div></section><div class="cols">${block('pp', 'Present Perfect')}${block('rc', 'Relative Clauses')}</div></div>`;
    $$('[data-mix]').forEach(b => b.onclick = () => { const f = () => start(grammarMix(12, b.dataset.mix), { more: f, back: '#grammar' }); f(); });
  }
  function topic(t) {
    app.innerHTML = `<div class="page lesson"><h1>${rich(t.name)}</h1><p class="lead"><bdi dir="ltr">${esc(t.en)}</bdi></p>
      <div class="btns" style="margin-bottom:34px"><a class="btn ${S.lessons[t.id] ? 'line' : ''}" href="#l-${t.id}" style="text-decoration:none">${S.lessons[t.id] ? 'שיעור מודרך שוב' : 'התחל שיעור מודרך'}</a><a class="btn line" href="#grammar" style="text-decoration:none">כל הנושאים</a></div>
      ${t.group === 'pp' && !t.drill ? '<p class="note">הזמן הזה עדיין לא ברור? <a href="#basics">התחל מההסבר המלא</a>, ואז חזור לכאן.</p>' : ''}
      <h2>הכלל בקצרה</h2>
      ${ruleHtml(t)}
      ${t.ex.length ? `<h2>דוגמאות</h2><div class="exs">${t.ex.map(e => `<div><b>${esc(e[0])}</b><span>${rich(e[1])}</span></div>`).join('')}</div>` : ''}
      ${t.trap ? `<div class="trap"><h2>טעות נפוצה</h2><p dir="ltr" class="no">${esc(t.trap[0])}</p><p dir="ltr" class="yes">${esc(t.trap[1])}</p><p>${rich(t.trap[2])}</p></div>` : ''}
      <div class="btns"><button class="btn ${S.lessons[t.id] ? '' : 'line'}" id="go">התחל תרגול</button></div>
      ${t.verbs ? `<div class="tablewrap"><table dir="ltr"><tr><th>V1</th><th>V2</th><th>V3</th><th></th></tr>${t.verbs.map(v => `<tr><td>${v[0]}</td><td>${v[1]}</td><td><b>${v[2]}</b></td><td dir="rtl">${v[3]}</td></tr>`).join('')}</table></div>` : ''}</div>`;
    $('#go').onclick = () => practice(t);
  }
  const practice = t => start(pickQs(t.q, 12).map(GQ), { more: () => practice(t), back: '#t-' + t.id });

  // ================= guided lesson: one idea per screen, a small question before moving on =================
  // timeline drawing: how the action sits between the past and now
  function timeline([kind, label, now = 'now']) {
    const txt = (x, y, s, c = '#fff') => `<text x="${x}" y="${y}" fill="${c}" text-anchor="middle">${esc(s)}</text>`;
    const dot = (x, c = '#ffc53a', r = 8) => `<circle cx="${x}" cy="70" r="${r}" fill="${c}"/>`;
    const art = {
      past: `<path d="M70 48h76v44H70z" fill="none" stroke="#ffc53a" stroke-width="3"/>${dot(108)}${txt(108, 36, label, '#ffc53a')}`,
      result: `${dot(90)}<path d="M90 58C130 8 250 8 292 52" fill="none" stroke="#ffc53a" stroke-width="4"/><path d="M299 60l-15-5 11-9z" fill="#ffc53a"/>${txt(90, 100, label, '#ffc53a')}`,
      life: `<path d="M50 56V44H300V56" fill="none" stroke="#ffc53a" stroke-width="3"/>${[95, 160, 235].map(x => dot(x, '#8fb4c0', 6)).join('')}${txt(175, 32, label, '#ffc53a')}`,
      cont: `<path d="M90 70H300" stroke="#ffc53a" stroke-width="12"/>${dot(90)}${txt(190, 48, label, '#ffc53a')}`,
    }[kind];
    const alt = { past: 'הפעולה כולה בעבר, מנותקת מעכשיו', result: 'הפעולה בעבר, ויש ממנה חץ לתוצאה עכשיו', life: 'הפעולה קרתה מתישהו בין תחילת החיים לעכשיו', cont: 'הפעולה התחילה בעבר ונמשכת עד עכשיו' }[kind];
    return `<svg class="tl" viewBox="0 0 360 124" direction="ltr" role="img" aria-label="${alt}"><path d="M14 70H340" stroke="#5f8c9a" stroke-width="3"/><path d="M350 70l-13-7v14z" fill="#5f8c9a"/>${art}<path d="M304 56v28" stroke="#fff" stroke-width="4"/>${txt(304, 104, now)}${txt(30, 104, 'past', '#8fb4c0')}</svg>`;
  }
  const asScreen = x => Array.isArray(x) ? { t: x[0], p: [x[1]], ex: [[x[2], x[3]]], ask: x[4], o: x[5], hint: x[6] } : x;
  const chapterBy = id => BASICS.find(c => c.id === id);

  function guided(t, i = 0) {
    const chap = chapterBy(t.id), L = (chap ? chap.s : LESSONS[t.id]).map(asScreen), exit = chap ? '#basics' : '#t-' + t.id;
    const top = `<div class="run-top"><a class="quit" href="${exit}">✕ יציאה</a><div class="meter"><i style="width:${100 * i / L.length}%"></i></div><span class="count"><bdi dir="ltr">${Math.min(i + 1, L.length)} / ${L.length}</bdi></span></div>`;
    window.scrollTo(0, 0);
    if (i >= L.length) {
      S.lessons[t.id] = 1; save();
      if (chap) {
        const nx = BASICS[BASICS.indexOf(chap) + 1];
        app.innerHTML = `<div class="run lesson">${top}<h1 class="g-title">סיימת את הפרק</h1><p class="lead">${nx ? `הפרק הבא: ${rich(nx.name)}` : 'סיימת את כל הפרקים. עכשיו אתה מוכן לתרגול הרגיל. אפשר לחזור לכל פרק מתי שרוצים.'}</p>
          <div class="btns"><a class="btn" id="go" href="${nx ? '#l-' + nx.id : '#x-x1'}" style="text-decoration:none">${nx ? 'לפרק הבא' : 'לתרגול טקסט שלם'}</a><button class="btn line" id="back">חזור על הפרק</button><a class="btn line" href="#basics" style="text-decoration:none">כל הפרקים</a></div></div>`;
        $('#back').onclick = () => guided(t); $('#go').focus({ preventScroll: true });
        return;
      }
      app.innerHTML = `<div class="run lesson">${top}<h1 class="g-title">סיימת את השיעור</h1><p class="lead">זה הכלל בקצרה. עכשיו מתרגלים אותו, ואפשר לפתוח אותו שוב מתוך כל שאלה.</p>${ruleHtml(t)}<div class="btns"><button class="btn" id="go">התחל תרגול</button><button class="btn line" id="back">חזור על השיעור</button></div></div>`;
      $('#go').onclick = () => practice(t); $('#back').onclick = () => guided(t); $('#go').focus({ preventScroll: true });
      return;
    }
    const { t: title, p, v, ex, ask, o: opts, hint, why } = L[i], right = opts.split('|')[0], o = shuffle(opts.split('|'));
    const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>').replace(/~~(.+?)~~/g, '<s>$1</s>');
    app.innerHTML = `<div class="run">${top}<h1 class="g-title">${rich(title)}</h1>${p.map(x => `<p class="g-text">${rich(x)}</p>`).join('')}
      ${ex || v ? `<div class="g-ex">${v ? timeline(v) : ''}${(ex || []).map(([en, he]) => `<div class="g-line"><p dir="ltr">${fmt(en)}</p><span>${rich(he)}</span></div>`).join('')}</div>` : ''}
      <p class="instr">${ex ? 'בדוק את עצמך' : 'מה נכון?'}</p><p class="g-ask" dir="${isHe(ask) ? 'rtl' : 'ltr'}">${isHe(ask) ? rich(ask).replace(/___/g, '<span class="gap">&nbsp;</span>') : gaps(ask, '<span class="gap">&nbsp;</span>')}</p>
      <div class="opts ${o.some(x => x.length > 26) ? 'long' : ''} ${isHe(right) ? '' : 'ltr'}">${o.map(x => `<button class="opt">${auto(x)}</button>`).join('')}</div>
      <div class="g-fb" aria-live="polite"></div><div class="btns" style="margin-top:20px">${i ? '<button class="btn line" id="back">הקודם</button>' : ''}<button class="btn" id="next" disabled>הבא</button></div></div>`;
    $$('.opt').forEach((b, j) => b.onclick = () => {
      const ok = o[j] === right; tone(ok);
      b.classList.add(ok ? 'good' : 'wrong'); b.disabled = true;
      $('.g-fb').innerHTML = ok ? `<b class="ok">נכון!</b> ${why ? rich(why) : ''}` : `<b class="bad">עוד לא.</b> ${rich(hint)} נסה שוב.`;
      if (ok) { const g = $$('.g-ask .gap'), w = right.split(' … '); g.forEach((x, k) => { x.textContent = w.length === g.length ? w[k] : right; x.classList.add('good'); }); $$('.opt').forEach(x => x.disabled = true); $('#next').disabled = false; $('#next').focus(); }
    });
    $('#next').onclick = () => guided(t, i + 1);
    if (i) $('#back').onclick = () => guided(t, i - 1);
  }
  // ================= a whole text: circle one of two options at every point =================
  function wholeText(x) {
    const items = [];
    const html = x.p.map(p => `<p>${p.split(/\{(.+?)\}/).map((s, i) => {
      if (i % 2 === 0) return esc(s);
      const [a, b, e] = s.split('|'), n = items.push({ a, e }) - 1;
      return `<span class="pick" role="group" aria-label="${n + 1}"><sup>${n + 1}</sup>${shuffle([a, b]).map(o => `<button aria-pressed="false" data-n="${n}">${esc(o)}</button>`).join(' / ')}</span>`;
    }).join('')}</p>`).join('');
    app.innerHTML = `<div class="run"><div class="run-top"><a class="quit" href="#grammar">✕ יציאה</a></div><h1 class="g-title" dir="ltr">${esc(x.name)}</h1>
      <p class="instr">קרא קודם את כל הטקסט, ואז לחץ על התשובה הנכונה בכל מקום. <a href="#l-b7">איך פותרים?</a></p>
      <div class="text" dir="ltr">${html}</div><div id="res" aria-live="polite"></div><div class="btns"><button class="btn" id="check" disabled>בדיקה</button></div></div>`;
    $$('.pick button').forEach(b => b.onclick = () => {
      $$(`[data-n="${b.dataset.n}"]`).forEach(o => o.setAttribute('aria-pressed', o === b));
      items[b.dataset.n].v = b.textContent;
      $('#check').disabled = items.some(q => !q.v);
    });
    $('#check').onclick = () => {
      $$('.pick button').forEach(b => { const q = items[b.dataset.n]; b.disabled = true; if (b.textContent === q.a) b.classList.add('good'); else if (b.textContent === q.v) b.classList.add('wrong'); });
      const bad = items.filter(q => q.v !== q.a), right = items.length - bad.length, nx = TEXTS[(TEXTS.indexOf(x) + 1) % TEXTS.length];
      S.texts[x.id] = Math.max(S.texts[x.id] || 0, Math.round(100 * right / items.length));
      S.days[dayKey()] = (S.days[dayKey()] || 0) + items.length; save(); tone(!bad.length);
      const list = l => `<div class="review">${l.map(q => `<div><b>${items.indexOf(q) + 1}. ${auto(q.a)}</b><div>${rich(q.e)}</div></div>`).join('')}</div>`;
      $('#res').innerHTML = `<h2>${right} מתוך ${items.length} נכונות</h2>${bad.length ? list(bad) : ''}${right ? `<details><summary>${bad.length ? 'הסבר לתשובות הנכונות שלך' : 'למה אלה התשובות?'}</summary>${list(items.filter(q => q.v === q.a))}</details>` : ''}`;
      $('.run > .btns').innerHTML = `<a class="btn" href="#x-${nx.id}" style="text-decoration:none">לטקסט הבא</a><button class="btn line" id="again">נסה שוב</button>`;
      $('#again').onclick = () => wholeText(x);
      $('#res').scrollIntoView({ block: 'start' });
    };
    window.scrollTo(0, 0);
  }
  function exam() {
    app.innerHTML = `<div class="page lesson"><h1>מבחן לדוגמה</h1><p class="lead">40 שאלות: 20 באוצר מילים (כולל Bonus Words), 10 ב־Present Perfect ו־10 ב־Relative Clauses. אין רמזים ואין תיקון באמצע. בסוף תקבל ציון והסבר לכל טעות.</p>
      <button class="btn" id="go">התחל מבחן</button>
      ${S.exams.length ? `<h2 style="margin-top:40px">מבחנים קודמים</h2><div class="rows">${S.exams.slice().reverse().map(e => `<div class="row"><span>${new Date(e.d).toLocaleDateString('he-IL')}</span><b>${e.s}</b></div>`).join('')}</div>` : ''}</div>`;
    $('#go').onclick = () => start(buildExam(), { exam: true, back: '#exam' });
  }

  function topbar(h) {
    const cur = /^#([tlx]-|basics)/.test(h) ? '#grammar' : h === '#words' || h === '#match' ? '#vocab' : h;
    $('#top').innerHTML = `<div class="bar"><span class="brand">סוכן סמוי</span><nav aria-label="ראשי">${[['#home', 'בית'], ['#vocab', 'מילים'], ['#grammar', 'דקדוק'], ['#exam', 'מבחן']].map(([a, b]) => `<a href="${a}" ${cur === a ? 'aria-current="page"' : ''}>${b}</a>`).join('')}</nav>
      <div class="tools"><span>יחידה 2</span><button class="mute" aria-pressed="${S.mute}" aria-label="${S.mute ? 'הפעל צלילים' : 'השתק צלילים'}" title="${S.mute ? 'הפעל צלילים' : 'השתק צלילים'}">${S.mute ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 9l6 6m0-6l-6 6" stroke="currentColor" stroke-width="2"/></svg>' : ICON}</button></div></div>`;
    $('.mute').onclick = () => { S.mute = !S.mute; save(); topbar(location.hash || '#home'); };
  }
  function route() {
    const h = location.hash || '#home';
    if (canSpeak) speechSynthesis.cancel();
    topbar(h);
    if (h === '#run') { if (run) return show(); return location.replace('#home'); }
    run = null;
    if (h === '#match') return matchGame();
    if (h.startsWith('#l-') && chapterBy(h.slice(3))) return guided(chapterBy(h.slice(3)));
    if (h.startsWith('#l-') && topicBy[h.slice(3)]) return guided(topicBy[h.slice(3)]);
    const tx = TEXTS.find(x => h === '#x-' + x.id); if (tx) return wholeText(tx);
    if (h.startsWith('#t-') && topicBy[h.slice(3)]) topic(topicBy[h.slice(3)]);
    else (({ '#vocab': vocab, '#grammar': grammar, '#words': words, '#basics': basics, '#exam': exam })[h] || home)();
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-say]'); if (s) speak(s.dataset.say);
    if (e.target.closest('[data-act=quit]')) location.hash = run && run.back || '#home';
  });
  document.addEventListener('keydown', e => {
    if (!run || run.over || $('dialog[open]') || e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
    const b = /^[1-5]$/.test(e.key) && $$('.opt')[e.key - 1]; if (b) b.click();
  });
  window.addEventListener('hashchange', route);

  route();
})();
