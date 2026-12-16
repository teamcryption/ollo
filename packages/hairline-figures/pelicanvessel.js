/**
 * Pelican vessel: the alchemist's circulating glass. A round belly on a foot,
 * a tall neck under a bulb capital, and two curved arms that loop from the
 * neck back down into the belly's sides. The pointer, held on an arm, is how
 * far the vapour has circled: the beads of vapour fill the arms from the neck
 * down to that point, on a spring, and the arm it holds is bright. At rest the
 * vapour is a third of the way round. The slider is the spring's stiffness.
 *
 * The pattern: a continuous value read off fixed geometry (the arms never move).
 */
const {
  Cam, circ, fit, facing, fillet, flatDot, hull, open, place, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SQ = Math.SQRT1_2, W = (u, d, z) => [(u + d) * SQ, (d - u) * SQ, z];
const R = 26, ZC = 30, NB = 9, REST = 0.38, REST_SIDE = 1;
const bz = (a, b, c, d, t) => { const s = 1 - t; return a * s * s * s + 3 * b * s * s * t + 3 * c * s * t * t + d * t * t * t; };
const armPts = (sg) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [sg * bz(5, 54, 58, 21, t), bz(86, 92, 46, 36, t)]; });

function tube(pts, w) {
  const L = [], Rr = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    L.push([p[0] - (dy / n) * w, p[1] + (dx / n) * w]); Rr.push([p[0] + (dy / n) * w, p[1] - (dx / n) * w]);
  });
  const ring = L.concat(Rr.reverse());
  return fillet(ring, ring.map(() => w * 0.8), 3);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [W(-60, 0, 0), W(60, 0, 0), W(0, 0, 121), W(0, -R, 0), W(0, R, 0)], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const S = (u, z) => P(...W(u, 0, z));

  put(solid(g), prism(P, front, circ(12, 40), circ(10, 40), 0, 5));
  const bulb = [];
  for (let i = 0; i <= 12; i++) { const t = -Math.PI / 2 + (i / 12) * Math.PI; bulb.push(...ringAt(P, circ(Math.max(0.5, R * Math.cos(t)), 40), ZC + 3 + R * Math.sin(t))); }
  mk("path", { d: poly(hull(bulb)), class: "sil" }, g);
  mk("path", { d: open(ringAt(P, run(circ(23, 48), front), ZC - 9)), class: "nf lo" }, g);
  put(solid(g), prism(P, front, circ(6, 32), circ(4.6, 32), ZC + R - 2, 98));

  const arms = [-1, 1].map((sg) => {
    const pts = armPts(sg).map(([u, z]) => S(u, z));
    const el = mk("path", { d: poly(tube(pts, 5)), class: "sil" }, g);
    const beads = [];
    for (let k = 0; k < NB; k++) {
      const s = (k + 1) / (NB + 1), i = Math.round(s * 24), dot = flatDot(g, C, 1.5, "dot off");
      place(dot, pts[i]); beads.push({ s, dot, cls: "dot off" });
    }
    return { sg, pts, el, beads };
  });

  const cap = [];
  for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + (i / 8) * Math.PI; cap.push(...ringAt(P, circ(Math.max(0.5, 11 * Math.cos(t)), 32), 107 + 10 * Math.sin(t))); }
  mk("path", { d: poly(hull(cap)), class: "sil" }, g);
  put(solid(g), prism(P, front, circ(3.4, 24), circ(2.4, 24), 116, 121));

  const v = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, side = REST_SIDE, over = false;
  function draw() {
    const x = Math.round(v.x * 100) / 100;
    if (x === last) return;
    last = x;
    for (const a of arms) for (const b of a.beads) {
      const cls = b.s <= x ? "dot m" : "dot off";
      if (cls !== b.cls) { b.cls = cls; b.dot.setAttribute("class", cls); }
    }
  }
  const B = register(stage, (dt) => { const m = stepS(v, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(t, sd) {
    over = t !== null;
    v.t = over ? t : REST; side = over ? sd : REST_SIDE;
    arms.forEach((a, k) => a.el.classList.toggle("hi", k === side));
    read.textContent = over ? `${Math.round(20 + v.t * 230)} ml` : "rest";
    B.wake();
  }
  function hit([sx, sy]) {
    let best = null, bd = 22;
    arms.forEach((a, k) => a.pts.forEach((q, i) => { const dd = Math.hypot(q[0] - sx, q[1] - sy); if (dd < bd) { bd = dd; best = [Math.max(0.06, i / 24), k]; } }));
    return best;
  }
  bag.add(pointer(stage, {
    move: (p) => { const h = hit(p); h ? retarget(h[0], h[1]) : retarget(null); },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return {
    set: (s) => { v.k = 100 * s; v.c = 18 * Math.sqrt(s); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pelicanvessel",
  means: "A pelican circulating glass: vapour beads fill the curved arms from the neck down to where the pointer holds an arm.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[285, 146], [164, 110], [260, 188], null],
  mount,
});
