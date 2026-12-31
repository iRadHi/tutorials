/* =========================================================
   LABS – interactive activities. each lab: {name, run(el, topic) -> cleanup}
   ========================================================= */
function labHead(title, txt) { return '<h3 class="lt">' + title + '</h3><p class="li">' + txt + '</p>'; }
function loop(fn) { var last = performance.now(), id = setInterval(function () { var now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; fn(dt); }, 25); return function () { clearInterval(id); }; }
function flash(b, cls) { b.classList.remove('pgood', 'pbad'); void b.offsetWidth; b.classList.add(cls); }

/* ---- sorting game: one item at a time, tap the right bin ---- */
function sortLab(name, title, txt, bins, make) {
  return { name: name, run: function (el) {
    var items, i, ok, lock, tm;
    function start() { items = make(); i = 0; ok = 0; draw(); }
    function draw() {
      lock = false;
      if (i >= items.length) {
        el.innerHTML = labHead(title, 'סיימתם! מיינתם נכון <b>' + ok + ' מתוך ' + items.length + '</b> בניסיון הראשון.') + '<div class="nav"><span></span><button class="btn" id="ag">עוד סבב ↻</button></div>';
        $('#ag', el).onclick = start; if (ok >= items.length - 1) { Snd.win(); confetti(); addCoins(20); } return;
      }
      el.innerHTML = labHead(title, txt) + '<div class="qn">' + (i + 1) + ' מתוך ' + items.length + '</div><div class="sitem">' + items[i].h + '</div><div class="bins">' +
        bins.map(function (b, j) { return '<button class="bin" data-b="' + j + '" style="--c:' + b.c + '">' + b.n + '</button>'; }).join('') + '</div><div class="readout" id="ro">לאן זה שייך?</div>';
      var first = true;
      $$('.bin', el).forEach(function (b) { b.onclick = function () {
        if (lock) return;
        if (+b.dataset.b === items[i].b) { lock = true; Snd.correct(); if (first) { ok++; addCoins(1); } b.classList.add('good'); $('#ro', el).innerHTML = '✔ ' + items[i].e; tm = setTimeout(function () { i++; draw(); }, 1900); }
        else { Snd.wrong(); first = false; b.classList.add('bad'); $('#ro', el).innerHTML = 'לא בדיוק. נסו שוב.'; }
      }; });
    }
    start(); return function () { clearTimeout(tm); };
  } };
}
var labSortAtoms = sortLab('מיון חלקיקים', 'אטומים או מולקולות?', 'זו השאלה מעמ׳ 18 בספר. הסתכלו בחלקיק ומיינו.', [{ n: 'אטומים בודדים', c: '#F2A03D' }, { n: 'מולקולות', c: '#2FA0EA' }], function () {
  return SH(['N2', 'CO2', 'CH4', 'Ar', 'O2', 'H2', 'Ne', 'He', 'H2O']).map(function (k) { var m = MOLS[k], a = m.type === 'atom'; return { h: mol(k, 170) + '<b>' + m.n + '</b>', b: a ? 0 : 1, e: m.n + ': ' + (a ? 'אטום בודד.' : m.total + ' אטומים מחוברים – מולקולה.') }; });
});
var labSortComp = sortLab('מיון: יסוד או תרכובת', 'יסוד או תרכובת?', 'בדקו כמה <b>סוגים</b> של אטומים יש במולקולה.', [{ n: 'מולקולה של יסוד', c: '#4CBF5F' }, { n: 'מולקולה של תרכובת', c: '#EC5B78' }], function () {
  return SH(MOLK).map(function (k) { var m = MOLS[k], el = m.type === 'elem'; return { h: mol(k, 170) + '<b>' + m.n + ' ' + m.f + '</b>', b: el ? 0 : 1, e: el ? 'רק אטומי ' + BY[m.kinds[0]].n + ' – יסוד.' : m.kinds.map(function (s) { return BY[s].n; }).join(' ו') + ' – תרכובת.' }; });
});

/* ---- molecule builder ---- */
var labBuild = { name: 'בונים מולקולות', run: function (el) {
  var parts = [], miss = SH(['H2O', 'O2', 'CO2', 'CH4', 'H2', 'N2', 'Cl2']), mi = 0, tm;
  el.innerHTML = labHead('מפעל המולקולות', 'לחצו על אטומים כדי לחבר אותם. האפליקציה תזהה מה בניתם, ותגיד אם זה <b>יסוד</b> או <b>תרכובת</b>.') +
    '<div class="law" id="ms"></div><div class="stage build" id="st"></div><div class="atoms">' + ['H', 'O', 'C', 'N', 'Cl'].map(function (s) { return '<button class="abtn" data-a="' + s + '"><i style="background:' + AC[s] + '"></i>' + ltr('<b>' + s + '</b>') + ' ' + BY[s].n + '</button>'; }).join('') + '</div><div class="nav"><button class="btn ghost sm" id="un">↶ הסרת אטום</button><button class="btn ghost sm" id="cl">🗑 ניקוי</button></div><div class="readout" id="ro"></div>';
  function mission() { $('#ms', el).innerHTML = mi < miss.length ? '🎯 משימה ' + (mi + 1) + ' מתוך ' + miss.length + ': בנו מולקולה של <b>' + MOLS[miss[mi]].n + '</b> ' + MOLS[miss[mi]].f : '🏆 כל המשימות הושלמו! המשיכו לבנות חופשי.'; }
  function found() { var c = {}; parts.forEach(function (p) { c[p] = (c[p] || 0) + 1; }); return MOLK.filter(function (k) { var m = MOLS[k]; return m.total === parts.length && m.kinds.length === Object.keys(c).length && m.kinds.every(function (s) { return m.cnt[s] === c[s]; }); })[0]; }
  function draw() {
    var k = found(), ro = $('#ro', el), st = $('#st', el), n = parts.length, kinds = parts.filter(function (x, i) { return parts.indexOf(x) === i; });
    if (k) st.innerHTML = '<div class="popin">' + mol(k, 210) + '</div>';
    else st.innerHTML = '<svg class="fig" viewBox="0 0 330 100" width="330">' + parts.map(function (p, i) { return ball(p, 165 + (i - (n - 1) / 2) * 44, 50, .9); }).join('') + '</svg>';
    if (!n) ro.innerHTML = 'המיכל ריק. הוסיפו אטום.';
    else if (n === 1) ro.innerHTML = 'אטום בודד של ' + BY[parts[0]].n + '. הוסיפו עוד אטום כדי ליצור מולקולה.';
    else if (k) ro.innerHTML = '✔ זו מולקולה של <b>' + MOLS[k].n + '</b> ' + MOLS[k].f + ' – ' + (MOLS[k].type === 'elem' ? '<b>יסוד</b>, כי כל האטומים מאותו סוג.' : '<b>תרכובת</b>, כי יש ' + kinds.length + ' סוגי אטומים.');
    else ro.innerHTML = 'הצירוף הזה עדיין לא מולקולה שאני מכיר. ' + (kinds.length === 1 ? 'כרגע יש סוג אחד של אטומים.' : 'כרגע יש ' + kinds.length + ' סוגי אטומים.');
    if (k && k === miss[mi]) { Snd.correct(); addCoins(3); mi++; tm = setTimeout(function () { mission(); if (mi === miss.length) { Snd.win(); confetti(); } }, 1200); $('#ms', el).innerHTML = '🎉 מצוין! ' + MOLS[k].f; }
  }
  $$('.abtn', el).forEach(function (b) { b.onclick = function () { if (parts.length >= 6) return toast('עד 6 אטומים'); Snd.tap(); parts.push(b.dataset.a); draw(); }; });
  $('#un', el).onclick = function () { Snd.tap(); parts.pop(); draw(); };
  $('#cl', el).onclick = function () { Snd.tap(); parts = []; draw(); };
  mission(); draw(); return function () { clearTimeout(tm); };
} };

