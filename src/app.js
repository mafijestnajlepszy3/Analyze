// ================== Analizator partii – logika aplikacji ==================
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const MATE = 100000;
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const P_NOM = { p: 'pionek', n: 'skoczek', b: 'goniec', r: 'wieża', q: 'hetman', k: 'król' };
const P_ACC = { p: 'pionka', n: 'skoczka', b: 'gońca', r: 'wieżę', q: 'hetmana', k: 'króla' };
const P_GEN = { p: 'pionka', n: 'skoczka', b: 'gońca', r: 'wieży', q: 'hetmana', k: 'króla' };
const FIG = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' };
const fig = san => san.replace(/^[KQRBN]/, m => FIG[m]).replace(/=([QRBN])/, (_, p) => '=' + FIG[p]);

// ---------- klasyfikacje (jak w chess.com) ----------
const CL = {
  brilliant: { pl: 'Genialny', en: 'Brilliant', c: '#26c2a3', g: '!!', ph: 'genialny ruch' },
  great: { pl: 'Wspaniały', en: 'Great', c: '#749bbf', g: '!', ph: 'wspaniały (kluczowy) ruch' },
  best: { pl: 'Najlepszy', en: 'Best', c: '#81b64c', g: 'star', ph: 'najlepszy ruch' },
  excellent: { pl: 'Bardzo dobry', en: 'Excellent', c: '#81b64c', g: 'thumb', ph: 'bardzo dobry ruch' },
  good: { pl: 'Dobry', en: 'Good', c: '#95b776', g: 'check', ph: 'dobry ruch' },
  tricky: { pl: 'Podchwytliwy', en: 'Tricky', c: '#d97ab7', g: '!?', ph: 'podchwytliwy ruch' },
  book: { pl: 'Książkowy', en: 'Book', c: '#d5a47d', g: 'book', ph: 'ruch książkowy' },
  forced: { pl: 'Wymuszony', en: 'Forced', c: '#97a0a8', g: 'arrow', ph: 'ruch wymuszony' },
  inaccuracy: { pl: 'Niedokładność', en: 'Inaccuracy', c: '#f7c631', g: '?!', ph: 'niedokładność' },
  mistake: { pl: 'Błąd', en: 'Mistake', c: '#ffa459', g: '?', ph: 'błąd' },
  miss: { pl: 'Przeoczenie', en: 'Miss', c: '#ff7769', g: 'x', ph: 'przeoczenie' },
  blunder: { pl: 'Poważny błąd', en: 'Blunder', c: '#fa412d', g: '??', ph: 'poważny błąd' },
};
const ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'tricky', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
function icon(cls) {
  const m = CL[cls]; if (!m) return '';
  let g;
  switch (m.g) {
    case 'star': g = '<path fill="#fff" d="M10 3.6l1.9 4 4.3.5-3.2 3 .9 4.3L10 13.2l-3.9 2.2.9-4.3-3.2-3 4.3-.5z"/>'; break;
    case 'thumb': g = '<path fill="#fff" d="M4.5 9.2h2.6v6.6H4.5zM8.2 9.2l2.6-5c1.3 0 1.8.9 1.5 2.2l-.4 1.9h3.2c.9 0 1.5.8 1.3 1.7l-1 4.6c-.2.7-.8 1.2-1.5 1.2H8.2z"/>'; break;
    case 'check': g = '<path d="M5.5 10.4l3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'; break;
    case 'book': g = '<path fill="#fff" d="M4.5 5.5c1.8-.9 3.7-.9 5 .3v9.4c-1.4-1-3.2-1-5-.3zM15.5 5.5c-1.8-.9-3.7-.9-5 .3v9.4c1.4-1 3.2-1 5-.3z"/>'; break;
    case 'arrow': g = '<path d="M5 10h9M10.5 6l4 4-4 4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'; break;
    case 'x': g = '<path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'; break;
    default: g = `<text x="10" y="14.4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${m.g.length > 1 ? 10.5 : 13}" fill="#fff">${m.g}</text>`;
  }
  return `<svg viewBox="0 0 20 20" class="ic" aria-label="${m.pl}"><circle cx="10" cy="10" r="9.5" fill="${m.c}"/>${g}</svg>`;
}

// ---------- ocena / szanse ----------
const wp = e => e >= MATE / 2 ? 1 : e <= -MATE / 2 ? 0 : 1 / (1 + Math.exp(-0.00368208 * e));
const isMate = e => Math.abs(e) >= MATE / 2;
const mateN = e => MATE - Math.abs(e);
function fmtEv(e) {
  if (e == null) return '…';
  if (isMate(e)) { const n = mateN(e); return n === 0 ? (e > 0 ? '1-0' : '0-1') : (e > 0 ? 'M' : '-M') + n; }
  const v = e / 100; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
}
function descr(eM) { // eM: z perspektywy gracza
  if (isMate(eM)) { const n = mateN(eM); if (n === 0) return eM > 0 ? 'wygrana partia' : 'przegrana partia'; return eM > 0 ? `mat w ${n}` : `przeciwnik ma mata w ${n}`; }
  if (eM >= 300) return 'wygrywającą przewagę'; if (eM >= 120) return 'wyraźną przewagę'; if (eM >= 50) return 'lekką przewagę';
  if (eM > -50) return 'równą pozycję'; if (eM > -120) return 'lekko gorszą pozycję'; if (eM > -300) return 'wyraźnie gorszą pozycję'; return 'przegraną pozycję';
}

// ---------- silnik Stockfish (WASM w Web Workerze) ----------
class Engine {
  constructor(full) { // full: {url, threads, hash} – pełny Stockfish 19 z folderu engine/, albo null – wbudowana wersja lite
    if (full && full.native) this.w = nativeWorker(); // aplikacja .exe: natywny Stockfish przez Electron
    else if (full && full.js) { // pełny silnik pobrany do pamięci: JS jako tekst, WASM jako bajty
      const pre = `const __W=new Promise(r=>{self.addEventListener('message',function h(e){if(e.data&&e.data.__wasm){self.removeEventListener('message',h);e.stopImmediatePropagation();r(e.data.__wasm)}})});` +
        `const __f=self.fetch;self.fetch=function(u,o){if(String(u&&u.url||u).includes('.wasm'))return __W.then(b=>new Response(b,{status:200,headers:{'Content-Type':'application/wasm'}}));return __f.apply(this,arguments)};\n`;
      this.w = new Worker(URL.createObjectURL(new Blob([pre, full.js], { type: 'application/javascript' })) + '#engine.wasm');
      const copy = full.wasm.slice(0); this.w.postMessage({ __wasm: copy }, [copy]);
    }
    else if (full) this.w = new Worker(full.url);
    else {
    const pre = `const __B="${window.SF_WASM_B64}";const __W=(()=>{const s=atob(__B);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u})();` +
      `const __f=self.fetch;self.fetch=function(u,o){if(String(u&&u.url||u).includes('.wasm'))return Promise.resolve(new Response(__W,{status:200,headers:{'Content-Type':'application/wasm'}}));return __f.apply(this,arguments)};\n`;
    const url = URL.createObjectURL(new Blob([pre, atob(window.SF_JS_B64)], { type: 'application/javascript' }));
    this.w = new Worker(url + '#engine.wasm');
    }
    this.ls = new Set(); this.q = Promise.resolve(); this.running = false; this.mpv = 0;
    this.w.onmessage = e => { const t = String(e.data); for (const f of [...this.ls]) f(t); };
    this.w.onerror = e => { console.error(e); setEngState('Błąd silnika: ' + (e.message || 'nieznany')); };
    this.ready = this.wait('uci', 'uciok').then(() => {
      this.send('setoption name Hash value ' + (full ? full.hash : 64));
      if (full && full.threads > 1) this.send('setoption name Threads value ' + full.threads);
      return this.wait('isready', 'readyok');
    });
    this.ready = Promise.race([this.ready, new Promise((_, rej) => this.w.addEventListener('error', e => rej(new Error(e.message || 'nie udało się wczytać silnika'))))]);
  }
  send(c) { this.w.postMessage(c); }
  wait(c, tok) { return new Promise(r => { const f = l => { if (l.startsWith(tok)) { this.ls.delete(f); r(); } }; this.ls.add(f); this.send(c); }); }
  stop() { if (this.running) this.send('stop'); }
  search(fen, { depth = 16, multipv = 2, alive = () => true, onInfo, searchmoves, movetime } = {}) {
    const run = async () => {
      await this.ready;
      if (!alive()) return null;
      if (this.mpv !== multipv) { this.send('setoption name MultiPV value ' + multipv); this.mpv = multipv; }
      return new Promise(res => {
        const lines = []; let maxD = 0;
        const f = l => {
          if (l.startsWith('info') && l.includes(' pv ')) {
            const p = parseInfo(l); if (!p) return;
            lines[p.multipv - 1] = p; if (p.multipv === 1) maxD = p.depth;
            onInfo && onInfo(lines.filter(Boolean), maxD);
          } else if (l.startsWith('bestmove')) { this.ls.delete(f); this.running = false; res({ lines: lines.filter(Boolean), depth: maxD }); }
        };
        this.ls.add(f); this.running = true;
        this.send('position fen ' + fen); this.send('go depth ' + depth + (movetime ? ' movetime ' + Math.round(movetime) : '') + (searchmoves ? ' searchmoves ' + searchmoves : ''));
      });
    };
    const p = this.q.then(run); this.q = p.catch(() => { }); return p;
  }
}
// Udaje Web Workera, ale komendy idą do natywnego Stockfisha uruchomionego przez aplikację desktopową.
function nativeWorker() {
  const ne = window.nativeEngine, errs = [];
  const w = { onmessage: null, onerror: null, postMessage: c => ne.send(c), addEventListener: (t, f) => { if (t === 'error') errs.push(f); } };
  const off1 = ne.onLines(ls => { for (const l of ls) w.onmessage && w.onmessage({ data: l }); });
  const off2 = ne.onExit(code => { const e = { message: 'silnik zakończył pracę (' + code + ')' }; errs.forEach(f => f(e)); w.onerror && w.onerror(e); });
  w.terminate = () => { off1(); off2(); ne.kill(); };
  return w;
}
function parseInfo(l) {
  const t = l.split(' '), o = { multipv: 1 };
  for (let i = 0; i < t.length; i++) {
    switch (t[i]) {
      case 'depth': o.depth = +t[++i]; break;
      case 'multipv': o.multipv = +t[++i]; break;
      case 'score': o.type = t[++i]; o.val = +t[++i]; break;
      case 'pv': o.pv = t.slice(i + 1); i = t.length; break;
    }
  }
  return o.pv && o.pv.length && o.type ? o : null;
}
const toWhite = (p, turn) => { const s = p.type === 'mate' ? (p.val > 0 ? MATE - p.val : p.val < 0 ? -MATE - p.val : -MATE) : p.val; return turn === 'w' ? s : -s; };

