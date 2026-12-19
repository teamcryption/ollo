/**
 * Barrel bolt: a round bolt in its barrel on a back plate, with the keep, an eye on
 * its own plate across the gap. The pointer is where the bolt should stand:
 * it slides along the barrel on a spring, its knob riding the slot, and runs
 * into the keep. At rest it is half thrown and its knob is bright. The
 * slider is the bolt's full throw.
 *
 * The pattern: a continuous slide on the ground plane (spotlights, on a line).
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 11, RB = 8, RR = 5, REST = 6;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, -16, 0], [72, 16, 0], [76, -15, 0], [104, 15, 0], [40, 0, ZC + 22], [98, 0, ZC + RB]], 200, 170);
  const P = proj(C), front = facing(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  const cyl = (u, v, w) => [w, u, v + ZC];
  function slab(s, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...cyl(q.u, q.v, w0))), B = ring.map((q) => P(...cyl(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: poly(inner.map((q) => P(...cyl(q.u, q.v, wf)))) });
  }
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(0, -16, 72, 16, 5, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 2.5));
  const [kr, ki] = rings(76, -15, 104, 15, 5, 1.6);
  put(solid(g), prism(P, front, kr, ki, 0, 2.5));
  // the barrel, its two feet and the slot the knob rides in
  for (const x of [10, 54]) { const [fr, fi] = rings(x, -11, x + 8, 11, 2, 1); put(solid(g), prism(P, front, fr, fi, 2.5, 5)); }
  slab(solid(g), circ(RB, 32), circ(RR + 0.6, 32), 6, 66);
  mk("path", { d: open([P(20, 0, ZC + RB), P(52, 0, ZC + RB)]), class: "nf lo" }, g);
  const rod = solid(g), knob = solid(g);
  const [hr, hi] = rings(82, -9, 94, 9, 3, 1.4);
  put(solid(g), prism(P, front, hr, hi, 2.5, 4));
  slab(solid(g), circ(RB, 32), circ(RR + 0.6, 32), 82, 94);
  const b = spring(REST);
  let last = NaN, tgt = null;

  function draw() {
    const x = Math.round(b.x * 20) / 20;
    if (x === last) return;
    last = x;
    slab(rod, circ(RR, 28), circ(RR - 1.4, 28), 66, 72 + x);
    const kx = 22 + x * 1.3;
    put(knob, prism(P, front, disc(kx, 0, 2.6), disc(kx, 0, 1.4), ZC + RR - 1, ZC + RB + 12));
  }

  const B = register(stage, (dt) => { const m = stepS(b, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    b.t = tgt ?? REST;
    knob.sil.classList.toggle("hi", tgt === null);
    rod.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : Math.round(tgt) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      tgt = Math.abs(y) > 50 || x < -20 || x > 130 ? null : clamp((x - 40) / 50, 0, 1) * max;
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (tgt !== null) { tgt = clamp(tgt, 0, max); retarget(); } }, destroy: bag.dispose };
}

hairline({
  name: "barrelbolt",
  means: "A barrel bolt and its keep: the bolt slides along the barrel to where the pointer is and runs into the keep, in millimetres.",
  rules: [1, 3, 5, 8],
  range: [10, 16, 20],
  tour: [[168, 171], [232, 166], [282, 228], null],
  mount,
});