/* ---- memory game: symbol <-> name ---- */
var labMemory = { name: 'משחק זיכרון', run: function (el) {
  var tm;
  function start() {
    var set = SH(COMMON).slice(0, 8), cards = SH(set.map(function (e) { return { s: e.s, h: ltr('<b>' + e.s + '</b>') }; }).concat(set.map(function (e) { return { s: e.s, h: e.n }; }))), open = [], left = 8, moves = 0;
    el.innerHTML = labHead('זיכרון: שם וסימול', 'הפכו שני קלפים. זוג = <b>שם היסוד</b> ו<b>הסימול</b> שלו.') + '<div class="mem">' + cards.map(function (c, i) { return '<button class="mc" data-i="' + i + '">?</button>'; }).join('') + '</div><div class="readout" id="ro">מהלכים: 0</div><div class="nav"><span></span><button class="btn ghost sm" id="ag">משחק חדש ↻</button></div>';
    $('#ag', el).onclick = start;
    $$('.mc', el).forEach(function (b) { b.onclick = function () {
      if (open.length === 2 || b.classList.contains('up')) return;
      Snd.tap(); b.classList.add('up'); b.innerHTML = cards[b.dataset.i].h; open.push(b);
      if (open.length < 2) return;
      moves++; var a = cards[open[0].dataset.i], c = cards[b.dataset.i], ro = $('#ro', el);
      if (a.s === c.s) { open.forEach(function (x) { x.classList.add('good'); }); open = []; left--; Snd.correct(); addCoins(2); ro.innerHTML = '✔ ' + nm(BY[a.s]) + ' · מהלכים: ' + moves; if (!left) { Snd.win(); confetti(); ro.innerHTML = '🏆 כל הזוגות נמצאו ב־' + moves + ' מהלכים!'; } }
      else { ro.innerHTML = 'לא זוג · מהלכים: ' + moves; tm = setTimeout(function () { open.forEach(function (x) { x.classList.remove('up'); x.innerHTML = '?'; }); open = []; }, 1100); }
    }; });
  }
  start(); return function () { clearTimeout(tm); };
} };

/* ---- atom builder ---- */
var labAtom = { name: 'בונים אטום', run: function (el) {
  var p = 1, e = 1, mi = 0, tm, wait = false;
  var M = [['בנו אטום <b>ניטרלי</b> של ליתיום', 3, 3], ['בנו אטום <b>ניטרלי</b> של פחמן', 6, 6], ['בנו את היון של <b>פלואור</b> מהספר: 9 פרוטונים, 10 אלקטרונים', 9, 10], ['בנו את היון של <b>מגנזיום</b> מהספר: 12 פרוטונים, 10 אלקטרונים', 12, 10], ['בנו אטום <b>ניטרלי</b> של ניאון', 10, 10]];
  el.innerHTML = labHead('בונים אטום', 'הוסיפו והורידו פרוטונים ואלקטרונים. שימו לב: מה קובע <b>איזה יסוד</b> זה, ומה קובע אם הוא <b>ניטרלי</b>?') + '<div class="law" id="ms"></div><div class="abuild"><div id="fg"></div><div id="tl"></div></div>' +
    '<div class="pm"><span>🔴 פרוטונים</span><button class="btn berry sm" data-d="p-">−</button><b id="np"></b><button class="btn berry sm" data-d="p+">+</button></div><div class="pm"><span>🔵 אלקטרונים</span><button class="btn sm" data-d="e-">−</button><b id="ne"></b><button class="btn sm" data-d="e+">+</button></div><div class="readout" id="ro"></div>';
  function mission() { wait = false; $('#ms', el).innerHTML = mi < M.length ? '🎯 משימה ' + (mi + 1) + ' מתוך ' + M.length + ': ' + M[mi][0] : '🏆 כל המשימות הושלמו!'; }
  function draw() {
    var d = p - e, x = EL[p - 1];
    $('#fg', el).innerHTML = atomFig(p, e); $('#tl', el).innerHTML = tile(x.s, { big: 1 }); $('#np', el).textContent = p; $('#ne', el).textContent = e;
    $('#ro', el).innerHTML = p + ' פרוטונים ← היסוד הוא <b>' + x.n + '</b>.<br>' + (d === 0 ? 'פרוטונים = אלקטרונים ← האטום <b>ניטרלי</b>, מטען 0.' : d > 0 ? 'יש ' + d + ' פרוטונים יותר ← <b>יון חיובי</b>, מטען ' + ltr('+' + d) + '.' : 'יש ' + (-d) + ' אלקטרונים יותר ← <b>יון שלילי</b>, מטען ' + ltr('−' + (-d)) + '.');
    if (!wait && mi < M.length && p === M[mi][1] && e === M[mi][2]) { wait = true; Snd.correct(); addCoins(3); mi++; $('#ms', el).innerHTML = '🎉 מצוין!'; tm = setTimeout(function () { mission(); if (mi === M.length) { Snd.win(); confetti(); } }, 1300); }
  }
  $$('[data-d]', el).forEach(function (b) { b.onclick = function () { var k = b.dataset.d; Snd.tap(); if (k === 'p+') p = Math.min(20, p + 1); if (k === 'p-') p = Math.max(1, p - 1); if (k === 'e+') e = Math.min(20, e + 1); if (k === 'e-') e = Math.max(0, e - 1); draw(); }; });
  mission(); draw(); return function () { clearTimeout(tm); };
} };