let engine;
const cache = new Map(); // fen -> {depth, lines:[{pv, ev}], ev}
function terminal(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return { depth: 99, lines: [], ev: c.turn() === 'w' ? -MATE : MATE, over: true };
  if (c.isStalemate() || c.isInsufficientMaterial() || c.isThreefoldRepetition?.() || c.isDraw()) return { depth: 99, lines: [], ev: 0, over: true };
  return null;
}
const rootCache = new Map(); // fen|ruch -> {depth, ev}
async function playedEval(par, nd, depth, alive, movetime = 0) { // ocena zagranego ruchu w wyszukiwaniu z pozycji przed ruchem
  const A = cache.get(par.fen); if (!A || !A.lines.length || !nd.move) return;
  const lan = nd.move.lan; if (A.lines.some(l => l.pv[0] === lan)) return;
  if (terminal(nd.fen)) return;
  const key = par.fen + '|' + lan, c = rootCache.get(key);
  if (c && c.depth >= Math.min(depth, A.depth)) { nd.rootE = c.ev; nd.rootPv = c.pv; return; }
  const r = await engine.search(par.fen, { depth: Math.min(depth, A.depth), multipv: 1, alive, searchmoves: lan, movetime: movetime / 2 });
  if (!r || !r.lines.length || r.lines[0].pv[0] !== lan) return;
  const ev = toWhite(r.lines[0], par.fen.split(' ')[1]);
  rootCache.set(key, { depth: r.depth, ev, pv: r.lines[0].pv }); nd.rootE = ev; nd.rootPv = r.lines[0].pv;
}
async function analyze(fen, depth, mpv, alive = () => true, movetime = 0) {
  const legal = new Chess(fen).moves().length;
  const c = cache.get(fen);
  // wynik z limitem czasu też się liczy, jeśli był szukany z co najmniej takimi limitami
  const enough = c && (c.depth >= depth || (c.req >= depth && (!c.mt || (movetime && c.mt >= movetime))));
  if (c && (c.over || (enough && c.lines.length >= Math.min(mpv, legal)))) return c;
  const t = terminal(fen); if (t) { cache.set(fen, t); return t; }
  const r = await engine.search(fen, { depth, multipv: mpv, alive, movetime });
  if (!r || !r.lines.length) return c || null;
  const turn = fen.split(' ')[1];
  const res = { depth: r.depth, req: depth, mt: movetime, lines: r.lines.map(p => ({ pv: p.pv, ev: toWhite(p, turn) })), ev: toWhite(r.lines[0], turn) };
  if (!c || res.depth >= c.depth || res.lines.length > c.lines.length) cache.set(fen, res);
  return cache.get(fen);
}

// ---------- narzędzia szachowe ----------
function uciToMove(fen, uci) { try { const c = new Chess(fen); return c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; } }
function sanLine(fen, pv, n = 8) {
  const c = new Chess(fen); const out = [];
  for (const u of pv.slice(0, n)) {
    let m; try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    const num = m.color === 'w' ? `${c.moveNumber() - 0}. ` : (out.length === 0 ? `${c.moveNumber() - 1}… ` : '');
    out.push(num + fig(m.san));
  }
  return out.join(' ');
}
function material(c) { let s = 0; for (const row of c.board()) for (const p of row) if (p && p.type !== 'k') s += (p.color === 'w' ? 1 : -1) * VAL[p.type]; return s; }
function seeGain(c, sq) { // zysk strony na ruchu z bicia na polu sq
  const tgt = c.get(sq); if (!tgt) return 0;
  const caps = c.moves({ verbose: true }).filter(m => m.to === sq && m.captured && (!m.promotion || m.promotion === 'q'));
  if (!caps.length) return 0;
  caps.sort((a, b) => VAL[a.piece] - VAL[b.piece]);
  c.move(caps[0]); const g = VAL[tgt.type] - seeGain(c, sq); c.undo();
  return Math.max(0, g);
}
function sacrifice(fenBefore, move, minNet = 2) { // czy ruch oddaje materiał (minNet: ile netto w pionach)
  const c = new Chess(fenBefore); c.move({ from: move.from, to: move.to, promotion: move.promotion });
  const capV = move.captured ? VAL[move.captured] : 0;
  let best = null;
  for (const row of c.board()) for (const p of row) {
    if (!p || p.color !== move.color || p.type === 'k' || p.type === 'p') continue;
    const g = seeGain(c, p.square);
    if (g - capV >= minNet && (!best || g > best.g)) best = { g, sq: p.square, type: p.type };
  }
  return best;
}

// ---------- stan partii ----------
let main = [{ fen: START }]; // węzły: {fen, move, cls, expl, acc}
let vari = null;             // {base, nodes:[]}
let cur = { v: false, i: 0 };
let flipped = false, showArrows = true, reviewing = false, reviewGen = 0, workGen = 0;
let meta = null; // informacje o partii
let sel = null;  // zaznaczone pole
const node = () => cur.v ? vari.nodes[cur.i] : main[cur.i];
const parentOf = (v, i) => v ? (i === 0 ? main[vari.base] : vari.nodes[i - 1]) : main[i - 1];
const parent = () => parentOf(cur.v, cur.i);

const OPEN = window.OPENINGS || {};
const opKey = fen => fen.split(' ').slice(0, 3).join(' ');

