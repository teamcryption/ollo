/**
 * Car ferry: a broad hull with a deckhouse and bridge; at the bow the visor lifts on its top hinge and the car ramp lowers out of it as the pointer moves to the bow. At rest the visor stands a little open, bright.
 *
 * The pattern: one part answering the pointer, on a spring (a continuous reach).
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, proj, rad, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, register, solid,
} = HL;

/** A rounded box, its top inset by tt and its foot by tb; points through tf. */
function box(x0, y0, x1, y1, r, z0, z1, o = {}) {
  const { tt = 0, tb = 0, b = 1.2, tf = (p) => p, C, crease = true } = o;
  const ring = (i, z) => rrect(x0 + i, y0 + i, x1 - i, y1 - i, Math.max(0.3, Math.min(r - i, (Math.min(x1 - x0, y1 - y0) - 2 * i) / 2 - 0.01)), 4);
  const s = ring(tb, z0).map((q) => [q.u, q.v, z0]).concat(ring(tt, z1).map((q) => [q.u, q.v, z1])).map(tf);
  const c = crease && C ? run(ring(tt + b, z1), facing(C)).map((q) => tf([q.u, q.v, z1])) : null;
  return { s, c };
}
/** Swings [x, y, z] about the y axis through (ox, oz). */
const rotY = (ox, oz, ang) => ([x, y, z]) => [ox + (x - ox) * Math.cos(ang) - (z - oz) * Math.sin(ang), y, oz + (x - ox) * Math.sin(ang) + (z - oz) * Math.cos(ang)];

const REST = 0.18;
const ORDER = (a) => a > 0.3 ? [0, 1, 2, 4, 3] : [0, 1, 2, 3, 4];
const ANG = (a) => lerp(0, 72, a);
const SAY = (a) => Math.round(ANG(a)) + "°";
const HIT = (sx, sy, b) => (sx - b[0]) / (b[2] - b[0]) * 1.7 - 0.45;
function geom(a, C) {
  return [
    box(-56, -18, 46, 18, 6, 0, 14, { tb: 3, C }),
    box(-48, -15, 22, 15, 4, 14, 28, { tt: 1, C }),
    box(-40, -10, -16, 10, 3, 28, 36, { tt: 1, C }),
    box(42, -11, 45, 11, 1.2, 2, 18, { tf: rotY(43.5, 2, -rad(lerp(0, 96, clamp((a - 0.2) / 0.8, 0, 1)))), crease: false }),
    { ...box(40, -17, 58, 17, 10, 2, 16, { tt: 2, C, tf: rotY(46, 16, rad(ANG(a))) }), hi: 1 },
  ];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, last = NaN, lastOrd = "";
  const probe = Cam(45, 0.5, 1);
  const all = [0, REST, 1].flatMap((a) => geom(a, probe).flatMap((p) => p.s));
  const p1 = proj(probe), q1 = all.map((w) => p1(...w));
  const w1 = Math.max(...q1.map((q) => q[0])) - Math.min(...q1.map((q) => q[0]));
  const h1 = Math.max(...q1.map((q) => q[1])) - Math.min(...q1.map((q) => q[1]));
  const C = Cam(45, 0.5, Math.min(300 / w1, (typeof HB === "number" ? HB : 228) / h1, typeof SMAX === "number" ? SMAX : 2.6));
  fit(C, all, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const els = geom(REST, C).map((pt) => {
    const sd = solid(g);
    if (pt.hi) sd.sil.classList.add("hi");
    return sd;
  });
  const qs = all.map((w) => P(...w)), xs = qs.map((q) => q[0]), ys = qs.map((q) => q[1]);
  const box = [Math.min(...xs) - 8, Math.min(...ys) - 8, Math.max(...xs) + 8, Math.max(...ys) + 8];
  function draw(a) {
    if (a === last) return;
    last = a;
    geom(a, C).forEach((pt, i) => {
      els[i].sil.setAttribute("d", poly(hull(pt.s.map((w) => P(...w)))));
      els[i].cr.setAttribute("d", (pt.c ? open(pt.c.map((w) => P(...w))) : "") + (pt.l ? pt.l.map(([u, v]) => seg(P(...u), P(...v))).join("") : ""));
    });
    const o = ORDER(a).join();
    if (o !== lastOrd) { lastOrd = o; ORDER(a).forEach((i) => g.appendChild(els[i].g)); }
  }
  const s = spring(REST);
  const Bk = register(stage, (dt) => { const m = stepS(s, dt); draw(Math.round(s.x * 1e4) / 1e4); return m; });
  bag.add(Bk.unregister);
  function aim(p) {
    let f = -1;
    if (p) {
      const [sx, sy] = p;
      if (sx > box[0] && sx < box[2] && sy > box[1] && sy < box[3]) { const h = HIT(sx, sy, box, C); f = h == null ? -1 : Math.max(0, h); }
    }
    s.t = f < 0 ? REST : clamp(f, 0, 1) * amp;
    read.textContent = f < 0 ? "rest" : SAY(s.t);
    Bk.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "carferry",
  means: "A car ferry: as the pointer moves to the bow, the bow visor lifts on its hinge and the car ramp lowers out.",
  rules: [1, 3, 4, 5, 8],
  range: [0.4, 1, 1],
  tour: [[295,218],[250,190],[307,229],null],
  mount,
});
