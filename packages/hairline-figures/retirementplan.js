/**
 * Retirement savings: a tree on a round of turf with a wide nest in its fork,
 * and coins sitting in the nest like eggs. The pointer's place across the
 * drawing is the years put by: the trunk grows, the leaves fill out, most on
 * the pointer's side, and more coins come up in the nest. At rest the tree is
 * half grown, its newest coin bright. The slider is how tall it can grow.
 *
 * The pattern: a continuous aim on springs; the hit is the pointer's screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

// screen-flat places: s runs across the picture, d toward the viewer
const EGGS = [[0, 5, 0], [-11, 3, 0], [11, 3, 0], [-5.5, -5, 6], [6, -5, 6], [-16, -6, 4], [17, -6, 4], [0.5, -11, 12]];
// each leaf clump: which limb, then its offset from that limb's end and its size
const LEAF = [[-1, -1, -6, 11, 16], [-1, -13, 0, -2, 13], [-1, 5, 4, -6, 12], [1, 1, -6, 9, 16], [1, 14, 0, -3, 13], [1, -5, 4, -8, 12]];
const YEARS = 40, HALF = 0.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tall = value, over = null;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-30, 30, 0], [30, -30, 0], [32, 32, 0], [0, 0, 106]], 200, 166);
  const Q = proj(C), front = facing(C), g = mk("g", {}, svg), q2 = Math.SQRT1_2;
  const P = Q, S = (s, d, z) => Q((s + d) * q2, (d - s) * q2, z);
  const ball = (c, r) => circ(r * C.S, 36).map((q) => [c[0] + q.u, c[1] + q.v]);
  // a clump of leaves: a round with a scalloped edge
  const clump = (c, r, turn) => Array.from({ length: 91 }, (_, i) => { const a = (i / 91) * Math.PI * 2, k = r * C.S * (0.84 + 0.2 * Math.abs(Math.sin(a * 3.5 + turn))); return [c[0] + k * Math.cos(a), c[1] + k * Math.sin(a)]; });
  const path = (cls, p = g) => mk("path", { class: cls }, p);

  put(solid(g), prism(P, front, circ(44), circ(42.4), 0, 6));
  const tufts = [[-30, 8], [-20, 22], [24, 18], [33, -2]].map(([s, d]) => seg(S(s, d, 6), S(s - 2, d, 11)) + seg(S(s, d, 6), S(s + 2.5, d, 10))).join("");
  mk("path", { class: "nf lo", d: tufts }, g);
  const limbs = path("sil"), trunk = path("sil"), bark = path("nf lo");
  const leaves = [], veins = [];
  LEAF.forEach(() => { leaves.push(path("sil")); veins.push(path("nf lo")); });
  const inside = path("sil"), eggs = EGGS.map(() => { const e = mk("g", {}, g); return { sil: path("sil", e), cr: path("nf lo", e), up: spring(0, { eps: 0.005 }) }; });
  [7, 5, 6, 3, 4, 1, 2, 0].forEach((k) => g.append(eggs[k].sil.parentNode));
  const bowl = path("sil"), weave = path("nf lo");
  const grow = spring(HALF, { eps: 0.002 }), side = spring(0, { eps: 0.005 });
  const limb = (a, ra, b, rb) => poly(hull([...ball(a, ra), ...ball(b, rb)]));

  function draw() {
    const v = clamp(grow.x, 0, 1), z = lerp(26, 26 + tall, v), w = lerp(0.82, 1.05, v), th = lerp(4.2, 7.5, v);
    trunk.setAttribute("d", poly(hull([...ringAt(P, circ(th + 4, 32), 6), ...ringAt(P, circ(th, 32), 16), ...ringAt(P, circ(th * 0.9, 32), z + 2)])));
    bark.setAttribute("d", seg(S(-2, th, 14), S(-2, th, z * 0.6)) + seg(S(2.5, th, 18), S(2.5, th, z * 0.78)));
    limbs.setAttribute("d", [-1, 1].map((m) => limb(S(0, -2, z - 9), 3.4, S(m * 40 * w, -4, z + 3), 1.8)).join(""));
    let vn = "";
    LEAF.forEach(([m, s, d, dz, r], k) => {
      const f = lerp(0.72, 1.02, v) + 0.1 * clamp(side.x * m, -1, 1), rr = r * f, c = S(m * 40 * w + s * f, d, z + 3 + dz * f);
      leaves[k].setAttribute("d", poly(clump(c, rr, k * 0.7)));
      for (const [u, t] of [[-0.35, -0.3], [0.3, -0.1], [-0.1, 0.35]]) { const x = c[0] + u * rr * C.S, y = c[1] + t * rr * C.S; vn += open([[x - 5, y + 2], [x - 2, y - 2], [x + 2, y - 2], [x + 5, y + 2]]); }
      veins[k].setAttribute("d", vn);
      vn = "";
    });
    // the nest: a shallow bowl, its inside, the coins, then its near wall over them
    const R0 = 19 * w, R1 = 28 * w, rim = circ(R1, 60), zr = z + 18 * w;
    inside.setAttribute("d", poly(ringAt(P, rim, zr)));
    eggs.forEach((e, k) => {
      const [s, d, dz] = EGGS[k], r = 8.2 * w, zc = lerp(z - 1, zr + 2 + dz * w, e.up.x);
      const disc = (R, o) => circ(R, 32).map((q) => S(s * w + q.u, d * w + o, zc + q.v * 1.12));
      const on = e.up.x > 0.08;
      e.sil.setAttribute("d", on ? poly(hull([...disc(r, 1.3), ...disc(r, -1.3)])) : "");
      e.cr.setAttribute("d", on ? poly(disc(r - 1.8, 1.3)) : "");
    });
    const near = run(rim, front), lip = ringAt(P, near, zr), foot = ringAt(P, run(circ(R0, 60), front), z - 1).reverse();
    bowl.setAttribute("d", poly([...lip, ...foot]));
    let d = "";
    const tw = (t, u) => { const R = lerp(R0, R1, u), a = Math.PI * (-0.25 + t); return P(R * Math.cos(a), R * Math.sin(a), lerp(z - 1, zr, u)); };
    for (let i = 0; i < 12; i++) d += seg(tw(i / 13, 0.1), tw((i + 1.6) / 13.6, 0.92)) + seg(tw((i + 1.2) / 13.2, 0.15), tw(i / 13, 0.6 + (i % 3) * 0.12));
    for (const t of [0.06, 0.2, 0.37, 0.61, 0.8, 0.93]) d += seg(tw(t, 0.75), tw(t + (t < 0.5 ? -0.03 : 0.03), 1.22));
    weave.setAttribute("d", d);
  }

  const B = register(stage, (dt) => {
    let m = stepS(grow, dt);
    if (stepS(side, dt)) m = true;
    for (const e of eggs) if (stepS(e.up, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const v = over === null ? HALF : over, n = Math.round(lerp(1, EGGS.length, v));
    grow.t = v;
    side.t = over === null ? 0 : over * 2 - 1;
    eggs.forEach((e, k) => { e.up.t = k < n ? 1 : 0; e.sil.classList.toggle("hi", k === n - 1); });
    read.textContent = over === null ? "rest" : Math.round(v * YEARS) + " years";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => { over = x > 50 && x < 350 && y > 10 && y < 310 ? clamp((x - 80) / 240, 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  eggs.forEach((e, k) => { if (k < 5) e.up.x = 1; });
  retarget();
  return { set: (v) => { tall = v; B.wake(); draw(); }, destroy: bag.dispose };
}

hairline({
  name: "retirementplan",
  means: "A nest of coins in a tree: moving the pointer to the right adds years, so the tree grows and more coins fill the nest.",
  rules: [1, 3, 5, 8],
  range: [16, 28, 36],
  tour: [[110, 170], [200, 150], [310, 170], null],
  mount,
});