// ---------- klasyfikacja ruchu ----------
// Krzywa szans zależna od rankingu (jak „Expected Points” w chess.com): u słabszych graczy przewaga
// mniej pewnie wygrywa partię, więc krzywa jest łagodniejsza. ~1500+ = krzywa lichess.
const kOf = elo => elo > 0 ? (0.25 + 0.118 * Math.max(0, Math.min(1, (elo - 400) / 2100))) / 100 : 0.00368208; // 400 → łagodnie, 2500+ (arcymistrz) → pełna surowość
let curveK = 0.00368208, curveByColor = { w: 0.00368208, b: 0.00368208 }, eloByColor = { w: 0, b: 0 };
function setCurve(we, be) { // każdy gracz oceniany według własnego rankingu (Expected Points zależy od Elo)
  eloByColor = { w: we || be || 0, b: be || we || 0 };
  curveByColor = { w: kOf(eloByColor.w), b: kOf(eloByColor.b) };
  curveK = kOf((eloByColor.w + eloByColor.b) / 2);
}
// mat liczony jak ±15 pionów: przy słabszych graczach przegapiony mat w wygranej pozycji to nie błąd
const wpc = (e, k = curveK) => 1 / (1 + Math.exp(-k * Math.max(-1500, Math.min(1500, e))));
function matLoss(fen, bestPv, playedPv, col) { // ile materiału (w pionach) zagrany ruch traci względem najlepszego
  const end = pv => {
    const c = new Chess(fen); // 3 półruchy: ruch, odpowiedź, ruch – czyli to, co od razu wisi
    for (const u of pv.slice(0, 3)) { try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; } }
    return (col === 'w' ? 1 : -1) * material(c);
  };
  return end(bestPv) - end(playedPv);
}
// Czy ruch stwarza przeciwnikowi praktyczny problem: szach, widełki, atak na cenniejszą figurę, groźba mata
// albo trudne do odparcia poświęcenie – i przeciwnik ma tylko jedną dobrą odpowiedź.
function trickyReason(fenBefore, fenAfter, m, B, recapture, elo) {
  if (recapture || !B || B.lines.length < 2) return null;
  const opp = m.color === 'w' ? 'b' : 'w', kO = curveByColor[opp];
  const Wo = e => opp === 'w' ? wpc(e, kO) : 1 - wpc(e, kO);
  if (Wo(B.lines[0].ev) - Wo(B.lines[1].ev) < 0.10) return null; // przeciwnik ma kilka dobrych odpowiedzi
  let reason = null;
  if (m.san.includes('+')) reason = 'szach, po którym tylko jedna odpowiedź trzyma pozycję';
  else {
    const p = fenAfter.split(' '); p[1] = m.color; p[3] = '-';
    let c = null; try { c = new Chess(p.join(' ')); } catch { c = null; }
    if (c) {
      const ms = c.moves({ verbose: true });
      if (ms.some(x => x.san.includes('#'))) reason = 'groźba mata';
      else {
        const tg = ms.filter(x => x.from === m.to && x.captured && VAL[x.captured] >= 3);
        if (tg.length >= 2) reason = 'widełki – atak na ' + tg.map(x => P_ACC[x.captured] + ' na ' + x.to).join(' i ');
        else if (tg.length === 1 && VAL[tg[0].captured] > VAL[m.piece]) reason = `atak na ${P_ACC[tg[0].captured]} na ${tg[0].to}`;
      }
    }
    if (!reason && sacrifice(fenBefore, m, elo < 1200 ? 1 : 2)) reason = 'poświęcenie, które trudno poprawnie odeprzeć';
  }
  if (!reason) return null;
  const rm = uciToMove(fenAfter, B.lines[0].pv[0]);
  return { reason, reply: rm ? rm.san : '' };
}
function classify(nd, par, prevNd, bookPrefix) {
  nd.why = null; nd.matLoss = null;
  const A = cache.get(par.fen), B = cache.get(nd.fen);
  if (!A || !B || !A.lines) return;
  const m = nd.move, sg = m.color === 'w' ? 1 : -1;
  const kM = curveByColor[m.color], M = e => sg * e, W = e => sg === 1 ? wpc(e, kM) : 1 - wpc(e, kM);
  const best = A.lines[0], second = A.lines[1];
  const isBest = best && best.pv[0] === m.lan;
  const bestE = best ? best.ev : B.ev;
  // zagrany ruch oceniany z tej samej pozycji i na tej samej głębokości co najlepszy (bez szumu między dwoma wyszukiwaniami)
  const inLines = A.lines.find(l => l.pv[0] === m.lan);
  const playedE = isBest ? bestE : (inLines ? inLines.ev : (nd.rootE ?? B.ev));
  const wBest = W(bestE), wPlayed = W(playedE), loss = Math.max(0, wBest - wPlayed);
  const legal = new Chess(par.fen).moves().length;
  const opening = OPEN[opKey(nd.fen)];
  const prevSerious = prevNd && ['mistake', 'blunder'].includes(prevNd.cls); // poważny błąd przeciwnika
  const elo = eloByColor[m.color] || 1500;
  let cls, sac = null, why2 = null;
  if (bookPrefix && opening) cls = 'book';
  else if (legal === 1) cls = 'forced';
  else {
    const wSecond = second ? W(second.ev) : null;
    // Genialny: (prawie) najlepszy ruch + poprawne poświęcenie; po nim nie stoisz gorzej,
    // a bez niego pozycja nie była już całkowicie wygrana (drugi najlepszy ruch nie wygrywa „sam”)
    const wonAnyway = wSecond != null && wSecond >= 0.9;
    if (loss <= 0.02 && wPlayed >= 0.5 && !wonAnyway) sac = sacrifice(par.fen, m, elo < 1200 ? 1 : 2);
    // Świetny (kluczowy): drugi najlepszy ruch jest wyraźnie gorszy – jedyny ratunek, zamiana remisu w wygraną
    // albo precyzyjne ukaranie błędu przeciwnika
    const gap = wSecond != null ? wBest - wSecond : 0;
    const recapture = m.captured && prevNd && prevNd.move && prevNd.move.captured && prevNd.move.to === m.to;
    const critical = gap >= 0.15 || (prevSerious && gap >= 0.10);
    if (sac) cls = 'brilliant';
    else if ((isBest || loss <= 0.01) && critical && wPlayed >= 0.35 && !recapture && !m.san.includes('#')) cls = 'great';
    else if (isBest || loss <= 0.003) cls = 'best';
    else if (loss < 0.02) cls = 'excellent';
    else if (loss < 0.05) cls = 'good';
    else if (loss < 0.10) cls = 'inaccuracy';
    // Przeoczenie: przeciwnik popełnił poważny błąd, najlepszy ruch dawał wygrywającą pozycję, a zagrany ją wypuścił
    else if (prevSerious && wBest >= 0.7 && wPlayed < 0.7) cls = 'miss';
    else if (loss < 0.25) cls = 'mistake'; // podstawka od 25% – próg dopasowany do chess.com na prawdziwych partiach
    else cls = 'blunder';
    // Podchwytliwy: ruch „dobry” lub „niedokładność”, który stawia przeciwnika przed trudnym problemem
    if (cls === 'good' || cls === 'inaccuracy') {
      const t = trickyReason(par.fen, nd.fen, m, B, recapture, elo);
      if (t) { cls = 'tricky'; why2 = t; }
    }
    // Strona przegrywająca (−3 piony lub gorzej): Stockfish prawie nie widzi różnicy, ale chess.com i tak
    // karze dopuszczenie mata (?!) i oddanie materiału (2 pkt: ?!, 3+: ?). Strony wygrywającej nie karze.
    const Mb = M(bestE), Mp = M(playedE), RANK = ['best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder'];
    if (RANK.indexOf(cls) >= 1 && RANK.indexOf(cls) <= 3 && Mb <= -300 && cls !== 'tricky') {
      let mc = null;
      if (isMate(Mp) && Mp < 0 && !(isMate(Mb) && Mb < 0)) { mc = 'inaccuracy'; nd.why = 'mate'; }
      else if (Mb - Mp >= 30) {
        const pPv = inLines ? inLines.pv : (nd.rootPv || [m.lan, ...(B.lines[0]?.pv || [])]);
        const ml = matLoss(par.fen, best.pv, pPv, m.color);
        if (ml >= 3) mc = 'mistake'; else if (ml >= 2) mc = 'inaccuracy';
        if (mc) { nd.why = 'material'; nd.matLoss = ml; }
      }
      if (mc && RANK.indexOf(mc) > RANK.indexOf(cls)) cls = mc;
    }
  }
  // dokładność ruchu (formuła win% jak lichess / CAPS-podobna)
  const before = W(bestE) * 100, after = wPlayed * 100;
  nd.acc = after >= before ? 100 : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * (before - after)) - 3.1669 + 1));
  nd.tricky = why2; nd.punish = cls === 'great' && !!prevSerious;
  nd.cls = cls; nd.opening = opening; nd.bestE = bestE; nd.playedE = playedE; nd.loss = loss;
  nd.bestUci = best ? best.pv[0] : null; nd.isBest = isBest;
  nd.expl = explain(nd, par, { A, B, M, bestE, playedE, second, sac, isBest });
}

function explain(nd, par, x) {
  const m = nd.move, san = fig(m.san), cls = nd.cls;
  const best = x.A.lines[0];
  const bestMove = best ? uciToMove(par.fen, best.pv[0]) : null;
  const bestSan = bestMove ? fig(bestMove.san) : '';
  const bestLine = best ? sanLine(par.fen, best.pv, 7) : '';
  const refLine = x.B.lines[0] ? sanLine(nd.fen, x.B.lines[0].pv, 7) : '';
  const out = [];
  const capTxt = m.captured ? `, bijąc ${P_ACC[m.captured]}` : '';
  switch (cls) {
    case 'book': out.push(`Ruch książkowy – <b>${esc(nd.opening)}</b>. To znana linia debiutowa grana przez mistrzów, nic tu nie trzeba poprawiać.`); break;
    case 'forced': out.push('To był jedyny legalny ruch w tej pozycji.'); break;
    case 'brilliant':
      out.push(`Genialne poświęcenie! ${san} zostawia ${P_ACC[x.sac.type]} na ${x.sac.sq} do zbicia${capTxt}, a mimo to jest najlepszym (lub prawie najlepszym) ruchem.`);
      out.push(`Silnik potwierdza, że ofiara jest poprawna: po niej masz ${descr(x.M(x.playedE))} (${fmtEv(x.playedE)}).`);
      if (refLine) out.push(`Możliwa kontynuacja: <span class="mv">${refLine}</span>.`);
      out.push('<span class="muted small">„Genialny” dostaje tylko (prawie) najlepszy ruch, który jest poprawnym poświęceniem: po nim nie stoisz gorzej, a bez niego pozycja nie była już całkowicie wygrana.</span>');
      break;
    case 'great': {
      const sm = x.second ? uciToMove(par.fen, x.second.pv[0]) : null;
      out.push(nd.punish ? 'Precyzyjnie karzesz błąd przeciwnika! Tylko ten ruch wykorzystuje jego pomyłkę w pełni.' : 'Kluczowy ruch! Prawie każdy inny ruch wyraźnie psuł pozycję.');
      if (sm) out.push(`Drugi najlepszy ruch (${fig(sm.san)}) dawał tylko ${fmtEv(x.second.ev)}, a ${san} trzyma ${fmtEv(x.bestE)} – ${descr(x.M(x.bestE))}.`);
      if (refLine) out.push(`Dalej: <span class="mv">${refLine}</span>.`);
      break;
    }
    case 'best':
      out.push(`To najlepszy ruch według Stockfisha (${fmtEv(x.playedE)}).`);
      if (m.captured) out.push(`Zbija ${P_ACC[m.captured]} na ${m.to}.`);
      if (!m.san.includes('#') && isMate(x.M(x.playedE)) && x.M(x.playedE) > 0 && mateN(x.playedE) > 0) out.push(`Prowadzi do mata w ${mateN(x.playedE)}.`);
      if (m.san.includes('#')) out.push('Szach mat!');
      if (refLine) out.push(`Najlepsza dalsza linia: <span class="mv">${refLine}</span>.`);
      break;
    case 'tricky':
      out.push(`Podchwytliwy ruch: ${esc(nd.tricky.reason)}.`);
      if (nd.tricky.reply) out.push(`Przeciwnik musi znaleźć <b>${fig(nd.tricky.reply)}</b> – inne odpowiedzi wyraźnie pogarszają jego pozycję, a na tym poziomie łatwo się pomylić.`);
      out.push(`Obiektywnie silnik woli <b>${bestSan}</b> (${fmtEv(x.bestE)} zamiast ${fmtEv(x.playedE)}).`);
      break;
    case 'excellent':
      out.push(`Bardzo dobry ruch, prawie tak samo silny jak najlepszy. Silnik minimalnie woli <b>${bestSan}</b> (${fmtEv(x.bestE)} zamiast ${fmtEv(x.playedE)}).`);
      break;
    case 'good':
      out.push(`Solidny ruch, ale nie najdokładniejszy. Lepsze było <b>${bestSan}</b> (${fmtEv(x.bestE)}), po Twoim ruchu ocena to ${fmtEv(x.playedE)}.`);
      break;
    default: { // inaccuracy, mistake, miss, blunder
      const Mb = x.M(x.bestE), Mp = x.M(x.playedE);
      if (cls === 'miss') out.push(`Przeciwnik popełnił poważny błąd i <b>${bestSan}</b> dawało Ci wygrywającą pozycję, ale ten ruch tę szansę zaprzepaszcza.`);
      if (nd.why === 'mate') out.push('Pozycja była już rozstrzygnięta, ale ten ruch pozwala przeciwnikowi szybko zamatować – lepiej było się bronić.');
      if (nd.why === 'material') out.push(`Pozycja była już rozstrzygnięta, więc ocena silnika prawie się nie zmienia, ale ten ruch oddaje ok. ${nd.matLoss} pkt materiału w porównaniu z <b>${bestSan}</b>.`);
      if (isMate(Mb) && Mb > 0 && !(isMate(Mp) && Mp > 0)) out.push(`Przegapiłeś mata w ${mateN(Mb)}: <span class="mv">${bestLine}</span>.`);
      if (isMate(Mp) && Mp < 0) out.push(`Teraz przeciwnik ma mata w ${mateN(Mp)}: <span class="mv">${refLine}</span>.`);
      // wisząca figura / zdobycz przeciwnika
      const reply = x.B.lines[0] ? uciToMove(nd.fen, x.B.lines[0].pv[0]) : null;
      if (reply && reply.captured && VAL[reply.captured] >= 3 && !(isMate(Mp) && Mp < 0)) {
        const c = new Chess(nd.fen); const g = seeGain(c, reply.to) - (reply.to === m.to && m.captured ? VAL[m.captured] : 0);
        if (g >= 2) out.push(reply.to === m.to
          ? `Twój ${P_NOM[reply.captured]} na ${reply.to} zostaje bez obrony – przeciwnik odpowiada <b>${fig(reply.san)}</b>.`
          : `Ten ruch zostawia ${P_ACC[reply.captured]} na ${reply.to} bez obrony – przeciwnik odpowiada <b>${fig(reply.san)}</b>.`);
      }
      if (bestMove && bestMove.captured && VAL[bestMove.captured] >= 3 && m.to !== bestMove.to)
        out.push(`Mogłeś zbić ${P_ACC[bestMove.captured]} na ${bestMove.to} ruchem <b>${bestSan}</b>.`);
      // strata materiału w linii przeciwnika
      if (x.B.lines[0] && !(isMate(Mp)) && nd.why !== 'material') {
        const c = new Chess(par.fen), m0 = material(c); c.move({ from: m.from, to: m.to, promotion: m.promotion });
        for (const u of x.B.lines[0].pv.slice(0, 6)) { try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; } }
        const d = (m.color === 'w' ? 1 : -1) * (m0 - material(c));
        if (d >= 2 && out.length < 3) out.push(`W najlepszej linii przeciwnika tracisz ok. ${d} pkt materiału.`);
      }
      out.push(`Najlepsze było <b>${bestSan}</b> (${fmtEv(x.bestE)}) – dawało Ci ${descr(Mb)}. Po ${san} ocena to ${fmtEv(x.playedE)} i masz ${descr(Mp)}.`);
      if (refLine && !(isMate(Mp) && Mp < 0)) out.push(`Linia przeciwnika: <span class="mv">${refLine}</span>.`);
    }
  }
  return out.map(s => `<p>${s}</p>`).join('');
}

