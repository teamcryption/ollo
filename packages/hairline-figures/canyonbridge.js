/**
 * Canyon bridge: two cliffs of stepped rock face each other over a river,
 * pines on one and a boulder on the other, and a rope bridge slung across.
 * The pointer is a weight on the planks: the deck sags deepest under it and
 * sways toward the viewer, the hand ropes following. At rest the deck hangs
 * in a shallow curve, its near hand rope bright. The slider is the sag.
 *
 * The pattern: a continuous reach with a falloff along one row (springs).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, limbs, extruded profiles, outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const grp = (p = g) => mk("g", {}, p);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const at = (q) => ({ ...q, u: q.u + x, v: q.v + y }), s = solid(p);
    put(s, prism(P, front, circ(r, 28).map(at), circ(r - b, 28).map(at), z0, z1));
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const soft = (d, r) => fillet(pts(d), d.map(() => r), 4);
  const face = (p, d, r = 1.5, cls = "lo") => line(p, poly(soft(d, r)), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // the outline round two or more world points, each a disc of radius r on screen
  const limb = (d, r) => poly(hull(d.flatMap((q) => { const c = P(...q); return circ(r * S, 20).map((e) => [c[0] + e.u, c[1] + e.v]); })));
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, S, front, g, grp, line, box, post, pts, soft, face, fy, fx, top, limb, shift };
}

const N = 13, A = 62, Z = 92, HW = 10, REST = 11, Q = Math.SQRT1_2;
// the figure is laid out across the screen: a to the right, d toward the viewer
const at = (a, d, z) => [(a + d) * Q, (d - a) * Q, z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const K = kit(svg, 1.12, [at(-140, 0, 0), at(140, 0, 0), at(0, 66, -8), at(-95, -30, 132)], 168), { P, g, grp, line, limb } = K;
  const W = (a, d, z) => P(...at(a, d, z));
  // a bed of rock: a convex plan with soft corners, a little wider at its foot
  const rock = (p, plan, z0, z1, flare = 3) => {
    const ca = plan.reduce((s, q) => s + q[0], 0) / plan.length, cd = plan.reduce((s, q) => s + q[1], 0) / plan.length;
    const ring = (o, z) => fillet(plan.map(([a, d]) => { const l = Math.hypot(a - ca, d - cd); return W(a + ((a - ca) / l) * o, d + ((d - cd) / l) * o, z); }), plan.map(() => 9), 4);
    const s = solid(p), rim = ring(-2.4, z1), mid = W(ca, cd, z1)[1];
    s.sil.setAttribute("d", poly(hull(ring(flare, z0).concat(ring(0, z1)))));
    const n = rim.length, k0 = rim.findIndex((q, i) => q[1] > mid && rim[(i + n - 1) % n][1] <= mid);
    const near = []; for (let i = 0; i < n && rim[(k0 + i) % n][1] > mid; i++) near.push(rim[(k0 + i) % n]);
    s.cr.setAttribute("d", open(near));
    return s;
  };
  // the ground, and the river running out between the cliffs
  rock(g, [[-128, -38], [-60, -62], [64, -62], [130, -34], [136, 18], [76, 60], [-72, 62], [-136, 22]], -8, 0, 0);
  const bank = (s, k) => { const r = []; for (let i = 0; i <= 24; i++) { const d = -56 + i * 4.7; r.push(W(s + 7 * Math.sin(d / 17 + 0.6) * k, d, 0)); } return open(r); };
  line(g, bank(-27, 1) + bank(27, 1), "nf");
  for (const [a, d, l] of [[-9, -28, 20], [8, -6, 22], [-12, 12, 20], [9, 30, 18], [-4, 42, 12]]) {
    const r = []; for (let i = 0; i <= 8; i++) { const e = d + (l * i) / 8; r.push(W(a + 5 * Math.sin(e / 17 + 0.6), e, 0)); } line(g, open(r));
  }
  // the cliffs, bed on bed, each stepping back from the river
  const beds = (s, list) => list.forEach(([near, far, df, db, z0, z1]) => rock(g, [[s * near, db + 8], [s * (near + 18), db], [s * (far - 16), db + 3], [s * far, db + 20], [s * (far - 5), df - 16], [s * (far - 34), df], [s * (near + 9), df - 5], [s * (near - 2), df - 20]], z0, z1));
  beds(-1, [[40, 130, 46, -44, 0, 24], [48, 124, 41, -40, 24, 44], [45, 121, 38, -38, 44, 70], [56, 116, 33, -34, 70, Z]]);
  beds(1, [[42, 130, 44, -42, 0, 30], [47, 125, 40, -39, 30, 52], [53, 120, 36, -36, 52, 66], [56, 116, 32, -32, 66, Z]]);
  // pines on the left, a boulder and a small pine on the right
  const pine = (a, d, h) => {
    line(g, limb([at(a, d, Z), at(a, d, Z + 6)], 1.4), "");
    for (const [z, r, t] of [[0.14, 0.27, 0.62], [0.42, 0.2, 1]]) line(g, poly(hull(circ(r * h, 24).map((q) => W(a + q.u, d + q.v, Z + z * h)).concat([W(a, d, Z + t * h)]))), "");
  };
  pine(-84, -14, 40); pine(-101, 0, 32); pine(101, -8, 34);
  rock(g, [[84, 9], [93, 7], [97, 12], [92, 17], [85, 16]], Z, Z + 10, 6);

  const stake = (a, d) => line(g, limb([at(a, d, Z), at(a, d, Z + 21)], 1.8), "");
  for (const s of [-1, 1]) stake(s * (A + 3), -HW);
  const farR = line(g, "", "nf"), farH = line(g, ""), deck = [], hung = grp();
  for (let i = 0; i < N; i++) deck.push({ el: line(hung, "", ""), z: spring(0), d: spring(0) });
  const nearH = line(g, ""), nearR = line(g, "", "nf hi");
  for (const s of [-1, 1]) stake(s * (A + 3), HW);

  const pa = (i) => -A + ((i + 0.5) * 2 * A) / N, arc = (i) => Math.cos((pa(i) / A) * Math.PI / 2);
  let last = "";
  function draw() {
    const key = deck.map((p) => p.z.x.toFixed(2) + p.d.x.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const zs = deck.map((p) => Z - p.z.x), ds = deck.map((p) => p.d.x), w = A / N - 0.9;
    const edge = (i, e) => { const j = i + e; return j < 0 || j >= N ? (zs[i] + Z) / 2 : (zs[i] + zs[j]) / 2; };
    deck.forEach((p, i) => {
      const a = pa(i), zl = lerp(zs[i], edge(i, -1), 0.85), zr = lerp(zs[i], edge(i, 1), 0.85);
      p.el.setAttribute("d", poly(fillet([W(a - w, ds[i] - HW, zl), W(a + w, ds[i] - HW, zr), W(a + w, ds[i] + HW, zr), W(a + w, ds[i] + HW, zr - 2.4), W(a - w, ds[i] + HW, zl - 2.4), W(a - w, ds[i] + HW, zl)], [1, 1, 0.5, 1, 1, 0.5], 3)));
    });
    const rope = (s) => open([W(-A - 3, s * HW, Z + 19), ...deck.map((_, i) => W(pa(i), ds[i] + s * HW, zs[i] + 15)), W(A + 3, s * HW, Z + 19)]);
    const hang = (s) => deck.map((_, i) => seg(W(pa(i), ds[i] + s * HW, zs[i] + 15), W(pa(i), ds[i] + s * HW, zs[i]))).join("");
    farR.setAttribute("d", rope(-1)); nearR.setAttribute("d", rope(1));
    farH.setAttribute("d", hang(-1)); nearH.setAttribute("d", hang(1));
  }
  const L = register(stage, (dt) => { let m = false; for (const p of deck) { if (stepS(p.z, dt)) m = true; if (stepS(p.d, dt)) m = true; } draw(); return m; });
  bag.add(L.unregister);

  // the hit: the pointer's place along the span, read off the resting bridge
  const x0 = W(-A, 0, Z)[0], x1 = W(A, 0, Z)[0], ym = W(0, 0, Z)[1];
  function aim(p) {
    const on = p && p[0] > x0 - 30 && p[0] < x1 + 30 && p[1] > ym - 50 && p[1] < ym + 120;
    const a = on ? clamp(((p[0] - x0) / (x1 - x0)) * 2 * A - A, -A * 0.7, A * 0.7) : 0, reach = on ? amp * (0.62 + 0.38 * Math.cos((a / A) * Math.PI / 2)) : 0;
    deck.forEach((e, i) => {
      const t = pa(i), tent = t < a ? (t + A) / (a + A) : (A - t) / (A - a);
      e.z.t = on ? reach * lerp(tent, Math.sin((tent * Math.PI) / 2), 0.7) : REST * arc(i);
      e.d.t = on ? reach * 0.42 * Math.sin((tent * Math.PI) / 2) : -3 * arc(i);
      e.el.classList.toggle("hi", !!on && Math.abs(t - a) < (A / N) * 3.2);
    });
    nearR.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(reach * 5) + " cm" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "canyonbridge",
  means: "A rope bridge between two cliffs: the deck sags deepest under the pointer and sways out over the river.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 50],
  tour: [[160, 110], [200, 120], [240, 110], null],
  mount,
});
