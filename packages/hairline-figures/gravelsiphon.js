/**
 * Gravel siphon: a wide clear cylinder over a bed of aquarium gravel, a hose
 * from its top with a squeeze bulb along it, looping over into a bucket. The
 * pointer is where to clean: the cylinder glides over the bed to it and dips
 * down into the gravel, and the water drains, rising in the bucket. At rest the
 * cylinder hovers over the bed off to one side, bright, the bucket part full.
 * The slider is how quickly the cylinder follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position (terrain's spring, on a point); the hit
 * is on the bed's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, flatDot, hull, open, place, poly, prism, proj, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BED = 12, R = 9, TALL = 46, BK = [66, -62], BR = 15, BH = 32, REST = [-24, -14, BED + 10];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const disc = (P, c, d, r, n = 16) => {
  const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...add(add(c, u, r * Math.cos(t)), v, r * Math.sin(t))); });
};
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-58, -46, 0], [42, 46, 0], [42, -46, 0], [-58, 46, 0], [BK[0] + BR, BK[1], 0], [BK[0], BK[1] - BR, BH + 16], [-46, -32, REST[2] + TALL + 16], [26, 34, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the bucket, its water and its handle, behind the bed's right end
  const bring = at(circ(BR, 48), ...BK);
  put(solid(g), prism(P, front, bring, null, 0, BH));
  const water = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, bring, BH)) }, g);
  const hd = [0.707, -0.707, 0];
  mk("path", { class: "nf sil", d: open(Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI; return P(...add([BK[0], BK[1], BH + 12 * Math.sin(t)], hd, BR * Math.cos(t))); })) }, g);
  // the gravel bed and its stones
  const [br, bi] = rings(-58, -46, 42, 46, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, BED));
  let s = 7;
  for (let k = 0; k < 34; k++) {
    s = (s * 9301 + 49297) % 233280; const x = -52 + (s / 233280) * 88;
    s = (s * 9301 + 49297) % 233280; const y = -40 + (s / 233280) * 80;
    place(flatDot(g, C, 1.1 + (k % 3) * 0.4, "dot off"), P(x, y, BED));
  }
  const cyl = solid(g), mouth = mk("path", { class: "nf lo" }, g), hose = mk("path", { class: "nf sil" }, g), bulb = mk("path", { class: "sil" }, g);
  cyl.sil.classList.add("hi");
  const sp = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const cx = spring(REST[0], sp), cy = spring(REST[1], sp), cz = spring(REST[2], sp), lv = spring(0.3);
  let over = null, last = "";

  function draw() {
    const key = [cx.x, cy.x, cz.x, lv.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const x = cx.x, y = cy.x, z0 = Math.max(BED, cz.x), z1 = cz.x + TALL;
    put(cyl, prism(P, front, at(circ(R, 40), x, y), at(circ(R - 1.6, 40), x, y), z0, z1));
    mouth.setAttribute("d", open(ringAt(P, run(at(circ(R, 40), x, y), (q) => !front(q)), z1)));
    const wz = 4 + (BH - 10) * lv.x;
    water.setAttribute("d", open(ringAt(P, run(at(circ(BR - 0.8, 48), ...BK), (q) => !front(q)), wz)));
    const a = [x, y, z1], b = [BK[0] - 6, BK[1] + 6, BH + 2], c = [(x + b[0]) / 2, (y + b[1]) / 2, Math.max(z1, BH) + 34];
    const q = (t) => [0, 1, 2].map((j) => (1 - t) ** 2 * a[j] + 2 * (1 - t) * t * c[j] + t * t * b[j]);
    hose.setAttribute("d", open(Array.from({ length: 21 }, (_, i) => P(...q(i / 20))).concat([P(...add(b, [1, -1, -4]))])));
    const m0 = q(0.3), m1 = q(0.36), m2 = q(0.42), d = nrm(add(m2, m0, -1));
    bulb.setAttribute("d", poly(hull(disc(P, m0, d, 1.6).concat(disc(P, m1, d, 5), disc(P, m2, d, 1.6)))));
  }

  const B = register(stage, (dt) => { let m = false; for (const v of [cx, cy, cz, lv]) if (stepS(v, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    cx.t = x; cy.t = y;
    const dip = over ? clamp(1 - Math.hypot(x - 6, y) / 90, 0.35, 1) : 0;
    cz.t = over ? BED - 10 * dip : REST[2];
    lv.t = over ? 0.3 + 0.65 * dip : 0.3;
    read.textContent = over ? (0.6 + 1.8 * dip).toFixed(1) + " l" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BED);
      over = x < -70 || x > 54 || Math.abs(y) > 58 ? null : [clamp(x, -46, 26), clamp(y, -32, 34)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { for (const sp2 of [cx, cy, cz]) { sp2.k = 100 * v; sp2.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gravelsiphon",
  means: "A gravel siphon over an aquarium bed: the cylinder glides to the pointer and dips into the gravel, and water drains to the bucket.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[154, 165], [165, 223], [162, 255], null],
  mount,
});