// ---------- dokładność partii ----------
function gameAccuracy() {
  const evs = main.map(n => cache.get(n.fen)?.ev ?? 0);
  const wins = evs.map(e => wp(e) * 100);
  const N = main.length - 1; if (N < 1) return null;
  const ws = Math.max(2, Math.min(8, Math.floor(N / 10)));
  const weights = [];
  for (let i = 0; i < N; i++) {
    const s = Math.max(0, Math.min(i, wins.length - ws)); const win = wins.slice(s, s + ws);
    const mu = win.reduce((a, b) => a + b, 0) / win.length;
    const sd = Math.sqrt(win.reduce((a, b) => a + (b - mu) ** 2, 0) / win.length);
    weights.push(Math.max(0.5, Math.min(12, sd)));
  }
  const res = {};
  for (const col of ['w', 'b']) {
    let sw = 0, swa = 0, sh = 0, n = 0;
    for (let i = 1; i <= N; i++) { const nd = main[i]; if (nd.move.color !== col || nd.acc == null) continue; const w = weights[i - 1]; sw += w; swa += w * nd.acc; sh += 1 / Math.max(nd.acc, 1); n++; }
    res[col] = n ? ((swa / sw) + (n / sh)) / 2 : null;
  }
  return res;
}

// ---------- plansza ----------
const PIECES = window.PIECES || {};
const sqName = (x, y) => flipped ? 'hgfedcba'[x] + (y + 1) : 'abcdefgh'[x] + (8 - y);
const sqXY = sq => { const f = sq.charCodeAt(0) - 97, r = +sq[1]; return flipped ? [7 - f, r - 1] : [f, 8 - r]; };
function buildSquares() {
  let h = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const sq = sqName(x, y), light = (sq.charCodeAt(0) - 97 + +sq[1]) % 2 === 1;
    h += `<div class="sq ${light ? 'l' : 'd'}" data-sq="${sq}">${y === 7 ? `<span class="cf">${sq[0]}</span>` : ''}${x === 0 ? `<span class="cr">${sq[1]}</span>` : ''}</div>`;
  }
  $('#squares').innerHTML = h;
}
function arrow(from, to, color, op = .82) {
  const [x1, y1] = sqXY(from).map(v => v + .5), [x2, y2] = sqXY(to).map(v => v + .5);
  const dx = x2 - x1, dy = y2 - y1; let pts = [[x1, y1]];
  if (Math.abs(dx) + Math.abs(dy) === 3 && Math.abs(dx) && Math.abs(dy)) pts.push(Math.abs(dx) > Math.abs(dy) ? [x2, y1] : [x1, y2]);
  const [px, py] = pts[pts.length - 1]; const L = Math.hypot(x2 - px, y2 - py), ux = (x2 - px) / L, uy = (y2 - py) / L;
  const hl = .42, hw = .3, ex = x2 - ux * .08, ey = y2 - uy * .08, bx = ex - ux * hl, by = ey - uy * hl;
  pts = pts.map(([a, b], i) => i === 0 && pts.length === 1 ? [a + ux * .22, b + uy * .22] : [a, b]);
  if (pts.length === 2) { const [sx, sy] = pts[0]; const l0 = Math.hypot(pts[1][0] - sx, pts[1][1] - sy); pts[0] = [sx + (pts[1][0] - sx) / l0 * .22, sy + (pts[1][1] - sy) / l0 * .22]; }
  const line = [...pts, [bx, by]].map(p => p.join(',')).join(' ');
  return `<g opacity="${op}"><polyline points="${line}" fill="none" stroke="${color}" stroke-width=".2" stroke-linejoin="round"/><polygon points="${ex},${ey} ${bx + -uy * hw},${by + ux * hw} ${bx - -uy * hw},${by - ux * hw}" fill="${color}"/></g>`;
}
function renderBoard() {
  const nd = node(), c = new Chess(nd.fen);
  document.querySelectorAll('.sq').forEach(e => { e.classList.remove('hl', 'sel', 'chk'); e.querySelector('.dot,.ring')?.remove(); });
  const SQ = s => document.querySelector(`.sq[data-sq="${s}"]`);
  if (nd.move) { SQ(nd.move.from).classList.add('hl'); SQ(nd.move.to).classList.add('hl'); }
  if (c.inCheck()) for (const row of c.board()) for (const p of row) if (p && p.type === 'k' && p.color === c.turn()) SQ(p.square).classList.add('chk');
  if (sel) {
    SQ(sel).classList.add('sel');
    for (const m of c.moves({ square: sel, verbose: true })) { const d = document.createElement('div'); d.className = m.captured ? 'ring' : 'dot'; SQ(m.to).appendChild(d); }
  }
  let h = '';
  for (const row of c.board()) for (const p of row) if (p) {
    const [x, y] = sqXY(p.square);
    h += `<div class="pc" data-sq="${p.square}" style="left:${x * 12.5}%;top:${y * 12.5}%;background-image:url('${PIECES[p.color + p.type.toUpperCase()]}')"></div>`;
  }
  $('#pieces').innerHTML = h;
  // strzałki
  let a = '';
  const par = parent();
  if (showArrows) {
    if (nd.move && nd.bestUci && !nd.isBest && !['book', 'forced', 'brilliant', 'great', 'best'].includes(nd.cls))
      a += arrow(nd.bestUci.slice(0, 2), nd.bestUci.slice(2, 4), '#81b64c', .9);
    const an = cache.get(nd.fen);
    if (an && an.lines[0] && $('#liveOn').checked) a += arrow(an.lines[0].pv[0].slice(0, 2), an.lines[0].pv[0].slice(2, 4), '#4a90d9', .55);
  }
  $('#arrows').innerHTML = a;
  // znaczek klasyfikacji
  if (nd.move && nd.cls) {
    const [x, y] = sqXY(nd.move.to);
    $('#badges').innerHTML = `<div class="badge" style="left:${(x + 1) * 12.5}%;top:${y * 12.5}%;transform:translate(-70%,-30%)">${icon(nd.cls)}</div>`;
  } else $('#badges').innerHTML = '';
  // pasek oceny
  const an = cache.get(nd.fen);
  const e = an ? an.ev : null;
  const w = e == null ? .5 : isMate(e) ? (e > 0 ? 1 : 0) : Math.max(.03, Math.min(.97, wp(e)));
  $('#evalBar').style.flexDirection = flipped ? 'column-reverse' : 'column';
  $('#evB').style.height = ((1 - w) * 100) + '%';
  const t = $('#evT'); t.textContent = e == null ? '' : fmtEv(e).replace('+', '');
  const whiteAdv = e == null || e >= 0;
  t.style.color = whiteAdv ? '#302e2b' : '#fff';
  t.style.top = (whiteAdv !== flipped) ? 'auto' : '4px'; t.style.bottom = (whiteAdv !== flipped) ? '4px' : 'auto';
}