/* ---- periodic table explorer ---- */
var FACTS = { H: 'הגז הקל ביותר, והיסוד הנפוץ ביותר ביקום.', He: 'ממלאים בו בלונים 🎈. התגלה קודם בשמש ורק אחר כך בכדור הארץ!', Li: 'נמצא בסוללות של טלפונים 🔋.', C: 'יהלום וגרפיט בעיפרון – שניהם פחמן.', N: 'כ־78% מהאוויר שסביבנו.', O: 'הגז שאנחנו צריכים לנשימה – כ־21% מהאוויר.', F: 'במשחת שיניים יש חומרים עם יונים של פלואור 🪥.', Ne: 'פולט אור אדום בנורות פרסום.', Na: 'חלק ממלח הבישול 🧂.', Mg: 'נשרף באור לבן מסנוור.', Al: 'נייר אלומיניום ופחיות שתייה.', Si: 'שבבי מחשב 💻. מתכת למחצה.', P: 'נמצא בעצמות ובשיניים.', S: 'צהובה, ונמצאת ליד הרי געש 🌋.', Cl: 'משמש לחיטוי מים בבריכות 🏊.', Ar: 'גז אציל, כמעט 1% מהאוויר.', K: 'בננות עשירות באשלגן 🍌.', Ca: 'בונה עצמות, ונמצא במוצרי חלב 🥛.', Ti: 'חזק וקל – במטוסים ובשתלים.', Fe: 'ממנו מייצרים פלדה. מחליד במגע עם אוויר ומים.', Cu: 'בתוך כבלי חשמל ⚡.', Zn: 'מצפים בו ברזל כדי שלא יחליד.', Br: 'האל־מתכת היחידה שהיא נוזל בטמפרטורת החדר.', Kr: 'סופרמן? לא – גז אציל אמיתי!', Ag: 'המוליכה הטובה ביותר של חשמל.', Sn: 'משמש להלחמות באלקטרוניקה.', I: 'הגוף צריך אותו לבלוטת התריס.', Xe: 'משמש בפנסים חזקים.', Cs: 'משמש בשעונים אטומיים ⏱️.', W: 'המתכת עם טמפרטורת ההיתוך הגבוהה ביותר.', Au: 'כמעט לא מגיב ולכן נשאר מבריק אלפי שנים 👑.', Hg: 'המתכת היחידה שהיא נוזל בטמפרטורת החדר.', Pb: 'מתכת כבדה ורעילה.', U: 'דלק בכורים גרעיניים.', Rn: 'גז אציל רדיואקטיבי.', Es: 'על שם אלברט איינשטיין.', Md: 'על שם מנדלייב.', Po: 'על שם פולין, המולדת של מארי קירי.' };
/* filters: f(e) picks elements, t explains the group */
var FILTERS = [
  { n: 'הכול', t: 'כל היסודות, לפי מספר אטומי עולה. <b>כתום</b> = מתכות, <b>ירוק</b> = אל־מתכות. לחצו על יסוד, או על מספר של שורה או טור.' },
  { n: 'מתכות', c: '#F6A04D', f: function (e) { return e.metal; }, t: '<b>מתכות</b> – במרכז ובצד שמאל. רובן כסופות ומבריקות, אפשר לרקע ולכופף אותן, והן מוליכות היטב חשמל וחום.' },
  { n: 'אל־מתכות', c: '#A5D34F', f: function (e) { return !e.metal; }, t: '<b>אל־מתכות</b> – בצד ימין (וגם מימן!). רובן לא מבריקות, נוטות להתפורר, ומוליכות גרוע חשמל וחום.' },
  { n: 'מתכות למחצה', c: '#FFC940', f: function (e) { return e.half; }, t: '<b>מתכות למחצה</b> – באזור המפגש בין המתכות לאל־מתכות. יש להן חלק מהתכונות של כל קבוצה. המפורסמת שבהן: צורן.' },
  { n: 'מתכות אלקליות', c: '#FF9A6B', f: function (e) { return e.fam === 'alk'; }, t: '<b>המתכות האלקליות</b> – טור 1, בלי מימן. רכות ופעילות מאוד: מגיבות עם מים ופולטות גז מימן. בטבע רק בתרכובות.' },
  { n: 'הלוגנים', c: '#4FC4C0', f: function (e) { return e.fam === 'hal'; }, t: '<b>ההלוגנים</b> – טור 7. אל־מתכות רעילות וצבעוניות, פעילות מאוד, ממולקולות של שני אטומים. שמם אומר "יוצרי מלח".' },
  { n: 'גזים אצילים', c: '#9AA5F2', f: function (e) { return e.fam === 'nob'; }, t: '<b>הגזים האצילים</b> – טור 8. כמעט אינם פעילים מבחינה כימית, ולכן נמצאים בטבע כאטומים בודדים.' },
  { n: 'מוצקים', c: '#C9B08A', f: function (e) { return e.state === 'מוצק'; }, t: '<b>מוצקים</b> בטמפרטורת החדר – רוב היסודות, ובהם כמעט כל המתכות.' },
  { n: 'נוזלים', c: '#6EC1E8', f: function (e) { return e.state === 'נוזל'; }, t: '<b>נוזלים</b> בטמפרטורת החדר – רק שניים: ברום (הלוגן) וכספית (מתכת).' },
  { n: 'גזים', c: '#E3B5F0', f: function (e) { return e.state === 'גז'; }, t: '<b>גזים</b> בטמפרטורת החדר – כולם אל־מתכות, ובהם כל הגזים האצילים.' }
];
function lineFilter(kind, n) { // a row or a column, picked by tapping its number
  if (kind === 'r') return { n: 'שורה ' + n, c: '#FFC940', f: function (e) { return e.row === n; }, t: '<b>שורה ' + n + '</b> = מחזור ' + n + '. המספר האטומי גדל משמאל לימין.' + (n > 5 ? ' חלק מהיסודות של השורה מוצגים בנפרד, למטה.' : '') };
  var k = FK.filter(function (f) { return FAM[f].col === n; })[0];
  return { n: 'טור ' + n, c: '#FFC940', f: function (e) { return e.col === n; }, t: '<b>טור ' + n + '</b> = משפחה כימית' + (k ? ': <b>' + FAM[k].n + '</b>' : '') + '. ליסודות באותו טור יש תכונות דומות.' + (n === 1 ? ' יוצא דופן: מימן, שאינו מתכת אלקלית.' : '') };
}
function elProps(e) { // properties, as described on p. 35, 39-40
  if (e.s === 'H') return ['אל־מתכת, אף שהוא בצד שמאל של הטבלה', 'גז הבנוי ממולקולות של שני אטומים', 'נמצא בטור 1, אבל אינו מתכת אלקלית'];
  if (e.fam === 'alk') return ['מתכת רכה, כסופה ומבריקה', 'מוליכה היטב חשמל', 'פעילה מאוד: מגיבה עם חמצן ועם מים, ונפלט גז מימן', 'בטבע נמצאת רק בתרכובות'];
  if (e.fam === 'hal') return ['אל־מתכת צבעונית ורעילה', 'בנוי ממולקולות של שני אטומים', 'פעיל מאוד: יוצר מלחים עם מתכות', 'בטבע נמצא רק בתרכובות'];
  if (e.fam === 'nob') return ['כמעט אינו פעיל מבחינה כימית', 'קיים בטבע כאטומים בודדים', 'אל־מתכת במצב גז'];
  if (e.half) return ['מתכת למחצה: יש לו חלק מתכונות המתכות וחלק מתכונות האל־מתכות', 'נמצא באזור המפגש בין שתי הקבוצות'];
  return e.metal ? ['לרוב המתכות יש ברק מתכתי', 'מתכות מוליכות היטב חשמל וחום', 'את רוב המתכות אפשר לרקע ולכופף'] : ['אל־מתכות הן בדרך כלל מוליכות גרועות של חשמל וחום', 'כשהן מוצקות, הן נוטות להישבר ולהתפורר'];
}
function elInfo(e) {
  function row(k, v) { return '<div><small>' + k + '</small><b>' + v + '</b></div>'; }
  return '<div class="einfo">' + tile(e.s, { big: 1 }) + '<div><b class="en">' + e.n + ' ' + sy(e.s) + '</b><div class="efacts">' +
    row('מספר אטומי', e.z) + row('פרוטונים', e.z) + row('אלקטרונים*', e.z) + row('סיווג', (e.metal ? 'מתכת' : 'אל־מתכת') + (e.half ? ' / מתכת למחצה' : '')) +
    row('משפחה', e.fam ? FAM[e.fam].n : e.col && e.s !== 'H' ? 'משפחת טור ' + e.col : '—') + row('שורה (מחזור)', e.row) + (IONP.indexOf(e) >= 0 || e.metal ? row('יוצר יונים', 'חיוביים') : IONN.indexOf(e) >= 0 ? row('יוצר יונים', 'שליליים') : e.fam === 'nob' ? row('יוצר יונים', 'כמעט שלא') : '') + row('טור', e.col || 'ללא מספר בספר') + row('בטמפרטורת החדר', e.state) +
    '</div><ul>' + elProps(e).map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul>' + (FACTS[e.s] ? '<div class="tip">💡 ' + FACTS[e.s] + '</div>' : '') + '<small>* באטום ניטרלי</small></div></div>';
}
/* the explorer itself: used in the lab and in the always-available window */
function explorer(el) {
  var cur = FILTERS[0], sel = null;
  el.innerHTML = '<div class="exbar"><input class="exq" type="search" placeholder="🔍 שם, סימול או מספר" aria-label="חיפוש יסוד"><div class="exf">' + FILTERS.map(function (f, i) { return '<button class="chip" data-i="' + i + '">' + (f.c ? '<i style="background:' + f.c + '"></i>' : '') + f.n + '</button>'; }).join('') + '</div></div><div class="readout ext"></div>' + '<div class="exgrid"><div class="ext2">' + ptable({ color: 'none', names: 1 }) + '</div><div class="exi"></div></div>';
  function paint() {
    var n = 0;
    $$('.pe', el).forEach(function (b) {
      var e = BY[b.dataset.s], on = !cur.f || cur.f(e); if (on) n++;
      b.style.background = cur.f ? (on ? cur.c : '') : e.metal ? '#F6A04D' : '#A5D34F';
      b.classList.toggle('dim', !on); b.classList.toggle('sel', e === sel);
    });
    $('.ext', el).innerHTML = cur.t + (cur.f ? ' <b>(' + n + ' יסודות)</b>' : '');
    $$('.chip', el).forEach(function (b) { b.classList.toggle('on', FILTERS[b.dataset.i] === cur); });
    $$('.pth', el).forEach(function (h) { h.classList.toggle('on', cur.n === 'שורה ' + h.dataset.r || cur.n === 'טור ' + h.dataset.c); });
  }
  function pick(e, center) {
    sel = e; paint(); $('.exi', el).innerHTML = '<button class="iconbtn exx" aria-label="סגירת הכרטיס">✕</button>' + elInfo(e);
    $('.exx', el).onclick = function () { Snd.tap(); sel = null; paint(); hint(); };
    if (center) { var w = $('.ptw', el), m = $('.pe.sel', el); w.scrollLeft = m.offsetLeft - w.clientWidth / 2; }
  }
  $$('.chip', el).forEach(function (b) { b.onclick = function () { Snd.tap(); cur = FILTERS[b.dataset.i]; paint(); }; });
  $$('.pth', el).forEach(function (h) { h.onclick = function () { Snd.tap(); cur = h.dataset.r ? lineFilter('r', +h.dataset.r) : lineFilter('c', +h.dataset.c); paint(); }; });
  $$('.pe', el).forEach(function (b) { b.onclick = function () { Snd.tap(); pick(BY[b.dataset.s]); }; });
  $('.exq', el).oninput = function () {
    var v = this.value.trim().toLowerCase(); if (!v) return;
    var hit = EL.filter(function (e) { return e.s.toLowerCase() === v || String(e.z) === v || e.n === v; })[0] || EL.filter(function (e) { return e.n.indexOf(v) === 0; })[0];
    if (hit) { cur = FILTERS[0]; pick(hit, true); }
  };
  function hint() { $('.exi', el).innerHTML = '<p class="li exhint">👆 לחצו על יסוד כדי לראות את כל המידע עליו</p>'; }
  hint(); paint();
}
var labExplore = { name: 'חוקרים את הטבלה', run: function (el) { el.innerHTML = labHead('הטבלה המחזורית', 'סננו לפי קבוצה, לחצו על יסוד, או על מספר של שורה או טור.') + '<div id="ex"></div>'; explorer($('#ex', el)); } };

