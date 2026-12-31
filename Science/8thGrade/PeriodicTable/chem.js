/* =========================================================
   Chemistry data + figures: elements, periodic table, molecules
   Layout and Hebrew names follow the periodic table in the textbook (p. 31)
   ========================================================= */
function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function P(a) { return a[Math.floor(Math.random() * a.length)]; }
function SH(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function fmt(n) { return String(Math.round(n * 100) / 100); }
function ltr(s) { return '<span class="ltr">' + s + '</span>'; }

var RAW = 'H מימן,He הליום,Li ליתיום,Be בריליום,B בור,C פחמן,N חנקן,O חמצן,F פלואור,Ne ניאון,Na נתרן,Mg מגנזיום,Al אלומיניום,Si צורן,P זרחן,S גפרית,Cl כלור,Ar ארגון,K אשלגן,Ca סידן,Sc סקנדיום,Ti טיטניום,V ונדיום,Cr כרום,Mn מנגן,Fe ברזל,Co קובלט,Ni ניקל,Cu נחושת,Zn אבץ,Ga גליום,Ge גרמניום,As ארסן,Se סלניום,Br ברום,Kr קריפטון,Rb רובידיום,Sr סטרונציום,Y איטריום,Zr זירקוניום,Nb ניוביום,Mo מוליבדן,Tc טכנציום,Ru רותניום,Rh רודיום,Pd פלדיום,Ag כסף,Cd קדמיום,In אינדיום,Sn בדיל,Sb אנטימון,Te טלוריום,I יוד,Xe קסנון,Cs צסיום,Ba בריום,La לנתן,Ce צריום,Pr פרסאודימיום,Nd נאודימיום,Pm פרומתיום,Sm סמריום,Eu אירופיום,Gd גדוליניום,Tb טרביום,Dy דיספרוסיום,Ho הולמיום,Er ארביום,Tm תוליום,Yb איטרביום,Lu לוטציום,Hf הפניום,Ta טנטלום,W טונגסטן,Re רניום,Os אוסמיום,Ir אירידיום,Pt פלטינה,Au זהב,Hg כספית,Tl תליום,Pb עופרת,Bi ביסמוט,Po פולוניום,At אסטטין,Rn רדון,Fr פרנציום,Ra רדיום,Ac אקטיניום,Th תוריום,Pa פרוטקטיניום,U אורניום,Np נפטוניום,Pu פלוטוניום,Am אמריציום,Cm קיריום,Bk ברקליום,Cf קליפורניום,Es איינשטייניום,Fm פרמיום,Md מנדלביום,No נובליום,Lr לורנציום';
var NONMETALS = 'H He B C N O F Ne Si P S Cl Ar As Se Br Kr Te I Xe At Rn'.split(' '); // green in the book, p. 35
var HALFMETALS = 'B Si Ge As Sb Te'.split(' ');
var GASES = 'H He N O F Ne Cl Ar Kr Xe Rn'.split(' ');

/* x = drawn column (1-18), col = column number as in the book (1-8, only for the main columns) */
var EL = RAW.split(',').map(function (r, i) {
  var z = i + 1, p = r.split(' '), row, x, block = 0;
  if (z <= 2) { row = 1; x = z === 1 ? 1 : 18; }
  else if (z <= 18) { row = z <= 10 ? 2 : 3; var k = z - (row === 2 ? 2 : 10); x = k <= 2 ? k : k + 10; }
  else if (z <= 54) { row = z <= 36 ? 4 : 5; x = z - (row === 4 ? 18 : 36); }
  else { row = z <= 86 ? 6 : 7; var s = z - (row === 6 ? 54 : 86); if (s <= 2) x = s; else if (s <= 17) { x = s; block = 1; } else x = s - 14; }
  var col = block ? null : x <= 2 ? x : x >= 13 ? x - 10 : null, e = { z: z, s: p[0], n: p[1], row: row, x: x, col: col, block: block };
  e.metal = NONMETALS.indexOf(e.s) < 0;
  e.half = HALFMETALS.indexOf(e.s) >= 0;
  e.state = GASES.indexOf(e.s) >= 0 ? 'גז' : (e.s === 'Br' || e.s === 'Hg') ? 'נוזל' : 'מוצק';
  e.fam = e.s === 'H' ? null : col === 1 ? 'alk' : col === 7 ? 'hal' : col === 8 ? 'nob' : null;
  return e;
});
/* 104-118: not in the book's table, so shown only in the explorer and never asked about. metal: null = not known for sure */
var EXTRA = 'Rf רתרפורדיום,Db דובניום,Sg סיבורגיום,Bh בוהריום,Hs האסיום,Mt מייטנריום,Ds דרמשטטיום,Rg רנטגניום,Cn קופרניקיום,Nh ניהוניום,Fl פלרוביום,Mc מוסקוביום,Lv ליברמוריום,Ts טנסין,Og אוגנסון'.split(',').map(function (r, i) {
  var p = r.split(' '), x = i + 4;
  return { z: 104 + i, s: p[0], n: p[1], row: 7, x: x, col: x >= 13 ? x - 10 : null, block: 0, metal: i < 5 ? true : null, half: false, state: 'לא ידוע', fam: null, extra: 1 };
});
var BY = {}; EL.concat(EXTRA).forEach(function (e) { BY[e.s] = e; });
var FAM = {
  alk: { n: 'המתכות האלקליות', one: 'מתכת אלקלית', col: 1, c: '#F0703A' },
  hal: { n: 'ההלוגנים', one: 'הלוגן', col: 7, c: '#12807F' },
  nob: { n: 'הגזים האצילים', one: 'גז אציל', col: 8, c: '#4A56B8' }
};
// elements named on the exam pages (17-19, 28, 35, 39-40)
var COMMON = 'H He Li C N O F Ne Na Mg Al Si S Cl Ar K Fe Ag Au Hg Br I'.split(' ').map(function (s) { return BY[s]; });
var MAIN = EL.filter(function (e) { return e.col; });
function inFam(f) { return EL.filter(function (e) { return e.fam === f; }); }
function sy(s) { return ltr('<b>' + s + '</b>'); }
function nm(e) { return e.n + ' (' + sy(e.s) + ')'; }

/* one element tile, like in the book: atomic number, symbol, name */
function tile(s, o) {
  var e = BY[s]; o = o || {};
  return '<div class="tile' + (o.big ? ' big' : '') + '" style="--tc:' + tileCol(e) + '"><i>' + (o.noZ ? '' : o.z || e.z) + '</i><b>' + (o.noS ? '?' : e.s) + '</b><span>' + (o.noN ? '&nbsp;' : e.n) + '</span></div>';
}
function tileCol(e) { return e.extra ? '#6B7690' : e.fam ? FAM[e.fam].c : e.metal ? '#C77B1B' : '#3F9142'; }

/* full table, tappable.  o.color: 'none' | 'metal' | 'fam'; o.names: show names; o.pick(e): colour for a marked element, the table is then only a picture; o.all: add 104-118 */
function ptable(o) {
  o = o || {};
  var h = '<div class="ptw"><div class="pt ' + (o.names ? 'names' : '') + '">';
  for (var x = 1; x <= 18; x++) { var c = x <= 2 ? x : x >= 13 ? x - 10 : 0; if (c) h += '<div class="pth" data-c="' + c + '" style="grid-row:1;grid-column:' + (x + 1) + '">' + c + '</div>'; }
  for (var r = 1; r <= 7; r++) h += '<div class="pth" data-r="' + r + '" style="grid-column:1;grid-row:' + (r + 1) + '">' + r + '</div>';
  h += '<div class="ptx" style="grid-row:7;grid-column:4">57–71</div><div class="ptx" style="grid-row:8;grid-column:4">89–103</div><div class="ptgap" style="grid-row:9;grid-column:1"></div>';
  (o.all ? EL.concat(EXTRA) : EL).forEach(function (e) {
    var gr = e.block ? e.row + 4 : e.row + 1, bg = o.color === 'metal' ? (e.metal ? '#F6A04D' : '#A5D34F') : o.color === 'fam' ? (e.fam ? FAM[e.fam].c : '') : o.pick ? o.pick(e) : '';
    h += '<button class="pe' + (e.extra ? ' extra' : '') + (o.color === 'fam' && e.fam ? ' lt' : '') + (o.pick && bg ? ' hl' : '') + '"' + (o.pick ? ' disabled' : '') + ' data-s="' + e.s + '" style="grid-row:' + gr + ';grid-column:' + (e.x + 1) + (bg ? ';background:' + bg : '') + '"><i>' + e.z + '</i><b>' + e.s + '</b>' + (o.names ? '<span>' + e.n + '</span>' : '') + '</button>';
  });
  return h + '</div></div><div class="swipe">👈 גוללים את הטבלה הצידה 👉</div>';
}
/* full-size table picture for questions, with marked elements */
function ptFig(pick) { return '<div class="ptfig">' + ptable({ pick: pick }) + '</div>'; }
/* small table picture that fits a phone without scrolling. pick(e) -> colour or '' */
function ptMini(pick, extra) {
  var c = 18, s = '<svg class="fig" viewBox="0 0 346 196" width="700"><rect width="346" height="196" rx="8" fill="#1F2B47"/>';
  for (var x = 1; x <= 18; x++) { var k = x <= 2 ? x : x >= 13 ? x - 10 : 0; if (k) s += '<text x="' + (18 + (x - .5) * c) + '" y="12" font-size="10" font-weight="700" fill="#FFC940" text-anchor="middle">' + k + '</text>'; }
  for (var r = 1; r <= 7; r++) s += '<text x="9" y="' + (17 + (r - .5) * c + 4) + '" font-size="10" font-weight="700" fill="#FFC940" text-anchor="middle">' + r + '</text>';
  EL.forEach(function (e) {
    var px = 18 + (e.x - 1) * c, py = 17 + ((e.block ? e.row + 2.3 : e.row) - 1) * c, col = pick(e);
    s += '<rect x="' + (px + .7) + '" y="' + (py + .7) + '" width="16.6" height="16.6" rx="2.5" fill="' + (col || '#E6ECF5') + '"/><text x="' + (px + 9) + '" y="' + (py + 12.3) + '" font-size="9" font-weight="700" fill="' + (col ? '#111' : '#7A88A5') + '" text-anchor="middle">' + e.s + '</text>';
  });
  return s + (extra || '') + '</svg>';
}

/* ---------- molecules: those on p. 18, plus chlorine (p. 39) ---------- */
var AC = { H: '#C9CED6', O: '#D22F2F', C: '#33363D', N: '#2F55C8', Cl: '#3DA64B', He: '#F2A03D', Ne: '#A763C9', Ar: '#1F7A5A', S: '#E5C32B' };
var AR = { H: 15, O: 22, C: 23, N: 22, Cl: 25, He: 15, Ne: 19, Ar: 27, S: 24 };
/* a: [atom, x, y] around the centre; f: formula; el: made of one kind of atom */
var MOLS = {
  He: { n: 'הליום', a: [['He', 0, 0]] }, Ne: { n: 'ניאון', a: [['Ne', 0, 0]] }, Ar: { n: 'ארגון', a: [['Ar', 0, 0]] },
  H2: { n: 'מימן', a: [['H', -11, 0], ['H', 11, 0]] },
  O2: { n: 'חמצן', a: [['O', -16, 0], ['O', 16, 0]] },
  N2: { n: 'חנקן', a: [['N', -15, 0], ['N', 15, 0]] },
  Cl2: { n: 'כלור', a: [['Cl', -19, 0], ['Cl', 19, 0]] },
  H2O: { n: 'מים', a: [['H', -20, 15], ['H', 20, 15], ['O', 0, -3]] },
  CO2: { n: 'פחמן דו־חמצני', a: [['O', -32, 0], ['O', 32, 0], ['C', 0, 0]] },
  CH4: { n: 'מתאן', a: [['H', 0, -28], ['H', -27, 9], ['H', 27, 9], ['C', 0, 0], ['H', 0, 17]] }
};
Object.keys(MOLS).forEach(function (k) {
  var m = MOLS[k], cnt = {}; m.k = k; m.a.forEach(function (x) { cnt[x[0]] = (cnt[x[0]] || 0) + 1; });
  m.cnt = cnt; m.kinds = Object.keys(cnt); m.total = m.a.length; m.type = m.total === 1 ? 'atom' : m.kinds.length === 1 ? 'elem' : 'comp';
  m.f = ltr('<b>' + k.replace(/(\d)/g, '<sub>$1</sub>') + '</b>');
});
function ball(s, x, y, k) {
  var r = AR[s] * (k || 1);
  return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + AC[s] + '" stroke="#1F2B47" stroke-opacity=".45" stroke-width="1.2"/><circle cx="' + (x - r * .32) + '" cy="' + (y - r * .35) + '" r="' + r * .26 + '" fill="#fff" opacity=".55"/>';
}
function molG(k, x, y, sc) { sc = sc || 1; return MOLS[k].a.map(function (a) { return ball(a[0], x + a[1] * sc, y + a[2] * sc, sc); }).join(''); }
function mol(k, w) { w = w || 120; return '<svg class="fig" viewBox="-62 -48 124 96" width="' + w + '" height="' + w * 96 / 124 + '">' + molG(k, 0, 0) + '</svg>'; }
function molRow(ks, labels) { return '<div class="figrow">' + ks.map(function (k) { return '<div class="molc">' + mol(k, 96) + '<small>' + (labels === false ? '' : MOLS[k].n + ' ' + MOLS[k].f) + '</small></div>'; }).join('') + '</div>'; }
/* particles in a container */
function particles(k, w) {
  var s = '<svg class="fig" viewBox="0 0 240 150" width="' + (w || 230) + '"><rect x="2" y="2" width="236" height="146" rx="16" fill="#F3F7FF" stroke="#AFC6E2" stroke-width="3"/>';
  [[45, 38], [122, 34], [198, 44], [40, 108], [118, 96], [196, 112]].forEach(function (p) { s += molG(k, p[0], p[1], .62); });
  return s + '</svg>';
}
/* atom drawing: nucleus with p protons, cloud with e electrons (as on p. 28) */
function atomFig(p, e, noLab) {
  var s = '<svg class="fig" viewBox="0 0 220 200" width="220" height="200"><defs><radialGradient id="cloud"><stop offset="0" stop-color="#B24AA8" stop-opacity=".85"/><stop offset="1" stop-color="#B24AA8" stop-opacity=".08"/></radialGradient></defs><circle cx="110" cy="100" r="94" fill="url(#cloud)"/>';
  var n = Math.min(e, 20), i, a, r;
  for (i = 0; i < n; i++) { a = i * 2.4; r = 46 + (i % 4) * 13; s += '<circle cx="' + (110 + r * Math.cos(a)) + '" cy="' + (100 + r * Math.sin(a)) + '" r="4.5" fill="#2F7FEA" stroke="#fff"/>'; }
  n = Math.min(p, 20);
  for (i = n - 1; i >= 0; i--) { a = i * 2.4; r = 5.2 * Math.sqrt(i); s += '<circle cx="' + (110 + r * Math.cos(a)) + '" cy="' + (100 + r * Math.sin(a)) + '" r="5.5" fill="#E5484D" stroke="#fff" stroke-width=".8"/>'; }
  if (!noLab) s += '<text x="4" y="18" font-size="16" font-weight="800" fill="#C5303A">' + p + 'p⁺</text><text x="216" y="18" font-size="16" font-weight="800" text-anchor="end" fill="#1B5FC0">' + e + 'e⁻</text>';
  return s + '</svg>';
}
