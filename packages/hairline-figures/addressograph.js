/**
 * Addressing machine: a desktop addressograph, a low rounded bed with a tall
 * hopper of metal address plates at its back end, a low stop where printed
 * plates stack out at its front end, and a crank wheel on its side. The
 * pointer along the bed is how many plates have run: each plate lifts off
 * the top of the hopper and arcs over to the out stack, staggered from the
 * pointer. At rest three plates have run and the last one out is bright.
 * The slider is the stagger.
 *
 * The pattern: a count along a single row (riffle); the hit is on a fixed
 * plane above the bed, picked by world x.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, poly, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, H = 2.4, T = 1.6, Z0 = 10, HX = -17, OX = 17, ARC = 12, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-31, -16, 0], [31, 15, 0], [31, -16, 0], [-31, 15, 0], [-27, -15, 40], [0, -9, Z0 + N * H + ARC]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bed, its crank wheel on the near side, the hopper's back wall and the out stop
  const [br, bi] = rings(-30, -14, 30, 14, 5, 1.4);
  const bed = solid(g);
  put(bed, prism(P, front, br, bi, 0, Z0));
  const wheel = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; wheel.push(P(4 * Math.cos(a), 14, 5 + 3.6 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(wheel) + seg(P(0, 14, 5), P(2.6, 14, 7.5)) }, bed.g);
  const [hr, hi] = rings(HX - 10, -15.5, HX + 10, -12, 1.4, 0.6);
  put(solid(g), prism(P, front, hr, hi, Z0, Z0 + N * H + 8));
  const [or, oi] = rings(OX - 10, -15.5, OX + 10, -12, 1.4, 0.6);
  put(solid(g), prism(P, front, or, oi, Z0, Z0 + 5));
  mk("path", { class: "nf lo", d: seg(P(-6, -9, Z0), P(6, -9, Z0)) + seg(P(-6, 9, Z0), P(6, 9, Z0)) }, g);

  // the plates: i counts up the hopper; the top one runs first and lands at the bottom of the out stack
  const plates = [];
  for (let i = 0; i < N; i++) {
    const j = N - 1 - i;
    plates.push({ i, j, s: solid(g), t: tween(j < REST ? 1 : 0), last: NaN, key: 0 });
  }
  function pose(p, t) {
    const x = HX + (OX - HX) * t, z = Z0 + p.i * H + (p.j - p.i) * H * t + Math.sin(Math.PI * t) * ARC;
    return [x, z];
  }
  function draw(p, t) {
    if (t === p.last) return false;
    p.last = t;
    const [x, z] = pose(p, t), [r, ri] = rings(x - 8, -9, x + 8, 9, 2, 0.7);
    put(p.s, prism(P, front, r, ri, z, z + T));
    p.key = x + z;
    return true;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false, moved = false;
    plates.forEach((p) => { if (draw(p, tval(p.t, now))) moved = true; if (!tdone(p.t, now)) moving = true; });
    if (moved) [...plates].sort((a, b) => a.key - b.key).forEach((p) => g.appendChild(p.s.g));
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed plane through the plates, read along the bed's x
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z0 + 8);
    if (x < -36 || x > 36 || y < -22 || y > 20) return -1;
    return Math.round(clamp((x - HX) / (OX - HX), 0, 1) * N);
  }

  let cur = -2;
  function setCount(n) {
    if (n === cur) return;
    const now = performance.now(), c = n < 0 ? REST : n;
    cur = n;
    plates.forEach((p) => {
      tset(p.t, p.j < c ? 1 : 0, now, Math.abs(p.j - c) * stag);
      p.s.sil.classList.toggle("hi", p.i === (c === 0 ? N - 1 : N - c));
    });
    read.textContent = n < 0 ? "rest" : n + (n === 1 ? " plate" : " plates");
    B.wake();
  }
  setCount(-1);
  bag.add(pointer(stage, { move: (p) => setCount(hit(p)), leave: () => setCount(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "addressograph",
  means: "An addressing machine: plates lift off the hopper and stack out the other side, as many as the pointer reaches along the bed.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[166, 155], [231, 188], [203, 174], null],
  mount,
});
