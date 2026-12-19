/**
 * Confined-space rescue tripod: three long legs with foot pads meeting at a
 * head, a winch drum clamped to the near leg with its crank, and the line
 * running from the drum over the head and down the middle to a ring hook.
 * The pointer is how deep the hook should go: the line pays out toward it on
 * a spring and the crank turns with every metre. At rest the hook hangs part
 * way down, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value (terrain's spring) read from a fixed
 * screen band down the tripod's axis, so the hit never moves with the hook.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FOOT = 44, HEAD = 112, MINL = 10, MAXL = 96, REST = 42, VIEW = [0.612, 0.612, 0.5];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [[0, 0, HEAD + 6]];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([(FOOT + 4) * Math.cos(a), (FOOT + 4) * Math.sin(a), 0]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (c, d, off, u, v, a, b) => P(...[0, 1, 2].map((j) => c[j] + d[j] * off + a * u[j] + b * v[j]));
  /** A cylinder from its centre c along unit d: silhouette and the crease on the end facing us. */
  function cyl(c, d, r, h) {
    const u = unit(Math.abs(d[2]) > 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 0, 1])), v = cross(u, d);
    const ring = (off, rr) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return at(c, d, off, u, v, rr * Math.cos(t), rr * Math.sin(t)); });
    const s = d[0] * VIEW[0] + d[1] * VIEW[1] + d[2] * VIEW[2] > 0 ? 1 : -1;
    return { sil: poly(hull(ring(-h / 2, r).concat(ring(h / 2, r)))), crease: poly(ring((s * h) / 2, r - 1)) };
  }
  const rod = (a, b, r) => { const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return cyl([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], d, r, L).sil; };
  function leg(deg) {
    const a = rad(deg), cx = Math.cos(a), cy = Math.sin(a), lg = mk("g", {}, g);
    mk("path", { class: "sil", d: rod([cx * FOOT, cy * FOOT, 5], [cx * 3, cy * 3, HEAD - 2], 2) }, lg);
    const disc = (r) => circ(r, 24).map((q) => ({ ...q, u: q.u + cx * FOOT, v: q.v + cy * FOOT }));
    put(solid(lg), prism(P, front, disc(5.5), disc(4.4), 0, 3));
    return { cx, cy };
  }
  leg(135); leg(255);
  // the line down the middle and its hook, behind the near leg
  const drop = mk("path", { class: "nf" }, g);
  const hook = mk("g", {}, g), swivel = solid(hook), ring = mk("path", { class: "nf hi" }, hook);
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), HEAD - 4, HEAD + 2));
  const near = leg(15);
  // the winch: a drum across the near leg, its crank on the side facing us
  const W = [near.cx * FOOT * 0.62, near.cy * FOOT * 0.62, 40], ax = [-near.cy, near.cx, 0], rr = [near.cx, near.cy, 0];
  mk("path", { class: "nf", d: seg(P(W[0], W[1], W[2] + 6), P(near.cx * 3, near.cy * 3, HEAD - 3)) }, g);
  put(solid(g), cyl(W, ax, 6, 11));
  const crank = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const hub = W.map((x, j) => x + ax[j] * 6.5);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const key = sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const L = sp.x, z = HEAD - 4 - L, th = L * 0.3;
    drop.setAttribute("d", seg(P(0, 0, HEAD - 4), P(0, 0, z)));
    put(swivel, cyl([0, 0, z - 2], [0, 0, 1], 2, 4));
    ring.setAttribute("d", poly(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(4.5 * Math.sin(t) * 0.7, -4.5 * Math.sin(t) * 0.7, z - 8.5 + 4.5 * Math.cos(t)); })));
    const end = hub.map((x, j) => x + 9 * (Math.cos(th) * rr[j] + Math.sin(th) * (j === 2 ? 1 : 0)));
    crank.setAttribute("d", rod(hub, end, 1.1));
    knob.setAttribute("d", rod(end, end.map((x, j) => x + ax[j] * 5), 1.6));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [hx, hy] = P(0, 0, HEAD - 4), dz = P(0, 0, 0)[1] - P(0, 0, 1)[1], floor = P(0, 0, 0)[1] + 30;
  function aim(p) {
    const over = !!p && Math.abs(p[0] - hx) < 80 && p[1] < floor && p[1] > hy - 20;
    sp.t = over ? clamp((p[1] - hy) / dz - 8, MINL, MAXL) : REST;
    read.textContent = over ? (sp.t / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "rescuetripod",
  means: "A confined-space rescue tripod: the winch crank turns and the line pays out, lowering the hook toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [200, 250], [200, 180], null],
  mount,
});