// ---------- przeciąganie / klikanie figur ----------
let drag = null;
const boardEl = $('#board');
function sqAt(ev) { const r = boardEl.getBoundingClientRect(); const x = Math.floor((ev.clientX - r.left) / r.width * 8), y = Math.floor((ev.clientY - r.top) / r.height * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? null : sqName(x, y); }
boardEl.addEventListener('pointerdown', ev => {
  if ($('#promo').classList.contains('on')) return;
  const sq = sqAt(ev); if (!sq) return;
  const c = new Chess(node().fen), p = c.get(sq);
  if (sel && sel !== sq && c.moves({ square: sel, verbose: true }).some(m => m.to === sq)) { tryMove(sel, sq); return; }
  if (p && p.color === c.turn()) {
    const was = sel === sq; sel = sq; renderBoard();
    const el = document.querySelector(`.pc[data-sq="${sq}"]`);
    drag = { from: sq, el, was, x: ev.clientX, y: ev.clientY, moved: false };
    el.classList.add('drag'); boardEl.setPointerCapture(ev.pointerId); ev.preventDefault();
  } else { sel = null; renderBoard(); }
});
boardEl.addEventListener('pointermove', ev => {
  if (!drag) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
  drag.el.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`;
});
boardEl.addEventListener('pointerup', ev => {
  if (!drag) return; const d = drag; drag = null; const to = sqAt(ev);
  d.el.style.transform = ''; d.el.classList.remove('drag');
  if (to && to !== d.from) tryMove(d.from, to);
  else if (!d.moved && d.was) { sel = null; renderBoard(); }
});
function tryMove(from, to) {
  const c = new Chess(node().fen);
  const ms = c.moves({ square: from, verbose: true }).filter(m => m.to === to);
  if (!ms.length) { sel = null; renderBoard(); return; }
  if (ms[0].promotion) {
    const pr = $('#promo'), col = c.turn();
    pr.firstElementChild.innerHTML = ['q', 'r', 'b', 'n'].map(p => `<button data-p="${p}" style="background-image:url('${PIECES[col + p.toUpperCase()]}')" aria-label="${P_NOM[p]}"></button>`).join('');
    pr.classList.add('on');
    pr.onclick = e => { const p = e.target.dataset.p; pr.classList.remove('on'); if (p) playMove(from, to, p); else { sel = null; renderBoard(); } };
    return;
  }
  playMove(from, to);
}
function playMove(from, to, promotion) {
  sel = null;
  const c = new Chess(node().fen); let m;
  try { m = c.move({ from, to, promotion }); } catch { renderBoard(); return; }
  const nd = { fen: c.fen(), move: m };
  if (cur.v) {
    const nx = vari.nodes[cur.i + 1];
    if (nx && nx.move.lan === m.lan) cur.i++;
    else { vari.nodes.splice(cur.i + 1); vari.nodes.push(nd); cur.i++; }
  } else {
    const nx = main[cur.i + 1];
    if (nx && nx.move.lan === m.lan) cur.i++;
    else if (!meta && cur.i === main.length - 1) { main.push(nd); cur.i++; } // wolna analiza bez partii
    else { vari = { base: cur.i, nodes: [nd] }; cur = { v: true, i: 0 }; }
  }
  update();
}
function playLine(fen, pv) {
  if (node().fen !== fen) return;
  for (const u of pv.slice(0, 12)) {
    const c = new Chess(node().fen); let m;
    try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    const nd = { fen: c.fen(), move: m };
    if (cur.v) { vari.nodes.splice(cur.i + 1); vari.nodes.push(nd); cur.i++; }
    else if (!meta && cur.i === main.length - 1) { main.push(nd); cur.i++; }
    else { vari = { base: cur.i, nodes: [nd] }; cur = { v: true, i: 0 }; }
  }
  update();
}

// ---------- nawigacja ----------
function go(d) {
  sel = null;
  if (d === 'first') { cur = { v: false, i: 0 }; }
  else if (d === 'last') { cur = { v: false, i: main.length - 1 }; }
  else if (d > 0) { if (cur.v) { if (cur.i < vari.nodes.length - 1) cur.i++; } else if (cur.i < main.length - 1) cur.i++; }
  else { if (cur.v) { if (cur.i > 0) cur.i--; else cur = { v: false, i: vari.base }; } else if (cur.i > 0) cur.i--; }
  update();
}
$('#bFirst').onclick = () => go('first'); $('#bLast').onclick = () => go('last');
$('#bPrev').onclick = () => go(-1); $('#bNext').onclick = () => go(1);
$('#bFlip').onclick = () => { flipped = !flipped; buildSquares(); update(false); };
$('#bBest').onclick = () => { showArrows = !showArrows; $('#bBest').textContent = 'Strzałka: ' + (showArrows ? 'wł.' : 'wył.'); renderBoard(); };
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); } else if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
  else if (e.key === 'Home') go('first'); else if (e.key === 'End') go('last'); else if (e.key === 'f') $('#bFlip').click();
});

// ---------- odświeżanie: klasyfikacja wariantów + linie silnika ----------
function update(work = true) {
  renderBoard(); renderPlayers(); renderMoves(); renderCard(); renderVar(); renderGraph();
  if (work) refresh();
}
async function refresh() {
  if (!engine) return;
  const g = ++workGen; engine.stop();
  const alive = () => g === workGen;
  const nd = node(), par = parent();
  renderLines(nd.fen, cache.get(nd.fen)?.lines || [], cache.get(nd.fen)?.depth);
  if (reviewing) return;
  if (nd.move && !nd.cls && par) {
    const pa = await analyze(par.fen, 14, 2, alive); if (!alive()) return;
    const na = await analyze(nd.fen, 14, 2, alive); if (!alive()) return;
    await playedEval(par, nd, 14, alive); if (!alive()) return;
    if (pa && na) {
      const prev = cur.v ? (cur.i === 0 ? main[vari.base] : vari.nodes[cur.i - 1]) : main[cur.i - 1];
      classify(nd, par, prev && prev.move ? prev : null, false);
      renderBoard(); renderCard(); renderVar(); renderMoves();
    }
  }
  if (!$('#liveOn').checked) return;
  const t = terminal(nd.fen); if (t) { renderLines(nd.fen, [], 0); return; }
  const turn = nd.fen.split(' ')[1];
  const r = await engine.search(nd.fen, {
    depth: 99, movetime: +$('#liveTime').value || 0, multipv: +$('#lineCnt').value, alive,
    onInfo: (lines, d) => { if (!alive()) return; const ls = lines.map(p => ({ pv: p.pv, ev: toWhite(p, turn) })); renderLines(nd.fen, ls, d); if (d >= 10 && (cache.get(nd.fen)?.depth ?? 0) < d) { cache.set(nd.fen, { depth: d, lines: ls, ev: ls[0].ev }); renderBoard(); } }
  });
  if (r && alive()) { renderBoard(); }
}
$('#liveOn').onchange = () => { renderBoard(); refresh(); };
// ---------- okno ustawień (jak w chess.com: przegląd partii / analiza) ----------
const setDlg = $('#setDlg');
const modeTxt = () => { $('#modeTxt').textContent = $('#depthSel').selectedOptions[0]?.textContent || ''; };
document.addEventListener('click', e => { if (e.target.closest('[data-set]')) { setDlg.hidden = false; $('#setClose').focus(); } });
$('#setClose').onclick = () => { setDlg.hidden = true; };
setDlg.addEventListener('click', e => { if (e.target === setDlg) setDlg.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !setDlg.hidden) setDlg.hidden = true; });
for (const [id, key] of [['liveTime', 'ca_livetime'], ['lineCnt', 'ca_lines']]) {
  try { const v = localStorage.getItem(key); if (v && [...$('#' + id).options].some(o => o.value === v)) $('#' + id).value = v; } catch { }
  $('#' + id).addEventListener('change', () => { try { localStorage.setItem(key, $('#' + id).value); } catch { } refresh(); });
}
$('#depthSel').addEventListener('change', modeTxt);
function setEngState(s) { $('#engDepth').textContent = s; }
function renderLines(fen, lines, depth) {
  setEngState(depth ? `głębokość ${depth}` : '');
  if (!$('#liveOn').checked) { $('#lines').innerHTML = ''; return; }
  const t = terminal(fen);
  if (t) { $('#lines').innerHTML = `<div class="line"><span class="ev ${t.ev >= 0 ? 'pw' : 'pb'}">${t.ev === 0 ? '½-½' : fmtEv(t.ev)}</span><span>Koniec partii</span></div>`; return; }
  if (!lines.length) { $('#lines').innerHTML = `<div class="line muted">${reviewing ? 'Silnik analizuje partię…' : 'Liczę…'}</div>`; return; }
  $('#lines').innerHTML = lines.slice(0, +$('#lineCnt').value).map((l, i) => `<button class="line" data-i="${i}"><span class="ev ${l.ev >= 0 ? 'pw' : 'pb'}">${fmtEv(l.ev)}</span><span class="pv">${sanLine(fen, l.pv, 10)}</span></button>`).join('');
  $('#lines').onclick = e => { const b = e.target.closest('.line[data-i]'); if (b) playLine(fen, lines[+b.dataset.i].pv); };
}

// ---------- panel: gracze, ruchy, karta ruchu, wariant, wykres ----------
function renderPlayers() {
  const acc = meta?.acc;
  const P = col => {
    const name = meta ? (col === 'w' ? meta.white : meta.black) : (col === 'w' ? 'Białe' : 'Czarne');
    const rt = meta ? (col === 'w' ? meta.wr : meta.br) : '';
    const a = acc && acc[col] != null ? `<span class="acc" title="Dokładność (Accuracy)">${acc[col].toFixed(1)}</span>` : '';
    return `<span class="av ${col}">${col === 'w' ? '♔' : '♚'}</span><span>${esc(name)}</span><span class="rt">${rt ? '(' + esc(rt) + ')' : ''}</span>${a}`;
  };
  $('#pTop').innerHTML = P(flipped ? 'w' : 'b'); $('#pBot').innerHTML = P(flipped ? 'b' : 'w');
}
function renderMoves() {
  let h = '';
  for (let i = 1; i < main.length; i++) {
    const nd = main[i];
    if (nd.move.color === 'w' || i === 1) h += `<span class="n">${Math.ceil(i / 2) + (main[0].fen.split(' ')[1] === 'b' ? 1 : 0)}.</span>` + (nd.move.color === 'b' ? '<span></span>' : '');
    h += `<button data-i="${i}" class="${!cur.v && cur.i === i ? 'cur' : ''}">${nd.cls ? icon(nd.cls) : ''}${fig(nd.move.san)}</button>`;
  }
  $('#moves').innerHTML = h;
  $('#moves').querySelector('.cur')?.scrollIntoView({ block: 'nearest' });
}
$('#moves').onclick = e => { const b = e.target.closest('button[data-i]'); if (b) { cur = { v: false, i: +b.dataset.i }; sel = null; update(); } };
function renderVar() {
  const v = $('#var');
  if (!vari) { v.classList.remove('on'); return; }
  v.classList.add('on');
  const base = main[vari.base];
  v.innerHTML = `<div class="small muted" style="display:flex;justify-content:space-between;align-items:center;gap:6px">Twój wariant (od ruchu ${Math.ceil(vari.base / 2) || 0}) <span><button id="vBack" style="min-height:30px;padding:3px 8px;font-size:13px">Wróć do partii</button> <button id="vDel" style="min-height:30px;padding:3px 8px;font-size:13px">Usuń</button></span></div>` +
    vari.nodes.map((n, i) => `<button class="vm ${cur.v && cur.i === i ? 'cur' : ''}" data-i="${i}">${n.move.color === 'w' ? Math.ceil((vari.base + i + 1) / 2) + '. ' : (i === 0 ? Math.ceil((vari.base + 1) / 2) + '… ' : '')}${n.cls ? icon(n.cls) : ''}${fig(n.move.san)}</button>`).join('');
  v.onclick = e => {
    if (e.target.id === 'vBack') { cur = { v: false, i: vari.base }; update(); return; }
    if (e.target.id === 'vDel') { const b = vari.base; vari = null; cur = { v: false, i: b }; update(); return; }
    const b = e.target.closest('.vm'); if (b) { cur = { v: true, i: +b.dataset.i }; update(); }
  };
  void base;
}
function renderCard() {
  const nd = node(), par = parent(), box = $('#moveCard');
  if (!nd.move) { box.innerHTML = meta ? `<div class="card"><h3>Pozycja startowa</h3><p class="muted">Użyj strzałek ◀ ▶ (lub klawiatury), żeby przechodzić przez ruchy. Możesz też ruszać figurami – powstanie wariant z oceną każdego ruchu.</p></div>` : ''; return; }
  if (!nd.cls) { box.innerHTML = `<div class="card"><h3>${fig(nd.move.san)}</h3><p class="muted">Analizuję ruch…</p></div>`; return; }
  const m = CL[nd.cls];
  const best = nd.bestUci && !nd.isBest && !['book', 'forced'].includes(nd.cls) ? uciToMove(par.fen, nd.bestUci) : null;
  box.innerHTML = `<div class="card" style="border-left-color:${m.c}">
    <h3>${icon(nd.cls)}<span><span class="mv">${fig(nd.move.san)}</span> to ${m.ph}</span><span class="muted small" style="margin-left:auto">${m.en} · ${fmtEv(nd.playedE)}</span></h3>
    ${nd.expl}
    <div class="row">
      ${best ? `<button id="cBest">Zagraj najlepszy: ${fig(best.san)}</button>` : ''}
      ${best ? `<button id="cBestLine">Pokaż linię</button>` : ''}
      ${meta && !cur.v ? '<button id="cNextErr">Następny błąd ▶</button>' : ''}
    </div>
    ${best ? '<p class="small muted"><span style="color:#81b64c">■</span> zielona strzałka – najlepszy ruch zamiast zagranego · <span style="color:#4a90d9">■</span> niebieska – najlepszy ruch teraz</p>' : ''}
  </div>`;
  if (best) {
    $('#cBest').onclick = () => { go(-1); playMove(best.from, best.to, best.promotion); };
    $('#cBestLine').onclick = () => { go(-1); const a = cache.get(node().fen); if (a && a.lines[0]) playLine(node().fen, a.lines[0].pv); };
  }
  const ne = $('#cNextErr');
  if (ne) ne.onclick = () => { for (let i = cur.i + 1; i < main.length; i++) if (['inaccuracy', 'mistake', 'miss', 'blunder'].includes(main[i].cls)) { cur = { v: false, i }; update(); return; } ne.textContent = 'Brak dalszych błędów'; };
}
function renderGraph() {
  const g = $('#graph'); if (!meta) { g.style.display = 'none'; return; }
  g.style.display = 'block';
  const N = main.length - 1 || 1, W = 400, H = 110;
  const pts = main.map((n, i) => { const e = cache.get(n.fen)?.ev; return [i / N * W, e == null ? H / 2 : (1 - wp(e)) * H]; });
  let s = `<path d="M0,${H} ${pts.map(p => 'L' + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')} L${W},${H} Z" fill="#fff"/>`;
  s += `<line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#888" stroke-width=".6" stroke-dasharray="3 3"/>`;
  const ci = cur.v ? vari.base : cur.i; s += `<line x1="${ci / N * W}" x2="${ci / N * W}" y1="0" y2="${H}" stroke="#81b64c" stroke-width="1.6"/>`;
  main.forEach((n, i) => { if (['brilliant', 'great', 'mistake', 'miss', 'blunder'].includes(n.cls)) s += `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="3.2" fill="${CL[n.cls].c}" stroke="#222" stroke-width=".6"/>`; });
  g.innerHTML = s;
}
$('#graph').onclick = e => { if (!meta) return; const r = $('#graph').getBoundingClientRect(); const i = Math.round((e.clientX - r.left) / r.width * (main.length - 1)); cur = { v: false, i: Math.max(0, Math.min(main.length - 1, i)) }; update(); };
// ---------- eksport PGN z ocenami (do porównania z chess.com) ----------
const NAG = { brilliant: '$3', great: '$1', tricky: '$5', inaccuracy: '$6', mistake: '$2', miss: '$2', blunder: '$4' };
const pgnEv = e => isMate(e) ? (mateN(e) === 0 ? null : '#' + (e > 0 ? '' : '-') + mateN(e)) : (e / 100).toFixed(2);
function exportPgn() {
  const h = { ...(meta?.headers || {}) };
  h.Annotator = 'Analizator partii – ' + (meta?.engine || engName);
  if (meta?.acc) { if (meta.acc.w != null) h.AnalyzerAccuracyWhite = meta.acc.w.toFixed(1); if (meta.acc.b != null) h.AnalyzerAccuracyBlack = meta.acc.b.toFixed(1); }
  if (meta?.ccAcc) { if (meta.ccAcc.white) h.ChessComAccuracyWhite = meta.ccAcc.white; if (meta.ccAcc.black) h.ChessComAccuracyBlack = meta.ccAcc.black; }
  h.AnalysisMode = $('#depthSel').selectedOptions[0]?.textContent || '';
  const tags = Object.entries(h).map(([k, v]) => `[${k} "${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`).join('\n');
  const acc = meta?.acc ? `{Dokładność: białe ${meta.acc.w?.toFixed(1) ?? '–'}, czarne ${meta.acc.b?.toFixed(1) ?? '–'}} ` : '';
  const out = [];
  for (let i = 1; i < main.length; i++) {
    const n = main[i], m = n.move, num = m.color === 'w' ? `${Math.ceil(i / 2)}. ` : (i === 1 ? `${Math.ceil(i / 2)}... ` : '');
    let t = num + m.san + (NAG[n.cls] ? ' ' + NAG[n.cls] : '');
    if (n.cls) {
      const ev = pgnEv(n.playedE), par = main[i - 1];
      const best = n.bestUci && !n.isBest && !['book', 'forced'].includes(n.cls) ? uciToMove(par.fen, n.bestUci) : null;
      const bits = [CL[n.cls].pl + ' (' + CL[n.cls].en + ')'];
      if (ev != null) bits.push('ocena ' + ev);
      if (best) bits.push('najlepsze ' + best.san + ' (' + pgnEv(n.bestE) + ')');
      bits.push('strata ' + (n.loss * 100).toFixed(1) + '%');
      t += ` {${ev != null ? '[%eval ' + ev + '] ' : ''}${bits.join(', ')}}`;
    }
    out.push(t);
  }
  return `${tags}\n\n${acc}${out.join(' ')} ${h.Result || '*'}\n`;
}
async function copyText(t, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch { }
  if (!ok) { const ta = $('#pgnOut'); ta.value = t; ta.select(); try { ok = document.execCommand('copy'); } catch { } }
  const old = btn.textContent; btn.textContent = ok ? 'Skopiowano ✓' : 'Zaznacz tekst poniżej i skopiuj (Ctrl+C)';
  setTimeout(() => btn.textContent = old, 2500);
}

function renderSummary() {
  if (!meta) { $('#summary').innerHTML = ''; return; }
  const acc = meta.acc || {};
  const cnt = col => { const o = {}; for (const n of main) if (n.move && n.move.color === col && n.cls) o[n.cls] = (o[n.cls] || 0) + 1; return o; };
  const cw = cnt('w'), cb = cnt('b');
  const ext = meta.ccAcc ? `<div class="small muted" style="text-align:center">Accuracy podane przez chess.com: ${meta.ccAcc.white ?? '–'} / ${meta.ccAcc.black ?? '–'}</div>` : '';
  const op = [...main].reverse().find(n => n.opening)?.opening || meta.opening || '';
  $('#summary').innerHTML = `<div class="sumhead">
      <div><div class="small">${esc(meta.white)}</div><div class="accbox">${acc.w != null ? acc.w.toFixed(1) : '…'}</div></div>
      <div class="small muted">Dokładność<br>(Accuracy)</div>
      <div><div class="small">${esc(meta.black)}</div><div class="accbox b">${acc.b != null ? acc.b.toFixed(1) : '…'}</div></div></div>
    ${ext}
    ${op ? `<div class="small" style="text-align:center;margin-top:6px">${icon('book')} ${esc(op)}</div>` : ''}
    <table class="ctable"><tbody>${ORDER.map(k => `<tr><td class="cnt" style="color:${CL[k].c}">${cw[k] || 0}</td><td>${icon(k)} ${CL[k].pl} <span class="muted small">(${CL[k].en})</span></td><td class="cnt" style="color:${CL[k].c}">${cb[k] || 0}</td></tr>`).join('')}</tbody></table>
    <div class="small muted" style="text-align:center">${esc(meta.result || '')}</div>
    ${!reviewing && main.length > 1 ? `<button id="cpPgn" style="width:100%;margin-top:8px">Kopiuj PGN z ocenami</button>
      <details style="margin-top:4px"><summary>Pokaż PGN z ocenami</summary><textarea id="pgnOut" readonly></textarea></details>` : ''}
    ${meta.engine && engName && meta.engine !== engName && !reviewing ? `<button id="reAn" class="pri" style="width:100%;margin-top:8px">Przeanalizuj ponownie: ${esc(engName)}</button>` : ''}`;
  const cp = $('#cpPgn');
  if (cp) { $('#pgnOut').value = exportPgn(); cp.onclick = () => copyText(exportPgn(), cp); }
  const ra = $('#reAn'); if (ra) ra.onclick = () => { for (const n of main) n.cls = n.rootE = null; runReview(); };
}

// ---------- analiza całej partii (Game Review) ----------
function loadGame(pgn, info = {}) {
  const c = new Chess();
  try { c.loadPgn(pgn); } catch (e) { msg('Nie udało się odczytać PGN: ' + e.message); return; }
  const h = c.getHeaders();
  const hist = c.history({ verbose: true });
  const startFen = h.FEN || START;
  main = [{ fen: startFen }];
  for (const m of hist) main.push({ fen: m.after, move: m });
  vari = null; cur = { v: false, i: 0 }; sel = null;
  const op = h.ECOUrl ? decodeURIComponent(h.ECOUrl.split('/').pop()).replace(/-/g, ' ') : (h.Opening || '');
  meta = { white: h.White || 'Białe', black: h.Black || 'Czarne', wr: h.WhiteElo || '', br: h.BlackElo || '', result: (h.Result || '') + (h.Termination ? ' · ' + h.Termination : ''), opening: op, ccAcc: info.ccAcc, acc: null, headers: h };
  { const we = parseInt(h.WhiteElo), be = parseInt(h.BlackElo); setCurve(we > 0 ? we : 0, be > 0 ? be : 0); }
  flipped = info.flip || false; buildSquares();
  tab('review'); $('#revEmpty').style.display = 'none'; $('#revBox').style.display = 'block';
  runReview();
}
async function runReview() {
  while (!engine) await new Promise(r => setTimeout(r, 100));
  const g = ++reviewGen; reviewing = true; workGen++; engine.stop(); meta.engine = engName;
  const [depth, mt] = $('#depthSel').value.split('|').map(Number); // głębokość (limit) | czas na pozycję w ms
  $('#revProg').style.display = 'block';
  update(false); renderSummary();
  const t0 = performance.now();
  for (let i = 0; i < main.length; i++) {
    if (g !== reviewGen) return;
    await analyze(main[i].fen, depth, 2, () => g === reviewGen, mt);
    if (g !== reviewGen) return;
    if (i > 0) {
      let bookPrefix = true; for (let k = 1; k < i; k++) if (main[k].cls !== 'book') { bookPrefix = false; break; }
      await playedEval(main[i - 1], main[i], depth, () => g === reviewGen, mt);
      if (g !== reviewGen) return;
      classify(main[i], main[i - 1], i > 1 ? main[i - 1] : null, bookPrefix);
    }
    const el = (performance.now() - t0) / 1000, left = el / (i + 1) * (main.length - i - 1);
    $('#revTxt').textContent = `Stockfish analizuje pozycję ${i + 1} z ${main.length} (do głębokości ${depth}, max ${mt / 1000} s na pozycję) · zostało ok. ${Math.ceil(left)} s`;
    $('#revBar').style.width = ((i + 1) / main.length * 100) + '%';
    if (i % 3 === 0 || i === main.length - 1) { renderMoves(); renderGraph(); if (cur.i <= i) { renderBoard(); renderCard(); } }
  }
  reviewing = false; $('#revProg').style.display = 'none';
  meta.acc = gameAccuracy();
  renderSummary(); update();
}
if (window.nativeEngine) $('#depthSel').value = '18|2000'; // natywny silnik jest szybki: domyślnie jak chess.com „Fast”
try { const d = localStorage.getItem('ca_depth'); if (d && [...$('#depthSel').options].some(o => o.value === d)) $('#depthSel').value = d; } catch { }
modeTxt();
$('#depthSel').onchange = () => { try { localStorage.setItem('ca_depth', $('#depthSel').value); } catch { } if (meta) { for (const n of main) n.cls = n.rootE = null; runReview(); } };

// ---------- pobieranie partii z chess.com ----------
let user = '', archives = [], aIdx = 0, games = [];
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
function msg(t) { $('#msg').textContent = t || ''; }
$('#userForm').onsubmit = async e => {
  e.preventDefault();
  const nick = $('#nick').value.trim().toLowerCase(); if (!nick) return;
  try { localStorage.setItem('ca_nick', nick); } catch { }
  user = nick; archives = []; aIdx = 0; games = []; msg(''); tab('games');
  $('#hero').style.display = 'none'; $('#glist').innerHTML = ''; $('#moreBox').innerHTML = '';
  showLoad('Szukam gracza ' + nick + '…', 0);
  try {
    const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(nick)}/games/archives`);
    if (r.status === 404) throw new Error('Nie znaleziono gracza „' + nick + '” na chess.com.');
    if (!r.ok) throw new Error('chess.com odpowiedział błędem ' + r.status + '. Spróbuj za chwilę.');
    archives = ((await r.json()).archives || []).reverse();
    if (!archives.length) throw new Error('Ten gracz nie ma jeszcze żadnych partii.');
    await loadMore(1, 30);
  } catch (err) {
    hideLoad();
    msg(err.message === 'Failed to fetch' ? 'Brak połączenia z chess.com (sprawdź internet).' : err.message);
  }
};
async function loadMore(months, minGames = 0) {
  let n = 0;
  while (aIdx < archives.length && (n < months || games.length < minGames)) {
    const url = archives[aIdx]; const ym = url.split('/').slice(-2).join('-');
    showLoad(`Pobieram partie z ${ym} (${aIdx + 1}/${archives.length} miesięcy)…`, (aIdx + 1) / archives.length);
    const r = await fetch(url);
    if (r.ok) { const j = await r.json(); games.push(...(j.games || []).filter(g => g.pgn && (g.rules || 'chess') === 'chess')); }
    aIdx++; n++;
    games.sort((a, b) => b.end_time - a.end_time); renderGames();
  }
  hideLoad(); renderGames();
}
function showLoad(t, f) { $('#loadBox').style.display = 'block'; $('#loadTxt').textContent = t; $('#loadBar').style.width = (f * 100) + '%'; }
function hideLoad() { $('#loadBox').style.display = 'none'; }
function resOf(g) { const me = g.white.username.toLowerCase() === user ? g.white : g.black; return me.result === 'win' ? 'W' : DRAWS.includes(me.result) ? 'D' : 'L'; }
function renderGames() {
  $('#filters').style.display = 'flex';
  const fc = $('#fClass').value, fr = $('#fRes').value, fo = $('#fOpp').value.trim().toLowerCase();
  const list = games.filter(g => (!fc || g.time_class === fc) && (!fr || resOf(g) === fr) && (!fo || (g.white.username + ' ' + g.black.username).toLowerCase().includes(fo)));
  $('#gcount').textContent = `${list.length} partii (wczytano ${games.length} z ${aIdx}/${archives.length} miesięcy)`;
  const TC = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', daily: 'Daily' };
  $('#glist').innerHTML = list.slice(0, 300).map(g => {
    const iw = g.white.username.toLowerCase() === user, op = iw ? g.black : g.white, me = iw ? g.white : g.black, r = resOf(g);
    const acc = g.accuracies ? `${(iw ? g.accuracies.white : g.accuracies.black)?.toFixed?.(1) ?? ''}` : '';
    return `<button class="game" data-u="${esc(g.url)}"><span class="res ${r}">${r === 'W' ? '+' : r === 'L' ? '−' : '½'}</span>
      <span><span class="op">${iw ? '♔' : '♚'} vs ${esc(op.username)} (${esc(op.rating)})</span><br><span class="meta">${TC[g.time_class] || esc(g.time_class)} · ${new Date(g.end_time * 1000).toLocaleDateString('pl-PL')} · Ty: ${esc(me.rating)}</span></span>
      <span class="ac">${acc ? 'Acc ' + esc(acc) : ''}<br>Analizuj ▶</span></button>`;
  }).join('') + (list.length > 300 ? `<div class="small muted">Pokazano 300 – użyj filtrów, żeby zawęzić.</div>` : '');
  const left = archives.length - aIdx;
  $('#moreBox').innerHTML = left > 0 ? `<button id="mOne">Wczytaj starszy miesiąc</button><button id="mAll">Wczytaj wszystkie (${left} mies.)</button>` : (archives.length ? '<span class="small muted">Wczytano wszystkie partie.</span>' : '');
  if (left > 0) { $('#mOne').onclick = () => loadMore(1); $('#mAll').onclick = () => loadMore(left); }
}
$('#glist').onclick = e => {
  const b = e.target.closest('.game'); if (!b) return;
  const g = games.find(x => x.url === b.dataset.u); if (!g) return;
  loadGame(g.pgn, { flip: g.black.username.toLowerCase() === user, ccAcc: g.accuracies ? { white: g.accuracies.white?.toFixed(1), black: g.accuracies.black?.toFixed(1) } : null });
};
for (const id of ['#fClass', '#fRes', '#fOpp']) $(id).addEventListener('input', renderGames);
$('#pgnGo').onclick = () => { const t = $('#pgnIn').value.trim(); if (t) loadGame(t); };

function tab(t) {
  $('#tGames').classList.toggle('on', t === 'games'); $('#tReview').classList.toggle('on', t === 'review');
  $('#paneGames').classList.toggle('on', t === 'games'); $('#paneReview').classList.toggle('on', t === 'review');
}
$('#tGames').onclick = () => tab('games'); $('#tReview').onclick = () => tab('review');

// ---------- start ----------
try { const n = localStorage.getItem('ca_nick'); if (n) $('#nick').value = n; } catch { }
buildSquares();
// Pełny Stockfish 19 jest dostępny, gdy aplikację uruchomiono przez start.py (folder engine/ + serwer z COOP/COEP).
async function pickEngine() {
  if (window.nativeEngine) { // aplikacja desktopowa
    const r = await window.nativeEngine.start();
    if (!r || !r.ok) { console.error('natywny silnik:', r && r.error); return null; }
    const threads = Math.max(1, Math.min(64, (r.cpus || 2) - 1)), hash = Math.max(128, Math.min(2048, Math.floor((r.memMB || 4096) / 8)));
    return { native: true, threads, hash, name: `Stockfish 19 (natywny, ${threads} ${threads === 1 ? 'wątek' : threads < 5 ? 'wątki' : 'wątków'})` };
  }
  if (!location.protocol.startsWith('http')) return null;
  const mt = self.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined';
  const threads = mt ? Math.max(1, Math.min(16, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  const url = mt ? 'engine/stockfish-19.js' : 'engine/stockfish-19-single.js';
  try { const r = await fetch(url, { method: 'HEAD' }); if (!r.ok) return null; } catch { return null; }
  return { url, threads, hash: 256, name: `Stockfish 19 (pełny, ${threads} ${threads === 1 ? 'wątek' : threads < 5 ? 'wątki' : 'wątków'})` };
}
// Pełny Stockfish 19 bez dodatkowych plików: pobierany z oficjalnego rejestru npm (CORS), sprawdzany sumą sha512
// i trzymany w pamięci podręcznej przeglądarki, więc pobiera się tylko raz.
const NPM = { url: 'https://registry.npmjs.org/stockfish/-/stockfish-19.0.2.tgz', sri: 'sha512-07S8KS41u7LbhlI3cgdl//zeJtBk9/ul3Q2FId9gWXNRXCoNn3D+iURp8DxYDEZtXhrx8lk6MeZR/jg46/eKIA==', };
async function untar(stream, wanted) {
  const rd = stream.getReader(), chunks = [], out = {};
  const take = async (n, keep) => {
    const o8 = keep ? new Uint8Array(n) : null; let o = 0;
    while (o < n) {
      if (!chunks.length) { const { value, done } = await rd.read(); if (done) throw new Error('uszkodzone archiwum'); chunks.push(value); continue; }
      const c = chunks[0], k = Math.min(c.length, n - o);
      if (o8) o8.set(c.subarray(0, k), o); o += k;
      if (k === c.length) chunks.shift(); else chunks[0] = c.subarray(k);
    }
    return o8;
  };
  const str = (b, a, z) => { let t = ''; for (let i = a; i < z && b[i]; i++) t += String.fromCharCode(b[i]); return t; };
  while (Object.keys(out).length < wanted.length) {
    const h = await take(512, true);
    if (h.every(x => x === 0)) break;
    const pre = str(h, 345, 500), name = (pre ? pre + '/' : '') + str(h, 0, 100);
    const size = parseInt(str(h, 124, 136).trim() || '0', 8), pad = Math.ceil(size / 512) * 512;
    const want = wanted.includes(name) && h[156] !== 120;
    const data = await take(pad, want);
    if (want) out[name] = data.slice(0, size).buffer;
  }
  rd.cancel().catch(() => { });
  return out;
}
async function loadFullFromNpm(onProg, mt) { // mt: wielowątkowa wersja (wymaga izolacji cross-origin)
  const base = mt ? 'stockfish-19' : 'stockfish-19-single', JS = `package/bin/${base}.js`, WASM = `package/bin/${base}.wasm`;
  let c = null;
  try {
    c = await caches.open('stockfish-19.0.2');
    const [a, b] = await Promise.all([c.match(base + '.js'), c.match(base + '.wasm')]);
    if (a && b) return { js: await a.text(), wasm: await b.arrayBuffer() };
  } catch { c = null; }
  const r = await fetch(NPM.url); if (!r.ok) throw new Error('npm: HTTP ' + r.status);
  const total = +r.headers.get('content-length') || 161e6, rd = r.body.getReader(), parts = []; let got = 0;
  for (; ;) { const { value, done } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProg(got, total); }
  const buf = new Uint8Array(got); { let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; } } parts.length = 0;
  const dig = new Uint8Array(await crypto.subtle.digest('SHA-512', buf));
  let b64 = ''; for (let i = 0; i < dig.length; i += 8192) b64 += String.fromCharCode(...dig.subarray(i, i + 8192));
  if ('sha512-' + btoa(b64) !== NPM.sri) throw new Error('suma kontrolna silnika się nie zgadza');
  onProg(got, total, 'rozpakowuję…');
  const files = await untar(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')), [JS, WASM]);
  if (!files[JS] || !files[WASM]) throw new Error('brak plików silnika w paczce');
  const js = new TextDecoder().decode(files[JS]), wasm = files[WASM];
  if (c) try { await c.put(base + '.js', new Response(js)); await c.put(base + '.wasm', new Response(wasm.slice(0))); } catch { }
  return { js, wasm };
}
let engName = '', upgrading = false;
const note = t => { $('#engNote').textContent = t || ''; };
async function startEngine(full) {
  setEngState(full ? 'ładowanie silnika…' : 'ładowanie silnika…');
  const e = new Engine(full);
  try { await e.ready; } catch (err) { e.w.terminate(); throw err; }
  const old = engine; engine = e; if (old) { cache.clear(); rootCache.clear(); old.w.terminate(); }
  engName = full ? full.name : 'Stockfish 19 lite';
  $('#engName').textContent = engName;
  $('#engName').title = full ? 'Pełna sieć NNUE, jak na serwerach chess.com' : 'Wersja lite (mniejsza sieć NNUE), szybsza.';
  setEngState('gotowy'); renderSummary(); refresh();
}
const pref = () => { try { return localStorage.getItem('ca_engine') || 'full'; } catch { return 'full'; } };
async function upgradeFull() {
  if (upgrading || engName.includes('pełny')) return; upgrading = true;
  try {
    const mt = self.crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined';
    const threads = mt ? Math.max(1, Math.min(32, (navigator.hardwareConcurrency || 2) - 1)) : 1;
    const f = await loadFullFromNpm((g, t, s) => note(s ? 'Pełny Stockfish 19: ' + s : `Pobieram pełny Stockfish 19 (tylko raz): ${(g / 1e6).toFixed(0)} / ${(t / 1e6).toFixed(0)} MB – w tym czasie działa lite`), threads > 1);
    while (reviewing) await new Promise(r => setTimeout(r, 500));
    if ($('#engSel').value !== 'full') return;
    note('Uruchamiam pełny silnik…');
    await startEngine({ js: f.js, wasm: f.wasm, threads, hash: 128, name: `Stockfish 19 (pełny${threads > 1 ? ', ' + threads + ' ' + (threads < 5 ? 'wątki' : 'wątków') : ''})` });
    note('');
  } catch (e) { console.error(e); note('Pełny silnik niedostępny (' + e.message + ') – działa wersja lite.'); }
  finally { upgrading = false; }
}
$('#engSel').value = pref();
$('#engSel').onchange = async () => {
  const v = $('#engSel').value; try { localStorage.setItem('ca_engine', v); } catch { }
  while (reviewing) await new Promise(r => setTimeout(r, 500));
  if (v === 'full') upgradeFull(); else if (!engName.includes('lite')) { note(''); startEngine(null); }
};
(async () => {
  const local = await pickEngine(); // folder engine/ (start.py / GitHub Actions) – wielowątkowy
  if (local) { try { $('#engRow').hidden = true; $('#engNative').hidden = false; $('#engNative b').textContent = local.name; await startEngine(local); return; } catch (e) { console.error(e); $('#engRow').hidden = false; $('#engNative').hidden = true; } }
  try { await startEngine(null); } catch (e) { setEngState('nie udało się uruchomić silnika: ' + e.message); return; }
  if (pref() === 'full') upgradeFull();
})();
update(false);
window.__app = { get main() { return main; }, get engine() { return engine; }, cache, node, playMove, loadGame };
}
