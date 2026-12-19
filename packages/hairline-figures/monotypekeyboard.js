/**
 * Monotype keyboard: a bank of round keys on a low case, and behind it the
 * paper tower with its spool across the top, the punched ribbon hanging down
 * its face. The pointer plays: the keys near it press, the one under it
 * deepest and bright, and the spool turns to pay out ribbon to that key's
 * place. At rest a few keys are down and the ribbon hangs short. The slider
 * is the reach, in key widths.
 *
 * The pattern: a continuous field (pianokeys) over a grid; the hit is on the
 * plane of the keys' resting tops, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NX = 8, NY = 4, KS = 11, KR = 3.6, CZ = 7, KH = 6, X1 = NX * KS + 6, Y1 = NY * KS + 6;
const TX0 = 22, TX1 = 76, TY = -14, TZ = 34, SR = 6, SZ = TZ + SR, PX0 = 40, PX1 = 58;
const CHORD = { 9: 0.6, 10: 1, 11: 0.6 }, FAV = 10, RESTLEN = 9;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const fall = (u) => (u <= 0.4 ? 1 : u <= 1 ? 1 - (u - 0.4) / 0.6 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value * KS, over = null;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, TY, 0], [X1, Y1, 0], [X1, TY, 0], [0, Y1, 0], [TX0, TY, SZ + SR], [TX1, TY, SZ + SR]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };
  block(0, 0, X1, Y1, 3, 1.2, 0, CZ);
  block(TX0, TY, TX1, 0, 3, 1.2, 0, TZ);
  // the spool: a drum lying along x on the tower, its near end showing a spoke that turns
  const pts = [];
  for (const x of [TX0 + 3, TX1 - 3]) for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; pts.push(P(x, TY / 2 + 1 + Math.cos(t) * SR, SZ + Math.sin(t) * SR)); }
  const spool = mk("path", { class: "", d: poly(hull(pts)) }, g);
  const endRing = [];
  for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; endRing.push(P(TX1 - 3, TY / 2 + 1 + Math.cos(t) * (SR - 1), SZ + Math.sin(t) * (SR - 1))); }
  mk("path", { class: "nf lo", d: poly(endRing) }, g);
  const spoke = mk("path", { class: "nf lo" }, g);
  const ribbon = mk("path", { class: "" }, g), holes = mk("path", { class: "nf lo" }, g);
  spool.setAttribute("class", "");

  const keys = [];
  for (let s = 0; s < NX + NY - 1; s++) for (let i = 0; i < NX; i++) {
    const j = s - i;
    if (j < 0 || j >= NY) continue;
    const id = j * NX + i, cx = 3 + KS / 2 + i * KS, cy = 3 + KS / 2 + j * KS;
    const rest = (CHORD[id] || 0) * 3.5;
    keys.push({ id, i, j, cx, cy, el: solid(g), sp: spring(rest, { eps: 0.02 }), rest, drawn: NaN });
  }
  const len = spring(RESTLEN);
  let lastLen = NaN;
  function drawRibbon() {
    const L = clamp(len.x, 2, 32);
    if (L === lastLen) return;
    lastLen = L;
    const y = 0.3, z0 = SZ, z1 = SZ - L;
    ribbon.setAttribute("d", poly([P(PX0, y, z0), P(PX1, y, z0), P(PX1, y, z1), P(PX0, y, z1)]));
    let h = "";
    for (let z = z0 - 3; z > z1 + 1; z -= 2.6) for (const x of [PX0 + 4, PX0 + 9, PX1 - 4]) h += seg(P(x - 0.8, y, z), P(x + 0.8, y, z));
    holes.setAttribute("d", h);
    const a = L / (SR - 1);
    spoke.setAttribute("d", seg(P(TX1 - 3, TY / 2 + 1, SZ), P(TX1 - 3, TY / 2 + 1 + Math.cos(a) * (SR - 1.5), SZ + Math.sin(a) * (SR - 1.5))));
  }
  function drawKey(k) {
    const d = clamp(k.sp.x, 0, KH - 1);
    if (d === k.drawn) return;
    k.drawn = d;
    put(k.el, prism(P, front, disc(k.cx, k.cy, KR), disc(k.cx, k.cy, KR - 0.9), CZ, CZ + KH - d));
  }
  const B = register(stage, (dt) => {
    let m = stepS(len, dt);
    for (const k of keys) { if (stepS(k.sp, dt)) m = true; drawKey(k); }
    drawRibbon();
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let hit = null, bd = Infinity;
    if (over) for (const k of keys) { const d = Math.hypot(k.cx - over[0], k.cy - over[1]); if (d < bd) { bd = d; hit = k; } }
    if (bd > KS * 0.75) hit = null;
    for (const k of keys) {
      k.sp.t = !over ? k.rest : k === hit ? KH - 1 : (KH - 1.6) * fall(Math.hypot(k.cx - over[0], k.cy - over[1]) / reach);
      k.el.sil.classList.toggle("hi", over ? k === hit : k.id === FAV);
    }
    len.t = hit ? 6 + (hit.id / (NX * NY - 1)) * 24 : RESTLEN;
    read.textContent = hit ? (len.t * 0.5).toFixed(1) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], CZ + KH); over = x > -3 && x < X1 + 3 && y > -3 && y < Y1 + 3 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  for (const k of keys) drawKey(k);
  drawRibbon();
  retarget();
  return { set: (v) => { reach = v * KS; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "monotypekeyboard",
  means: "A Monotype keyboard: the keys near the pointer press, and the spool on the paper tower pays out punched ribbon.",
  rules: [1, 3, 5, 9],
  range: [1, 1.8, 3],
  tour: [[206, 200], [155, 140], [225, 233], null],
  mount,
});