/* the table in a window above any screen, so a quiz in progress is not lost */
function openTable() {
  if ($('.tbox')) return; Snd.tap();
  var d = document.createElement('div'), back = document.activeElement; d.className = 'tbox'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'הטבלה המחזורית');
  d.innerHTML = '<div class="tin"><div class="top"><span class="logo">🔬</span><div class="ttl">הטבלה המחזורית</div><button class="iconbtn" id="tx" aria-label="סגירה">✕</button></div><div class="wrap" id="tw"></div></div>';
  function close() { d.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', esc); if (back && back.focus) back.focus(); }
  function esc(e) { if (e.key === 'Escape') close(); }
  document.body.appendChild(d); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', esc);
  $('#tx', d).onclick = function () { Snd.tap(); close(); }; explorer($('#tw', d)); $('#tx', d).focus();
}

/* ---- 60-second hunt ---- */
var labHunt = { name: 'ציד יסודות ⏱️', run: function (el) {
  var stop = null;
  function intro() {
    el.innerHTML = labHead('ציד יסודות', 'יש לכם <b>60 שניות</b>. כל פעם תקבלו שורה וטור, שם או סימול – ותלחצו על היסוד הנכון. השיא שלכם: <b>' + (S.hunt || 0) + '</b>.') + '<div class="nav"><span></span><button class="btn sun" id="go">מתחילים! ⏱️</button></div>';
    $('#go', el).onclick = play;
  }
  function play() {
    var t = 60, sc = 0, cur, lastT = 60;
    el.innerHTML = '<div class="hud"><span>⏱️ <b id="tm">60</b></span><span>ניקוד: <b id="sc">0</b></span></div><div class="law" id="tk"></div>' + ptable({ color: 'none' }) + '<div class="readout" id="ro">לחצו על היסוד בטבלה.</div>';
    function nextT() { var e; var k = Math.random() < .5; do { e = P(k ? COMMON : LOCS); } while (e === cur); cur = e; $('#tk', el).innerHTML = k ? 'מצאו את <b>' + e.n + '</b>' : 'שורה <b>' + e.row + '</b>, טור <b>' + e.col + '</b>'; }
    $$('.pe', el).forEach(function (b) { b.onclick = function () {
      var x = BY[b.dataset.s];
      if (x === cur) { sc++; $('#sc', el).textContent = sc; Snd.coin(); flash(b, 'pgood'); $('#ro', el).innerHTML = '✔ ' + nm(x); nextT(); }
      else { Snd.wrong(); flash(b, 'pbad'); $('#ro', el).innerHTML = '✘ זה ' + nm(x) + ' – שורה ' + x.row + (x.col ? ', טור ' + x.col : '') + '. נסו שוב.'; }
    }; });
    nextT();
    stop = loop(function (dt) {
      t -= dt; var s = Math.ceil(t); if (s !== lastT) { lastT = s; $('#tm', el).textContent = Math.max(0, s); }
      if (t <= 0) { stop(); stop = null; var rec = sc > (S.hunt || 0); if (rec) S.hunt = sc; save(); if (sc) addCoins(sc * 2); if (rec) { Snd.win(); confetti(); } else Snd.lose(); intro(); $('.lt', el).innerHTML = 'מצאתם ' + sc + ' יסודות!' + (rec ? ' 🏆 שיא חדש' : ''); }
    });
  }
  intro(); return function () { if (stop) stop(); };
} };

