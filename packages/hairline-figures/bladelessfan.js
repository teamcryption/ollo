/**
 * Bladeless fan: a tall open loop of air-multiplier ring on a round, slotted
 * intake base. The pointer is where the air should go: the ring oscillates on
 * its neck to face the pointer, on a spring, and its rim is bright. At rest it
 * looks a little off to one side. The slider is the spring's stiffness.
 *
 * The pattern: a continuous aim on a spring; the hit is the pointer's screen
 * x, a band that never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BASE = 36, NECK = 6, RO = 33, RI = 25, SL = 30, DEP = 5, RB = 16;
const MID = Math.PI / 4, SWING = (60 * Math.PI) / 180, REST = MID - (22 * Math.PI) / 180;
const HC = BASE + NECK + RO + SL / 2;
const stad = (R, n = 14) => {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; out.push([R * Math.cos(t), SL / 2 + R * Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = Math.PI + (i / n) * Math.PI; out.push([R * Math.cos(t), -SL / 2 + R * Math.sin(t)]); }
  return out;
};
const OUT = stad(RO), IN = stad(RI);

/** The part of convex polygon a inside convex polygon b. */
function clip(a, b) {
  let ar = 0;
  for (let i = 0; i < b.length; i++) { const p = b[i], q = b[(i + 1) % b.length]; ar += p[0] * q[1] - q[0] * p[1]; }
  const sg = Math.sign(ar);
  let out = a;
  for (let i = 0; i < b.length && out.length; i++) {
    const A = b[i], Bq = b[(i + 1) % b.length], side = (p) => sg * ((Bq[0] - A[0]) * (p[1] - A[1]) - (Bq[1] - A[1]) * (p[0] - A[0]));
    const src = out; out = [];
    for (let j = 0; j < src.length; j++) {
      const p = src[j], q = src[(j + 1) % src.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [RO, -RO, HC], [-RO, RO, HC], [0, 0, HC + RO + SL / 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const base = circ(RB, 40);
  put(solid(g), prism(P, front, base, circ(RB - 1.4, 40), 0, BASE));
  const slits = run(circ(RB, 40), front).slice(2, -2);
  mk("path", { class: "nf lo", d: slits.map((q) => seg(P(q.u, q.v, 9), P(q.u, q.v, BASE - 9))).join("") }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(base, front), 5)) }, g);
  put(solid(g), prism(P, front, circ(6, 24), circ(5, 24), BASE, BASE + NECK + 4));
  const ring = mk("path", { class: "sil" }, g), rim = mk("path", { class: "lo" }, g), wall = mk("path", { class: "lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const n = [Math.cos(a), Math.sin(a)], t = [-Math.sin(a), Math.cos(a)];
    const near = Math.cos(a - MID) >= 0 ? DEP : -DEP;
    const face = (pts, d) => pts.map(([s, h]) => P(s * t[0] + d * n[0], s * t[1] + d * n[1], HC + h));
    ring.setAttribute("d", poly(hull(face(OUT, DEP).concat(face(OUT, -DEP)))));
    const inN = face(IN, near), inF = face(IN, -near);
    rim.setAttribute("d", poly(inN));
    const vis = clip(inF, inN);
    wall.setAttribute("d", vis.length > 2 ? poly(vis) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(a) {
    sp.t = a ?? REST;
    ring.classList.toggle("hi", true);
    read.textContent = a == null ? "rest" : `${Math.round(((MID - a) * 180) / Math.PI)}°`;
    B.wake();
  }

  const sx0 = P(0, 0, 0)[0];
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - sx0;
      if (Math.abs(dx) > 170) return aim(null);
      aim(MID - clamp(dx / 110, -1, 1) * SWING);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bladelessfan",
  means: "A bladeless fan: its open ring oscillates on the slotted base to face the pointer, and the ring's rim is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 120], [120, 140], [230, 100], null],
  mount,
});
