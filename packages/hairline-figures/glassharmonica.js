/**
 * Glass harmonica: seven nested glass bowls on one spindle over a case on
 * four legs, a treadle below linked to a crank at the spindle's end. The
 * pointer picks a bowl by where it stands along the row: the spindle turns
 * on a spring (the rim marks travel), the treadle pumps with it, and the
 * chosen bowl is bright. At rest one bowl is bright. The slider is how far
 * the spindle turns.
 *
 * The pattern: one of many in a single row, picked by rest screen x; a spring
 * for the turn.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 7, GAP = 7, W = 4.5, ZC = 46, L = (N - 1) * GAP + W, FAV = 2;
const R = (i) => 15 - i * 1.3;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-10, -14, 0], [L + 10, 14, 0], [-10, 14, 0], [L + 10, -14, 0], [0, 0, ZC + 16], [L, 0, ZC + 16]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const yz = (x, r, zc = ZC, n = 40) => {
    const o = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(P(x, r * Math.cos(t), zc + r * Math.sin(t))); }
    return o;
  };
  const leg = (x, y) => put(solid(g), prism(P, front, disc(x, y, 1.5), null, 0, 26));
  leg(-4, -9); leg(L + 2, -9);
  const tread = mk("path", {}, g);
  leg(-4, 9); leg(L + 2, 9);
  const [cr, ci] = rings(-8, -12, L + 5, 12, 5, 1.5);
  put(solid(g), prism(P, front, cr, ci, 26, 32));
  put(solid(g), prism(P, front, disc(-5, 0, 1.4), null, 32, ZC));
  mk("path", { class: "lo nf", d: seg(P(-6, 0, ZC), P(L + 8, 0, ZC)) }, g);

  const bowls = [];
  for (let i = 0; i < N; i++) {
    const x = i * GAP, r = R(i), grp = mk("g", {}, g);
    const sil = mk("path", { class: "sil", d: poly(hull(yz(x, r).concat(yz(x + W, r)))) }, grp);
    mk("path", { class: "lo nf", d: poly(yz(x + W, r - 1.4)) }, grp);
    bowls.push({ i, x, r, sil, dot: flatDot(grp, C, 1.3, "dot m"), mid: P(x + W / 2, 0, ZC) });
  }
  put(solid(g), prism(P, front, disc(L + 2.5, 0, 1.4), null, 32, ZC));
  mk("path", { d: poly(hull(yz(L + 7, 5, ZC, 28).concat(yz(L + 8.5, 5, ZC, 28)))) }, g);
  const rod = mk("path", { class: "nf" }, g), pin = flatDot(g, C, 1.2, "dot off");

  const REST = 0.6;
  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    for (const b of bowls) { const t = a + b.i * 0.9; place(b.dot, P(b.x + W, b.r * Math.cos(t), ZC + b.r * Math.sin(t))); }
    const tz = 4 + 4 * Math.sin(a * 1.5), cp = P(L + 8.5, 4 * Math.cos(a * 1.5), ZC + 4 * Math.sin(a * 1.5));
    tread.setAttribute("d", poly(hull([P(-2, -5, 2), P(-2, 5, 2), P(L + 9, -5, tz), P(L + 9, 5, tz), P(-2, -5, 3.4), P(-2, 5, 3.4), P(L + 9, -5, tz + 1.4), P(L + 9, 5, tz + 1.4)])));
    rod.setAttribute("d", seg(P(L + 8.5, 0, tz + 1.4), cp));
    place(pin, cp);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    sp.t = a < 0 ? REST : REST + (a + 1) * 1.1 * gain;
    bowls.forEach((b) => b.sil.classList.toggle("hi", b.i === (a < 0 ? FAV : a)));
    read.textContent = a < 0 ? "rest" : 40 + a * 12 + " rpm";
    B.wake();
  }
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    bowls.forEach((b) => { const d = Math.abs(b.mid[0] - sx); if (d < bd) { bd = d; best = b.i; } });
    return bd < 14 && Math.abs(bowls[best].mid[1] - sy) < 45 ? best : -1;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gain = clamp(v, 0, 2); const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "glassharmonica",
  means: "A glass harmonica: the bowl under the pointer is chosen and the spindle turns, the treadle pumping with it.",
  rules: [1, 4, 5, 8],
  range: [0.4, 1, 1.6],
  tour: [[181, 70], [135, 47], [235, 97], null],
  mount,
});