/* ---- fill in the missing elements (first 20) ---- */
var labFill = { name: 'משלימים את הטבלה', run: function (el) {
  function start() {
    var set = EL.slice(0, 20), gone = SH(set).slice(0, 9).map(function (e) { return e.s; }), sel = null, left = 9;
    var g = '<div class="fill">'; for (var c = 1; c <= 8; c++) g += '<div class="pth" style="grid-row:1;grid-column:' + (c + 1) + '">' + c + '</div>'; for (var r = 1; r <= 4; r++) g += '<div class="pth" style="grid-column:1;grid-row:' + (r + 1) + '">' + r + '</div>';
    set.forEach(function (e) { var m = gone.indexOf(e.s) >= 0; g += '<button class="pe ' + (m ? 'hole' : '') + '" data-s="' + e.s + '" style="grid-row:' + (e.row + 1) + ';grid-column:' + (e.col + 1) + '">' + (m ? '?' : '<i>' + e.z + '</i><b>' + e.s + '</b>') + '</button>'; });
    el.innerHTML = labHead('משלימים את הטבלה', 'חסרים 9 מתוך 20 היסודות הראשונים. בחרו יסוד מלמטה, ואז לחצו על המקום שלו. רמז: המספרים האטומיים עולים בסדר.') + g + '</div><div class="figrow pool">' + SH(gone).map(function (s) { return '<button class="ptile" data-p="' + s + '">' + tile(s) + '</button>'; }).join('') + '</div><div class="readout" id="ro">בחרו יסוד מהרשימה.</div><div class="nav"><span></span><button class="btn ghost sm" id="ag">טבלה חדשה ↻</button></div>';
    var ro = $('#ro', el); $('#ag', el).onclick = start;
    $$('.ptile', el).forEach(function (b) { b.onclick = function () { Snd.tap(); sel = b; $$('.ptile', el).forEach(function (x) { x.classList.toggle('on', x === b); }); ro.innerHTML = 'איפה שמים את ' + nm(BY[b.dataset.p]) + '?'; }; });
    $$('.hole', el).forEach(function (b) { b.onclick = function () {
      if (!b.classList.contains('hole')) return; if (!sel) return toast('קודם בחרו יסוד מהרשימה');
      var e = BY[sel.dataset.p];
      if (b.dataset.s === e.s) { b.classList.remove('hole'); b.innerHTML = '<i>' + e.z + '</i><b>' + e.s + '</b>'; flash(b, 'pgood'); sel.remove(); sel = null; left--; Snd.correct(); addCoins(2); ro.innerHTML = '✔ ' + nm(e) + ' – שורה ' + e.row + ', טור ' + e.col + '.'; if (!left) { Snd.win(); confetti(); ro.innerHTML = '🏆 הטבלה שלמה!'; } }
      else { Snd.wrong(); flash(b, 'pbad'); ro.innerHTML = '✘ לא כאן. המספר האטומי של ' + e.n + ' הוא ' + e.z + ' – בין אילו מספרים הוא צריך להיות?'; }
    }; });
  }
  start();
} };

/* ---- metal test bench ---- */
var SAMPLES = [{ s: 'Al', c: '#C9D1DB', m: 1, l: 'כסוף ומבריק' }, { s: 'S', c: '#EFD23C', m: 0, l: 'צהוב ולא מבריק' }, { s: 'Cu', c: '#C9713A', m: 1, l: 'חום־אדמדם ומבריק' }, { s: 'I', c: '#3E3350', m: 0, l: 'כהה, מוצק שביר' }, { s: 'Fe', c: '#8D96A3', m: 1, l: 'אפור ומבריק (כשאין חלודה)' }, { s: 'Au', c: '#F2C230', m: 1, l: 'צהוב ומבריק' }];
var labMetal = { name: 'מעבדת בדיקה', run: function (el) {
  var i = 0, set = SH(SAMPLES), done, tests, ok = 0, tm;
  function draw() {
    var s = set[i]; done = false; tests = {};
    el.innerHTML = labHead('מתכת או אל־מתכת?', 'דגימה ' + (i + 1) + ' מתוך ' + set.length + '. בצעו בדיקות על היסוד המסתורי, ואז החליטו.') + '<div class="stage bench" id="st"></div><div class="surfs"><button class="chip" data-t="look">👀 הסתכלות</button><button class="chip" data-t="ham">🔨 מכת פטיש</button><button class="chip" data-t="el">⚡ חשמל</button><button class="chip" data-t="heat">🔥 חום</button></div><div class="readout" id="ro">בחרו בדיקה.</div><div class="bins"><button class="bin" data-b="1" style="--c:#E08A2E">מתכת</button><button class="bin" data-b="0" style="--c:#5C9E2E">אל־מתכת</button></div>';
    scene('');
    $$('[data-t]', el).forEach(function (b) { b.onclick = function () {
      if (done) return; var t = b.dataset.t; tests[t] = 1; b.classList.add('on'); scene(t);
      if (t === 'ham') Snd.thud(); else if (t === 'el' && s.m) Snd.sparkle(0, 5, .3); else Snd.tap();
      $('#ro', el).innerHTML = { look: '👀 ' + s.l + '.', ham: s.m ? '🔨 הדגימה <b>השתטחה</b> ולא נשברה – אפשר לרקע אותה.' : '🔨 הדגימה <b>התפוררה</b>.', el: s.m ? '⚡ הנורה <b>נדלקה</b> – הדגימה מוליכה חשמל.' : '⚡ הנורה <b>כבויה</b> – הדגימה אינה מוליכה חשמל.', heat: s.m ? '🔥 החום עבר <b>מהר</b> לקצה השני – מוליכה חום היטב.' : '🔥 הקצה השני נשאר קר – מוליכה חום גרוע.' }[t];
    }; });
    $$('.bin', el).forEach(function (b) { b.onclick = function () {
      if (done) return; if (Object.keys(tests).length < 2) return toast('בצעו לפחות 2 בדיקות לפני שמחליטים 🔬');
      done = true; var r = +b.dataset.b === s.m; b.classList.add(r ? 'good' : 'bad'); if (r) { ok++; Snd.correct(); addCoins(3); } else Snd.wrong();
      $('#ro', el).innerHTML = (r ? '✔ נכון! ' : '✘ לא. ') + 'זה ' + nm(BY[s.s]) + ' – <b>' + (s.m ? 'מתכת' : 'אל־מתכת') + '</b>. <button class="btn sm" id="nx">' + (i === set.length - 1 ? 'סיום' : 'הדגימה הבאה ←') + '</button>';
      $('#nx', el).onclick = function () { i++; if (i < set.length) return draw(); el.innerHTML = labHead('סיימתם!', 'זיהיתם נכון ' + ok + ' מתוך ' + set.length + ' דגימות.') + '<div class="nav"><span></span><button class="btn" id="ag">שוב ↻</button></div>'; if (ok >= set.length - 1) { Snd.win(); confetti(); } $('#ag', el).onclick = function () { i = 0; ok = 0; set = SH(SAMPLES); draw(); }; };
    }; });
  }
  function scene(t) {
    var s = set[i], h = '<svg class="fig" viewBox="0 0 320 160" width="320">', on = t === 'el' && s.m;
    if (t === 'el') h += '<path d="M120 110 H60 V40 H140 M200 110 H260 V40 H180" fill="none" stroke="#444" stroke-width="4"/><rect x="40" y="62" width="40" height="26" rx="4" fill="#2C9A48"/><text x="60" y="80" font-size="14" fill="#fff" text-anchor="middle">+ −</text>' + (on ? '<circle cx="160" cy="36" r="34" fill="#FFE27A" opacity=".6"/>' : '') + '<circle cx="160" cy="36" r="20" fill="' + (on ? '#FFD21F' : '#D9DEE6') + '" stroke="#666" stroke-width="3"/>';
    if (t === 'ham' && !s.m) h += [[110, 122, 9], [130, 112, 12], [152, 124, 8], [172, 114, 11], [196, 123, 9], [214, 126, 6], [96, 127, 5]].map(function (q) { return '<polygon points="' + (q[0] - q[2]) + ',' + (q[1] + q[2]) + ' ' + q[0] + ',' + (q[1] - q[2]) + ' ' + (q[0] + q[2]) + ',' + (q[1] + q[2]) + '" fill="' + s.c + '" stroke="#333"/>'; }).join('');
    else if (t === 'ham') h += '<rect x="82" y="122" width="156" height="13" rx="6" fill="' + s.c + '" stroke="#333" stroke-width="2"/>';
    else h += '<rect x="120" y="92" width="80" height="42" rx="8" fill="' + s.c + '" stroke="#333" stroke-width="2"/>' + (s.m ? '<path d="M130 102 L150 98" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>' : '');
    if (t === 'ham') h += '<g transform="rotate(-20 200 80)"><rect x="150" y="66" width="46" height="30" rx="4" fill="#5B6577"/><rect x="196" y="76" width="90" height="10" rx="4" fill="#B07A4A"/></g>';
    if (t === 'heat') h += '<text x="98" y="132" font-size="30" text-anchor="middle">🔥</text><text x="232" y="124" font-size="26" text-anchor="middle">' + (s.m ? '🥵' : '🥶') + '</text>';
    h += '<rect x="20" y="136" width="280" height="10" rx="4" fill="#B07A4A"/><text x="160" y="157" font-size="11" text-anchor="middle" fill="#4E5E80"></text></svg>';
    $('#st', el).innerHTML = h;
  }
  draw(); return function () { clearTimeout(tm); };
} };

