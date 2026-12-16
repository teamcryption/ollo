/**
 * Boxing engine: a wheel hub stood upright under a bridge of two posts and
 * a crossbar, a long screw through the crossbar with a T-handle on top and
 * a cutter at its foot. The pointer is the hand on the handle: sweeping it
 * to the right turns the screw, and the cutter sinks into the hub to bore
 * the axle seat. At rest the cutter has bitten in a little, the handle
 * bright. The slider is how stiff the screw turns (a stiffer or softer spring).
 *
 * The pattern: a continuous turn on a spring; the hit reads the pointer
 * against the frame's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HR = 14, HB = 2.2, HZ0 = 6, HT = 34, CB0 = 60, CB1 = 66, D = 24, MAXD = 20, TURNS = 3, L = 16, REST = 6;
const hr = (z) => HR + HB * Math.sin(Math.PI * clamp((z - HZ0) / (HT - HZ0), 0, 1));
const disc = (x, y, r, n = 18) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rod = (P, a, b, r) => poly(hull(ringAt(P, disc(a[0], a[1], r), a[2]).concat(ringAt(P, disc(b[0], b[1], r), b[2]))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [L, L, 94], [-L, -L, 94], [0, -30, CB1], [0, 30, CB1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (y) => { const [r, i] = rings(-3, y - 3, 3, y + 3, 1.5, 0.8); put(solid(g), prism(P, front, r, i, 6, CB0)); };
  const [br, bi] = rings(-30, -30, 30, 30, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, HZ0));
  post(-D);
  // the hub: a bulged hull, its top crease and two bands
  const pts = [];
  for (let i = 0; i <= 8; i++) { const z = HZ0 + ((HT - HZ0) * i) / 8; pts.push(...ringAt(P, circ(hr(z), 40), z)); }
  put(solid(g), { sil: poly(hull(pts)), crease: open(ringAt(P, run(circ(HR - 1.6, 40), front), HT)) });
  mk("path", { class: "nf lo", d: [0.25, 0.75].map((f) => { const z = HZ0 + (HT - HZ0) * f; return open(ringAt(P, run(circ(hr(z) + 0.1, 40), front), z)); }).join("") }, g);
  const cutter = solid(g), lower = solid(g);
  post(D);
  const [cr, ci] = rings(-4, -D - 4, 4, D + 4, 2, 1);
  put(solid(g), prism(P, front, cr, ci, CB0, CB1));
  const upper = solid(g), threads = mk("path", { class: "nf lo" }, g), bar = mk("path", { class: "sil hi" }, g), knobs = mk("path", { class: "sil hi" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const d = sp.x;
    if (Math.abs(d - last) < 1e-3) return;
    last = d;
    const z0 = HT + 8 - d, z1 = z0 + 5, top = z1 + 40, a = (d / MAXD) * TURNS * Math.PI * 2;
    put(cutter, z1 > HT + 0.3 ? prism(P, front, circ(6, 28), circ(4.8, 28), Math.max(HT, z0), z1) : { sil: "", crease: "" });
    put(lower, prism(P, front, circ(2.4, 16), null, Math.max(HT, z1), CB0));
    put(upper, prism(P, front, circ(2.4, 16), null, CB1, top));
    let th = "";
    for (let z = top - 3 + ((a * 0.5) % 3); z > CB1 + 1; z -= 3) th += open(ringAt(P, run(circ(2.5, 16), front), z));
    threads.setAttribute("d", th);
    const c = Math.cos(a) * L, s = Math.sin(a) * L;
    bar.setAttribute("d", rod(P, [-c, -s, top + 1.5], [c, s, top + 1.5], 1.7));
    knobs.setAttribute("d", rod(P, [c, s, top + 1.5], [c, s, top + 6], 2.3) + rod(P, [-c, -s, top + 1.5], [-c, -s, top + 6], 2.3));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [cx, cy] = P(0, 0, 0);
  function aim(p) {
    const on = !!p && Math.abs(p[0] - cx) < 150 && p[1] > cy - 190 && p[1] < cy + 80;
    const d = on ? clamp((p[0] - cx + 110) / 220, 0, 1) * MAXD : REST;
    sp.t = d;
    read.textContent = on ? Math.round(d) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "boxingengine",
  means: "A hub under a boxing engine: sweep the pointer right to turn the screw's handle and sink the cutter into the hub.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 120], [220, 110], [310, 130], null],
  mount,
});
