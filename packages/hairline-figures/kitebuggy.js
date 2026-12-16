/**
 * Kite buggy: a three-wheeled buggy, seat and backrest over a long frame, its
 * front wheel on a fork with foot bars, flying a curved power kite on two
 * lines. The pointer is where the kite should fly: it swings across the wind
 * window on a spring and the front wheel steers with it. At rest the kite
 * flies off to the left, the front wheel bright. The slider is the window's
 * half-width, in degrees.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is the
 * pointer's screen x against fixed bounds, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LK = 62, RA = 20, H = [-2, 0, 15], REST = -28, FW = [24, 0, 6.5];
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const D = nrm([-1, -1, 0]), E = nrm([1, -1, 0]);
const kitePos = (t) => { const th = rad(t), el = rad(15 + 35 * Math.cos(th)); return add(H, add(add([0, 0, 0], E, Math.sin(th) * Math.cos(el)), add(D.map((x) => x * Math.cos(th) * Math.cos(el)), [0, 0, Math.sin(el)])), LK); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value, over = false;
  const C = Cam(45, 0.5, 2.75);
  const ext = [-75, 0, 75].map(kitePos).flatMap((k) => [add(k, [0, 0, 12]), add(k, [0, 0, -14]), add(k, E, 20), add(k, E, -20)]);
  fit(C, ext.concat([[-20, -18, 0], [30, 18, 0], [-20, 18, 0], [30, -18, 0]]), 200, 166);
  const P = proj(C), front = facing(C), Pv = (v) => P(v[0], v[1], v[2]);
  const g = mk("g", {}, svg);
  const lines = mk("path", { class: "nf" }, g), kite = solid(g), ribs = mk("path", { class: "nf lo" }, kite.g);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  /** A wheel: a disc of radius r about c, rolling along dir, as the hull of its two faces and one face's rim. */
  function wheel(el, c, dir, r, w) {
    const ax = cross([0, 0, 1], dir), face = (k, rr) => circ(rr, 28).map((q) => Pv(add(add(add(c, ax, k), dir, q.u), [0, 0, 1], q.v)));
    const near = ax[0] + ax[1] > 0 ? 1 : -1;
    el.sil.setAttribute("d", poly(hull(face(w / 2, r).concat(face(-w / 2, r)))));
    el.cr.setAttribute("d", poly(face((near * w) / 2, r - 1.6)) + poly(face((near * w) / 2, 1.2)));
  }
  wheel(solid(g), [-14, -15, 6], [1, 0, 0], 6, 3);
  block(-15.5, -15, -12.5, 15, 1.5, 0.6, 5, 7);
  block(-15, -6, -12, 6, 1.5, 0.7, 7, 21);
  block(-12, -6, -1, 6, 3, 1, 7, 10);
  block(-12, -1.5, 22, 1.5, 1.5, 0.6, 6, 8);
  mk("path", { class: "nf sil", d: seg(P(-2, -6, 15), P(-2, 6, 15)) }, g);
  wheel(solid(g), [-14, 15, 6], [1, 0, 0], 6, 3);
  const fw = solid(g), fork = mk("path", { class: "nf sil" }, g);
  const th = spring(REST);
  let drawn = NaN;

  function draw() {
    const t = th.x;
    if (t === drawn) return;
    drawn = t;
    const K = kitePos(t), n = nrm(add(H, K, -1)), e1 = nrm(cross([0, 0, 1], n)), e2 = cross(n, e1);
    const at = (s, c) => { const f = rad(s * 70); return add(add(add(K, e1, RA * Math.sin(f)), n, RA * (1 - Math.cos(f))), e2, c * (1 - 0.45 * s * s)); };
    const ss = Array.from({ length: 15 }, (_, i) => -1 + i / 7);
    kite.sil.setAttribute("d", poly(ss.map((s) => Pv(at(s, 6))).concat(ss.slice().reverse().map((s) => Pv(at(s, -4))))));
    ribs.setAttribute("d", ss.filter((_, i) => i % 2 === 1).map((s) => seg(Pv(at(s, 6)), Pv(at(s, -4)))).join(""));
    const flip = e1[1] > 0 ? 1 : -1;
    lines.setAttribute("d", seg(Pv(at(1, 0)), P(-2, 6 * flip, 15)) + seg(Pv(at(-1, 0)), P(-2, -6 * flip, 15)));
    const st = rad(-t * 0.3), dir = [Math.cos(st), Math.sin(st), 0], ax = cross([0, 0, 1], dir);
    wheel(fw, FW, dir, 6.5, 3);
    const top = [24, 0, 15];
    fork.setAttribute("d", seg(P(21, 0, 8), Pv(top)) + seg(Pv(add(top, ax, 2.4)), Pv(add(FW, ax, 2.4))) + seg(Pv(add(top, ax, -2.4)), Pv(add(FW, ax, -2.4))) + seg(Pv(add(top, ax, 8)), Pv(add(top, ax, -8))));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(t) {
    th.t = t ?? REST;
    kite.sil.classList.toggle("hi", t != null);
    fw.sil.classList.toggle("hi", t == null);
    read.textContent = t == null ? "rest" : Math.round(t) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = true; retarget(clamp((p[0] - 200) / 130, -1, 1) * span); },
    leave: () => { over = false; retarget(null); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { span = v; if (!over) retarget(null); }, destroy: bag.dispose };
}

hairline({
  name: "kitebuggy",
  means: "A three-wheeled kite buggy flying a power kite: the kite swings across the wind to the pointer and the front wheel steers.",
  rules: [1, 3, 5, 8],
  range: [40, 60, 75],
  tour: [[320, 80], [90, 100], [230, 70], null],
  mount,
});