/* ---- colour the table: tap everything that belongs ---- */
var labPaint = { name: 'צובעים משפחות', run: function (el) {
  var f = 0;
  function draw() {
    var k = FK[f], want = inFam(k), left = want.length, bad = 0;
    el.innerHTML = labHead('צובעים משפחה', 'לחצו על <b>כל</b> היסודות של <b>' + FAM[k].n + '</b>. יש ' + left + ' כאלה בטבלה.') + '<div class="surfs">' + FK.map(function (x, i) { return '<button class="chip ' + (i === f ? 'on' : '') + '" data-f="' + i + '">' + FAM[x].n + '</button>'; }).join('') + '</div>' + ptable({ color: 'none', names: 1 }) + '<div class="readout" id="ro">נמצאו 0 מתוך ' + left + '</div>';
    $$('[data-f]', el).forEach(function (b) { b.onclick = function () { Snd.tap(); f = +b.dataset.f; draw(); }; });
    $$('.pe', el).forEach(function (b) { b.onclick = function () {
      if (b.dataset.on) return; var e = BY[b.dataset.s];
      if (e.fam === k) { b.dataset.on = 1; b.style.background = FAM[k].c; b.classList.add('lt'); left--; Snd.coin(); $('#ro', el).innerHTML = '✔ ' + nm(e) + '. נמצאו ' + (want.length - left) + ' מתוך ' + want.length; if (!left) { Snd.win(); addCoins(bad ? 5 : 10); confetti(); $('#ro', el).innerHTML = '🏆 כל המשפחה: ' + names(want).join(', ') + (bad ? '' : ' – בלי אף טעות!'); } }
      else { bad++; Snd.wrong(); flash(b, 'pbad'); $('#ro', el).innerHTML = '✘ ' + (e.s === 'H' ? 'מלכודת! מימן בטור 1, אבל הוא אל־מתכת ולא שייך למתכות האלקליות.' : e.n + ' לא שייך למשפחה' + (e.col ? ' – הוא בטור ' + e.col : '') + '.'); }
    }; });
  }
  draw();
} };

/* ---- alkali metals in water ---- */
var labWater = { name: 'מתכות במים 💥', run: function (el) {
  var A = [{ s: 'Li', sp: 40, bub: 3, t: 'תוסס בעדינות. נפלט גז מימן.' }, { s: 'Na', sp: 95, bub: 6, t: 'מתרוצץ על המים ותוסס בחוזקה. נפלט גז מימן.' }, { s: 'K', sp: 170, bub: 10, fire: 1, t: 'מגיב בעוצמה רבה, והמימן שנפלט נדלק בלהבה סגלגלה!' }], stop = null;
  el.innerHTML = labHead('מה קורה כשמתכת אלקלית פוגשת מים?', 'הפילו כל מתכת למים, ואז נסו גם גז אציל. את הניסוי הזה עושים רק בסימולציה או בהדגמה של מורה – הוא מסוכן!') + '<div class="stage water ltrbox"><div class="wsurf"></div><div id="bb"></div><div id="mt"></div></div><div class="figrow">' + A.map(function (a, i) { return '<button class="ptile" data-a="' + i + '">' + tile(a.s) + '</button>'; }).join('') + '<button class="ptile" data-a="3">' + tile('Ar') + '</button></div><div class="readout" id="ro">בחרו יסוד.</div>';
  $$('[data-a]', el).forEach(function (b) { b.onclick = function () {
    if (stop) stop(); stop = null; var i = +b.dataset.a, mt = $('#mt', el), bb = $('#bb', el), W = $('.stage', el).clientWidth, ro = $('#ro', el); bb.innerHTML = ''; mt.innerHTML = '';
    $$('.ptile', el).forEach(function (x) { x.classList.toggle('on', x === b); });
    if (i === 3) { Snd.tap(); ro.innerHTML = 'ארגון הוא <b>גז אציל</b>. הזרמנו אותו למים ו... <b>לא קרתה שום תגובה</b> 😴. הוא כמעט אינו פעיל כימית.'; return; }
    var a = A[i], x = W / 2, d = 1, life = 5, y = -10, acc = 0; Snd.whoosh(); ro.innerHTML = '…';
    stop = loop(function (dt) {
      if (y < 60) { y = Math.min(60, y + 260 * dt); if (y === 60) { Snd.noise(0, 1.2 + i * .7, .06 + i * .07, 1500, 5000); ro.innerHTML = '<b>' + BY[a.s].n + '</b> (שורה ' + BY[a.s].row + '): ' + a.t + ' ← ' + (i === 0 ? 'עכשיו נסו את נתרן.' : i === 1 ? 'עכשיו נסו את אשלגן.' : 'ועכשיו נסו את ארגון, הגז האציל.'); } }
      else {
        life -= dt * (1 + i * .5); x += d * a.sp * dt; if (x < 30 || x > W - 30) { d = -d; x = Math.max(30, Math.min(W - 30, x)); } if (Math.random() < .02 * (i + 1)) d = -d;
        acc += dt * a.bub * 4; while (acc > 1) { acc--; var u = document.createElement('i'); u.className = 'bub'; u.style.left = x - 12 + Math.random() * 24 + 'px'; bb.appendChild(u); setTimeout(function (q) { q.remove(); }.bind(null, u), 900); }
      }
      if (life <= 0) { stop(); stop = null; mt.innerHTML = ''; return; }
      var r = 9 + life * 2.2; mt.innerHTML = '<div style="position:absolute;left:' + (x - r) + 'px;top:' + (y - r) + 'px;width:' + 2 * r + 'px;height:' + 2 * r + 'px;border-radius:45%;background:#C5CCD6;border:2px solid #7D8794"></div>' + (a.fire && y >= 60 ? '<div style="position:absolute;left:' + (x - 16) + 'px;top:' + (y - 52) + 'px;font-size:32px;filter:hue-rotate(250deg)">🔥</div>' : '');
    });
  }; });
  return function () { if (stop) stop(); };
} };

/* ---- noble gas lamps ---- */
var labNeon = { name: 'נורות ניאון 💡', run: function (el) {
  var G = [['Ne', '#FF4B2B', 'אדום־כתום'], ['He', '#FFC48A', 'ורדרד־צהבהב'], ['Ar', '#A98BFF', 'סגלגל'], ['Kr', '#DDE8FF', 'לבנבן'], ['Xe', '#6FA8FF', 'כחלחל']], g = 0, on = false;
  el.innerHTML = labHead('שלט ניאון', 'בחרו גז אציל, והפעילו את הזרם החשמלי. לכל גז יש <b>צבע אופייני</b>.') + '<div class="stage neon" id="st"></div><div class="surfs" id="gs"></div><div class="nav"><button class="btn sun" id="sw"></button></div><div class="readout" id="ro"></div>';
  function draw() {
    var x = G[g]; $('#st', el).innerHTML = '<div class="sign ' + (on ? 'lit' : '') + '" style="--n:' + x[1] + '">' + ltr(x[0]) + ' מדעים</div>';
    $('#gs', el).innerHTML = G.map(function (q, i) { return '<button class="chip ' + (i === g ? 'on' : '') + '" data-g="' + i + '">' + BY[q[0]].n + '</button>'; }).join('');
    $('#sw', el).innerHTML = on ? 'לכבות' : '⚡ להפעיל זרם';
    $('#ro', el).innerHTML = on ? 'זרם חשמלי עובר בגז <b>' + BY[x[0]].n + '</b> והוא פולט אור <b>' + x[2] + '</b>. הגז לא נשרף ולא מגיב – הוא גז אציל.' : 'אין זרם – אין אור.';
    $$('[data-g]', el).forEach(function (b) { b.onclick = function () { g = +b.dataset.g; Snd.tap(); draw(); }; });
  }
  $('#sw', el).onclick = function () { on = !on; if (on) Snd.sparkle(0, 6, .4); else Snd.tap(); draw(); };
  draw();
} };

