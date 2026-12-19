/**
 * Geneva drive: a pin wheel beside a four-slot cross on one base plate. The
 * pointer turns the pin wheel to face it; each time the pin passes through a
 * slot the cross steps a quarter turn, and between slots it stays locked. At
 * rest the pin sits half-way into a slot, bright. The slider is how quickly
 * the wheel follows.
 *
 * The pattern: a continuous angle on a spring, with the cross derived from it
 * by the mechanism; the hit is on the base's plane, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 40, A = D / Math.SQRT2, RO = D / Math.SQRT2, RHO = 21, W = 2.8, RIN = D - A - 1;
const Q = Math.PI / 4, REST = Math.PI - rad(25);
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function crossOutline() {
  const pts = [], at = (th, r, o) => [r * Math.cos(th) - o * Math.sin(th), r * Math.sin(th) + o * Math.cos(th)];
  let sg = 0;
  for (let lo = 0, hi = Math.PI / 2, i = 0; i < 30; i++) { sg = (lo + hi) / 2; const g = Math.PI + Q + sg; if (Math.hypot(D * Math.cos(Q) + RHO * Math.cos(g), D * Math.sin(Q) + RHO * Math.sin(g)) < RO) lo = sg; else hi = sg; }
  for (let j = 0; j < 4; j++) {
    const th = (j * Math.PI) / 2, RW = Math.sqrt(RO * RO - W * W);
    pts.push(at(th, RW, -W));
    for (let k = 0; k <= 6; k++) { const f = (k / 6) * Math.PI; pts.push(at(th, RIN - W * Math.sin(f), -W * Math.cos(f))); }
    pts.push(at(th, RW, W));
    const lc = [D * Math.cos(th + Q), D * Math.sin(th + Q)];
    for (let k = 0; k <= 10; k++) { const g = th + Q + Math.PI + sg - (2 * sg * k) / 10; pts.push([lc[0] + RHO * Math.cos(g), lc[1] + RHO * Math.sin(g)]); }
  }
  return fillet(pts, pts.map(() => 0.7), 2);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-36, -38, -5], [80, 38, -5], [80, -38, -5], [-36, 38, -5], [0, 0, 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-36, -38, 80, 38, 8, 2);
  put(solid(g), prism(P, front, br, bi, -5, 0));
  put(solid(g), prism(P, front, disc(D, 0, A + 4, 64), disc(D, 0, A + 2.8, 64), 0, 2.5));
  const crank = mk("path", { class: "nf lo" }, g);
  const outline = crossOutline();
  const cBack = mk("path", { class: "lo" }, g), cTop = mk("path", { class: "sil" }, g);
  put(solid(g), prism(P, front, disc(0, 0, 5, 24), null, 7, 10));
  put(solid(g), prism(P, front, disc(D, 0, 5, 24), null, 2.5, 6));
  const pin = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function mech(phi) {
    const t = phi - Math.PI, k = Math.round(t / (Math.PI * 2)), s = t - k * Math.PI * 2;
    const px = D + A * Math.cos(phi), py = A * Math.sin(phi);
    const cross = Math.abs(s) < Q ? -k * Math.PI / 2 + Math.atan2(py, px) : -k * Math.PI / 2 + (s > 0 ? -Q : Q);
    return { px, py, cross, n: k + (s >= 0 ? 1 : 0) };
  }
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const m = mech(sp.x), c = Math.cos(m.cross), s = Math.sin(m.cross);
    const rot = outline.map(([u, v]) => [u * c - v * s, u * s + v * c]);
    cBack.setAttribute("d", poly(rot.map(([u, v]) => P(u, v, 4))));
    cTop.setAttribute("d", poly(rot.map(([u, v]) => P(u, v, 7))));
    crank.setAttribute("d", seg(P(D, 0, 2.5), P(m.px, m.py, 2.5)));
    put(pin, prism(P, front, disc(m.px, m.py, 2.3, 20), null, 2.5, 10));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(aim) {
    sp.t = aim == null ? sp.t + wrap(REST - sp.t) : sp.t + wrap(aim - sp.t);
    const n = mech(sp.t).n;
    pin.sil.classList.toggle("hi", !over);
    cTop.classList.toggle("hi", over);
    read.textContent = over ? "step " + ((((n % 4) + 4) % 4) + 1) : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x - 22, y) < 80 && Math.hypot(x - D, y) > 3;
      retarget(over ? Math.atan2(y, x - D) : null);
    },
    leave: () => { over = false; retarget(null); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "genevadrive",
  means: "A Geneva drive: the pointer turns the pin wheel, and each pass of the pin steps the cross a quarter turn.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[270, 148], [270, 192], [182, 193], [183, 149], null],
  mount,
});
