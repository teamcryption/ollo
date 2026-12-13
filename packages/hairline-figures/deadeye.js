/**
 * Deadeye pair: two round wooden blocks, each with three holes, laced by a
 * lanyard; the upper one hangs in the shroud's strop, the lower sits in its
 * iron strap on the chainplate. The pointer's height is the pull on the
 * lanyard: the lower it goes, the tighter, and the upper block is drawn down
 * toward the lower. At rest it hangs half slack, the lanyard bright. The
 * slider is how quickly the lanyard takes up.
 *
 * The pattern: a continuous value (a spring) on the pointer's screen height,
 * which never moves with the drawing; the laces behind are painted first.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const U0 = Math.hypot(1, 0.5), U = [1 / U0, -0.5 / U0, 0], N = [0.5 / U0, 1 / U0, 0];
const R = 12, T = 9, HL0 = 24, SL = 26, ST = 6, REST = 0.35;
const cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const W = (a, h, n = 0) => [a * U[0] + n * N[0], a * U[1] + n * N[1], h];
function disc(P, c, d, r, n = 24) {
  const u = nz(cr3(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cr3(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, k = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(k(0), k(1), k(2)); });
}
const rod = (P, a, b, r0, r1 = r0, n = 24) => { const d = nz(b.map((x, j) => x - a[j])); return poly(hull(disc(P, a, d, r0, n).concat(disc(P, b, d, r1, n)))); };
const HOLES = (up) => [-1, 0, 1].map((i) => [i * 5.6, i === 0 ? (up ? 5 : -5) : up ? -2.6 : 2.6]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  const top = (s) => HL0 + 2 * R + s;
  fit(C, [W(-R - 2, 0, 0), W(R + 2, 0, 0), W(0, 0, -T), W(0, 0, T), W(0, top(SL) + R + 22, 0), W(0, -2, 0)], 200, 163);
  const P = proj(C), Pw = (...a) => P(...W(...a));
  const g = mk("g", {}, svg);
  const back = mk("path", { class: "nf lo" }, g);
  // the chainplate and its strap: fixed
  mk("path", { class: "sil", d: rod(P, W(0, HL0 - R - 5), W(0, 1), 2.4, 2.4, 4) }, g);
  mk("path", { d: poly(disc(P, W(0, 4, 2.6), N, 1.6, 12)) }, g);
  mk("path", { class: "nf sil", d: open([Pw(-R - 0.6, HL0), Pw(-2.4, HL0 - R - 5)]) + seg(Pw(R + 0.6, HL0), Pw(2.4, HL0 - R - 5)) }, g);
  const strop = mk("path", { class: "nf sil" }, g), shroud = mk("path", { class: "sil" }, g), seize = mk("path", { class: "sil" }, g);
  const block = (h) => {
    const b = { g: mk("g", {}, g) };
    b.sil = mk("path", { class: "sil" }, b.g); b.face = mk("path", { class: "nf lo" }, b.g); b.holes = mk("path", { class: "nf" }, b.g);
    return b;
  };
  const lo = block(), up = block();
  const lace = mk("path", { class: "nf hi" }, g);
  function drawBlock(b, h, upward) {
    b.sil.setAttribute("d", rod(P, W(0, h, -T / 2), W(0, h, T / 2), R));
    b.face.setAttribute("d", poly(disc(P, W(0, h, T / 2), N, R - 1.6)));
    b.holes.setAttribute("d", HOLES(upward).map(([a, dh]) => poly(disc(P, W(a, h + dh, T / 2 + 0.1), N, 1.5, 12))).join(""));
  }
  drawBlock(lo, HL0, true);
  const kv = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const t = spring(REST, kv(value));
  let last = NaN, over = false;
  function draw() {
    if (t.x === last) return;
    last = t.x;
    const s = lerp(SL, ST, t.x), hu = top(s), L = HOLES(true), Up = HOLES(false);
    drawBlock(up, hu, false);
    let f = "", bk = "";
    for (let i = 0; i < 3; i++) f += seg(Pw(Up[i][0], hu + Up[i][1], T / 2), Pw(L[i][0], HL0 + L[i][1], T / 2));
    f += seg(Pw(Up[2][0], hu + Up[2][1], T / 2), Pw(Up[2][0] + 5, hu + Up[2][1] - 9, T / 2 + 1));
    for (let i = 0; i < 2; i++) bk += seg(Pw(L[i][0], HL0 + L[i][1], -T / 2), Pw(Up[i + 1][0], hu + Up[i + 1][1], -T / 2));
    lace.setAttribute("d", f);
    back.setAttribute("d", bk);
    strop.setAttribute("d", open([Pw(-R - 0.6, hu), Pw(-1.8, hu + R + 9)]) + seg(Pw(R + 0.6, hu), Pw(1.8, hu + R + 9)));
    seize.setAttribute("d", rod(P, W(0, hu + R + 8), W(0, hu + R + 12), 2.6, 2.6, 12));
    shroud.setAttribute("d", rod(P, W(0, hu + R + 9), W(0, hu + R + 22), 1.8, 1.8, 12));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);
  const y0 = Pw(0, top(SL) + R, 0)[1], y1 = Pw(0, HL0 - R, 0)[1], xc = Pw(0, 0, 0)[0];
  function pull(v) {
    t.t = v;
    read.textContent = over ? Math.round(lerp(SL, ST, v) * 1.5) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      over = Math.abs(p[0] - xc) < 90;
      pull(over ? clamp((p[1] - y0) / (y1 - y0), 0, 1) : REST);
    },
    leave: () => { over = false; pull(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return { set: (v) => { Object.assign(t, kv(v)); }, destroy: bag.dispose };
}

hairline({
  name: "deadeye",
  means: "A deadeye pair on a ship's shroud: the lower the pointer, the tighter the lanyard draws the upper block down to the lower.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[200, 110], [200, 248], [200, 180], null],
  mount,
});