/* ---- writing full answers ---- */
var OPEN = [
  { q: 'תלמיד אמר: "חמצן בנוי ממולקולות, ולכן הוא תרכובת". האם הוא צודק? נמקו.', a: 'התלמיד טועה. במולקולת חמצן יש שני אטומים, אבל שניהם מאותו סוג – אטומי חמצן. חומר הבנוי מסוג אחד של אטומים הוא יסוד. תרכובת בנויה משני סוגי אטומים או יותר.', c: ['כתבתי שהוא טועה', 'כתבתי שכל האטומים במולקולה מאותו סוג', 'כתבתי מהו יסוד או מהי תרכובת'] },
  { q: 'מדוע הגזים האצילים נמצאים בטבע כאטומים בודדים, ולא בתרכובות?', a: 'הגזים האצילים כמעט אינם פעילים מבחינה כימית. לכן הם לא מתחברים לאטומים אחרים, ונשארים אטומים בודדים.', c: ['כתבתי שהם כמעט אינם פעילים כימית', 'כתבתי שהם לא מתחברים לאטומים אחרים', 'השתמשתי במילת נימוק כמו "כי" או "לכן"'] },
  { q: 'מדוע לא נמצא בטבע גוש של נתרן טהור?', a: 'נתרן הוא מתכת אלקלית. מתכות אלקליות פעילות מאוד מבחינה כימית: הן מתרכבות בקלות עם חומרים אחרים, כמו חמצן ומים. לכן הן נמצאות בטבע רק בתרכובות.', c: ['כתבתי שנתרן הוא מתכת אלקלית', 'כתבתי שהוא פעיל מאוד / מתרכב בקלות', 'כתבתי שבטבע הוא נמצא בתרכובות'] },
  { q: 'קיבלתם גוש של יסוד לא ידוע. תארו שתי בדיקות שיעזרו לקבוע אם הוא מתכת, ומה תהיה התוצאה אם הוא אכן מתכת.', a: 'בדיקה ראשונה: מחברים את הגוש למעגל חשמלי עם סוללה ונורה. אם הוא מתכת, הנורה תידלק. בדיקה שנייה: מכים בו בפטיש. אם הוא מתכת, הוא ישתטח ולא יתפורר.', c: ['תיארתי שתי בדיקות שונות', 'כתבתי מה תהיה התוצאה בכל בדיקה', 'הבדיקות מתאימות לתכונות של מתכות (ברק, ריקוע, חשמל, חום)'] },
  { q: 'היסוד סלניום נמצא בטבלה מתחת לגפרית, באותו טור. מה אפשר לשער על התכונות שלו? נמקו.', a: 'אפשר לשער שתכונותיו דומות לתכונות של גפרית, כי שני היסודות נמצאים באותו טור. טור הוא משפחה כימית, וליסודות במשפחה יש תכונות דומות.', c: ['כתבתי שהתכונות יהיו דומות לגפרית', 'כתבתי שהם באותו טור / אותה משפחה', 'השתמשתי במילת נימוק כמו "כי"'] },
  { q: 'בחלקיק יש 12 פרוטונים ו־10 אלקטרונים. מאיזה יסוד הוא? האם הוא ניטרלי? הסבירו.', a: 'היסוד הוא מגנזיום, כי המספר האטומי הוא מספר הפרוטונים – 12. החלקיק אינו ניטרלי: יש בו יותר פרוטונים חיוביים מאלקטרונים שליליים, ולכן הוא יון חיובי.', c: ['כתבתי מגנזיום ונימקתי לפי מספר הפרוטונים', 'כתבתי שהוא לא ניטרלי / יון חיובי', 'השוויתי בין מספר הפרוטונים למספר האלקטרונים'] }
];
var labOpen = { name: 'כותבים תשובה מלאה', run: function (el) {
  var i = 0;
  function draw() {
    var o = OPEN[i];
    el.innerHTML = labHead('שאלה פתוחה ' + (i + 1) + ' מתוך ' + OPEN.length, 'כתבו תשובה מלאה – <b>טענה + ראיה + הסבר</b> – ואז השוו לתשובה לדוגמה.') + '<div class="law">' + o.q + '</div><textarea id="ta" rows="5" placeholder="התשובה שלי…"></textarea><div class="nav"><button class="btn ghost sm" id="pv" ' + (i ? '' : 'disabled') + '>→ הקודמת</button><button class="btn" id="sh">בדיקה עצמית</button><button class="btn ghost sm" id="nx" ' + (i < OPEN.length - 1 ? '' : 'disabled') + '>הבאה ←</button></div><div id="md"></div>';
    $('#pv', el).onclick = function () { Snd.tap(); i--; draw(); }; $('#nx', el).onclick = function () { Snd.tap(); i++; draw(); };
    $('#sh', el).onclick = function () {
      if ($('#ta', el).value.trim().length < 15) return toast('קודם כתבו תשובה 🙂'); Snd.tap(); this.disabled = true;
      $('#md', el).innerHTML = '<div class="fb ok"><b>תשובה לדוגמה</b>' + o.a + '</div><p><b>סמנו מה הופיע בתשובה שלכם:</b></p><div class="ctrl">' + o.c.map(function (c) { return '<label class="cb"><input type="checkbox"> ' + c + '</label>'; }).join('') + '</div><div class="readout" id="ro">0 מתוך ' + o.c.length + '</div>';
      var paid = false; $$('input[type=checkbox]', el).forEach(function (c) { c.onchange = function () { var n = $$('input:checked', el).length; $('#ro', el).innerHTML = n + ' מתוך ' + o.c.length + (n === o.c.length ? ' – תשובה מלאה! 🌟' : ' – מה חסר? נסו להוסיף לתשובה.'); if (n === o.c.length && !paid) { paid = true; Snd.correct(); addCoins(10); } }; });
    };
  }
  draw();
} };

