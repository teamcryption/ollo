/**
 * Gobo: a profile lantern hung from a bar on its yoke, a round lamp housing,
 * a lens tube toward us, and a gobo rotator dropped into the slot on top.
 * Through the lens the gobo disc shows its cut-outs. The pointer turns the
 * rotator: the disc spins round to the pointer's angle about the lens, on a
 * spring, and the read-out gives the rotator's speed for that setting. At
 * rest the disc sits turned a little, one cut-out bright. The slider is the
 * spring.
 *
 * The pattern: a continuous aim on an angle (spotlights); the hit reads the
 * pointer against the lens, which never moves.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const n0 = Math.hypot(1, 0.35, 0.22), D = [1 / n0, 0.35 / n0, -0.22 / n0], AZ = Math.atan2(D[1], D[0]);
const nu = Math.hypot(D[0], D[1]), U = [-D[1] / nu, D[0] / nu, 0];
const V = [U[1] * D[2] - U[2] * D[1], U[2] * D[0] - U[0] * D[2], U[0] * D[1] - U[1] * D[0]];
const HOLES = [[5.4, 2], [5, 1.2], [5.6, 1.6], [4.8, 1], [5.5, 1.8], [5, 1.3]];
const REST = 0.5, BAR = 36;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  // a point on the lantern's axis, `off` along it, at radius r and angle t round it
  const W = (off, r, t, ax = D, c = [0, 0, 0]) => {
    const u = ax === D ? U : D, v = ax === D ? V : [0, 0, 1];
    return [0, 1, 2].map((j) => c[j] + ax[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]));
  };
  fit(C, [W(-28, 15, 0), W(-28, 15, Math.PI), W(24, 11, -Math.PI / 2), W(-28, 15, Math.PI / 2), [24, -24, BAR], [-24, 24, BAR], [0, 0, BAR + 3]], 200, 160);
  const P = proj(C), front = facing(C);
  const ringPts = (off, r, n = 32, ax, c) => Array.from({ length: n }, (_, i) => P(...W(off, r, (i / n) * Math.PI * 2, ax, c)));
  const g = mk("g", {}, svg);

  // the bar, the clamp and the yoke, the housing, the rotator, the lens tube
  mk("path", { class: "sil", d: poly(hull(ringPts(-30, 2.6, 16, U, [0, 0, BAR]).concat(ringPts(30, 2.6, 16, U, [0, 0, BAR])))) }, g);
  const [cr, ci] = rings(-3, -3, 3, 3, 1.2, 0.5);
  put(solid(g), prism(P, front, turn(cr, Math.PI / 4, 0, 0), turn(ci, Math.PI / 4, 0, 0), BAR - 9, BAR - 1));
  const a = W(0, 16.5, 0), b = W(0, 16.5, Math.PI);
  mk("path", { class: "nf sil", d: seg(P(...a), P(a[0], a[1], BAR - 6)) + seg(P(a[0], a[1], BAR - 6), P(b[0], b[1], BAR - 6)) + seg(P(b[0], b[1], BAR - 6), P(...b)) }, g);
  const house = mk("path", { class: "sil", d: poly(hull(ringPts(-28, 13).concat(ringPts(-2, 15)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringPts(-2, 13.6)) }, g);
  const cx = D[0] * -12, cy = D[1] * -12;
  const [rr, ri] = rings(-2.5, -12, 2.5, 12, 1.4, 0.6);
  put(solid(g), prism(P, front, turn(rr, AZ, cx, cy), turn(ri, AZ, cx, cy), 6, 21));
  mk("path", { class: "sil", d: poly(hull(ringPts(-2, 10.5).concat(ringPts(22, 11.5)))) }, g);
  mk("path", { class: "nf", d: poly(ringPts(22, 10.4, 40)) }, g);
  const disc = mk("path", { class: "nf lo", d: poly(ringPts(21, 8.6, 40)) }, g);
  const holes = HOLES.map((_, k) => mk("path", { class: k === 0 ? "nf hi" : "nf lo" }, g));
  void house; void disc;

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(th.x * 1000) / 1000;
    if (t === last) return;
    last = t;
    HOLES.forEach(([rad, r], k) => {
      const at = t + (k / HOLES.length) * Math.PI * 2, o = W(21, rad, at);
      holes[k].setAttribute("d", poly(Array.from({ length: 12 }, (_, i) => {
        const q = (i / 12) * Math.PI * 2;
        return P(...[0, 1, 2].map((j) => o[j] + r * (Math.cos(q) * U[j] + Math.sin(q) * V[j])));
      })));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(...W(22, 0, 0));
  function aim(t) {
    th.t = th.t + wrap(t - th.t);
    const f = ((wrap(t - REST) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
    read.textContent = t === REST ? "rest" : Math.round(f * 30) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = sx - L[0], dy = sy - L[1], r = Math.hypot(dx, dy);
      aim(r > 150 || r < 3 ? REST : Math.atan2(-dy, dx) + 0.0001);
    },
    leave: () => aim(REST),
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  draw();
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gobo",
  means: "A stage lantern with a gobo rotator: the disc behind the lens spins round to the pointer's angle, and the read-out gives the speed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[282, 238], [200, 158], [248, 279], null],
  mount,
});