/* ---- electron transfer between a metal and a non-metal ---- */
var labIon = { name: 'מעבירים אלקטרונים', run: function (el) {
  var PAIRS = [['Na', 'Cl', 1], ['K', 'F', 1], ['Mg', 'O', 2], ['Li', 'Br', 1], ['Ca', 'S', 2]], i = 0, moved;
  function draw() {
    var p = PAIRS[i], a = BY[p[0]], b = BY[p[1]], done = moved === p[2];
    function side(e, n) { var d = e.z - n; return '<div class="ionb"><div>' + tile(e.s) + '</div>' + atomFig(e.z, n) + '<b class="' + (d > 0 ? 'ip' : d < 0 ? 'in' : '') + '">' + (d > 0 ? 'יון חיובי ' + ltr('+' + d) : d < 0 ? 'יון שלילי ' + ltr('−' + -d) : 'ניטרלי') + '</b></div>'; }
    el.innerHTML = labHead('מי מוסר ומי מקבל?', 'משמאל <b>מתכת</b>, מימין <b>אל־מתכת</b>. העבירו ' + (p[2] === 1 ? 'אלקטרון אחד' : 'שני אלקטרונים, אחד אחרי השני') + ', וראו מה קורה למטען.') + '<div class="ions ltrbox">' + side(a, a.z - moved) + '<div class="iona">' + (done ? '✔' : '→') + '</div>' + side(b, b.z + moved) + '</div>' +
      '<div class="nav" style="justify-content:center">' + (done ? '<button class="btn sun" id="nx">' + (i < PAIRS.length - 1 ? 'הזוג הבא ←' : 'מהתחלה ↻') + '</button>' : '<button class="btn" id="mv">העברת אלקטרון 🔵</button>') + '</div><div class="readout">' +
      (!moved ? 'שני האטומים ניטרליים: בכל אחד מספר הפרוטונים שווה למספר האלקטרונים.' : '<b>' + a.n + '</b> מסר ← יש בו פחות אלקטרונים מפרוטונים ← <b>חיובי</b>.<br><b>' + b.n + '</b> קיבל ← יש בו יותר אלקטרונים מפרוטונים ← <b>שלילי</b>.' + (done ? '<br>מספר הפרוטונים לא השתנה, ולכן היסודות נשארו אותם יסודות.' : ' עוד אלקטרון אחד!')) + '</div>';
    if (done) $('#nx', el).onclick = function () { Snd.tap(); i = (i + 1) % PAIRS.length; moved = 0; draw(); };
    else $('#mv', el).onclick = function () { moved++; Snd.whoosh(); if (moved === p[2]) { Snd.correct(); addCoins(2); } draw(); };
  }
  moved = 0; draw();
} };

/* ---- the class worksheet: fill in the properties of each element ---- */
function sheetRow(e) { return { loc: e.metal ? (e.x <= 2 ? 'שמאל' : 'מרכז') : 'ימין', st: e.state, el: e.metal ? 'כן' : 'לא', heat: e.metal ? 'כן' : 'לא', sh: e.metal ? 'כן' : 'לא', ion: e.metal ? 'חיוביים' : 'שליליים' }; }
var SHEET_Q = [['loc', 'מיקום בטבלה', ['ימין', 'מרכז', 'שמאל']], ['st', 'מצב צבירה בטמפ׳ החדר', ['מוצק', 'נוזל', 'גז']], ['el', 'מוליך חשמל', ['כן', 'לא']], ['heat', 'מוליך חום', ['כן', 'לא']], ['sh', 'מבריק', ['כן', 'לא']], ['ion', 'יוצר יונים', ['חיוביים', 'שליליים']]];
var labSheet = { name: 'דף העבודה', run: function (el) {
  var SETS = [['אל־מתכות (כמו בדף)', SHEET], ['מתכות', 'Na Mg Fe Cu Ag Hg'.split(' ').map(function (s) { return BY[s]; })]], k = 0, i = 0, clean = 0;
  function pills() { return '<div class="surfs">' + SETS.map(function (s, j) { return '<button class="chip ' + (j === k ? 'on' : '') + '" data-k="' + j + '">' + s[0] + '</button>'; }).join('') + '</div>'; }
  function bindPills() { $$('[data-k]', el).forEach(function (b) { b.onclick = function () { Snd.tap(); k = +b.dataset.k; i = 0; clean = 0; draw(); }; }); }
  function draw() {
    var set = SETS[k][1], e = set[i], ans = {}, want = e && sheetRow(e);
    if (!e) {
      el.innerHTML = labHead('הדף המלא', 'מילאתם נכון בניסיון הראשון ' + clean + ' מתוך ' + set.length + ' יסודות. כך נראית הטבלה המלאה:') + pills() + '<div class="shw"><table class="tbl"><tr><th>מספר אטומי</th><th>יסוד</th>' + SHEET_Q.map(function (q) { return '<th>' + q[1] + '</th>'; }).join('') + '</tr>' + set.map(function (x) { var r = sheetRow(x); return '<tr><td>' + x.z + '</td><td>' + nm(x) + '</td>' + SHEET_Q.map(function (q) { return '<td>' + r[q[0]] + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div><div class="nav"><span></span><button class="btn" id="ag">שוב ↻</button></div>';
      if (clean >= set.length - 1) { Snd.win(); confetti(); } bindPills(); $('#ag', el).onclick = function () { i = 0; clean = 0; draw(); }; return;
    }
    var first = true, name = SH([e].concat(SH(set.filter(function (x) { return x !== e; })).slice(0, 2)));
    var Qs = [['nm', 'שם היסוד וסמל כימי', name.map(nm), nm(e)]].concat(SHEET_Q.map(function (q) { return [q[0], q[1], q[2], want[q[0]]]; }));
    el.innerHTML = labHead('ממלאים את דף העבודה', 'יסוד ' + (i + 1) + ' מתוך ' + set.length + '. בחרו תשובה בכל שורה ולחצו "בדיקה". אפשר להיעזר בכפתור הטבלה המחזורית.') + pills() + '<div class="law" style="text-align:center">מספר אטומי: <b>' + e.z + '</b></div>' +
      Qs.map(function (q, qi) { return '<div class="shq" data-q="' + qi + '"><b>' + q[1] + '</b><div class="surfs">' + q[2].map(function (o, oi) { return '<button class="chip" data-o="' + oi + '">' + o + '</button>'; }).join('') + '</div></div>'; }).join('') + '<div class="nav"><span></span><button class="btn" id="ck">בדיקה</button></div><div class="readout" id="ro">בחרו תשובה בכל 7 השורות.</div>';
    bindPills();
    $$('.shq', el).forEach(function (r) { $$('.chip', r).forEach(function (b) { b.onclick = function () { Snd.tap(); ans[r.dataset.q] = +b.dataset.o; $$('.chip', r).forEach(function (x) { x.classList.toggle('on', x === b); }); r.classList.remove('g', 'b'); }; }); });
    $('#ck', el).onclick = function () {
      if (Object.keys(ans).length < Qs.length) return toast('חסרות תשובות: ' + (Qs.length - Object.keys(ans).length));
      var bad = 0; Qs.forEach(function (q, qi) { var ok = q[2][ans[qi]] === q[3], r = $('.shq[data-q="' + qi + '"]', el); r.classList.toggle('g', ok); r.classList.toggle('b', !ok); if (!ok) bad++; });
      if (bad) { first = false; Snd.wrong(); $('#ro', el).innerHTML = '✘ יש ' + bad + ' לתיקון (באדום). רמז: ' + nm(e) + ' הוא <b>' + (e.metal ? 'מתכת' : 'אל־מתכת') + '</b>. ' + (e.metal ? 'מתכות מוליכות, מבריקות ומוסרות אלקטרונים.' : 'אל־מתכות מוליכות גרוע, אינן מבריקות ומקבלות אלקטרונים.'); return; }
      if (first) clean++; Snd.correct(); addCoins(first ? 5 : 2); this.disabled = true;
      $('#ro', el).innerHTML = '✔ הכול נכון! ' + nm(e) + ' יוצר יונים ' + want.ion + '. <button class="btn sm" id="nx">' + (i < set.length - 1 ? 'היסוד הבא ←' : 'לדף המלא') + '</button>';
      $('#nx', el).onclick = function () { Snd.tap(); i++; draw(); };
    };
  }
  draw();
} };

var LABS = { atom: [labSortAtoms], comp: [labBuild, labSortComp], sym: [labMemory], znum: [labAtom], table: [labExplore, labFill, labHunt], metal: [labMetal, labSheet], ion: [labIon, labSheet], fam: [labPaint, labWater, labNeon], lit: [labOpen] };
