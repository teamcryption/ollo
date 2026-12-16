/**
 * Cachet machine: a block with six round wells, a wafer in each, and a top
 * plate hinged along the back edge on two knuckles, with a knob near its
 * front. The pointer, over the block, swings the plate down toward it: the
 * nearer the front, the lower it swings, and the rows it reaches count as
 * sealed. At rest the plate stands part open, bright. The slider is how
 * quickly the plate follows.
 *
 * The pattern: a continuous swing (a spring on one angle); the hit is on the
 * block's top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, rrect, circ, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, D = 52, H = 14, HY = -1, HZ = 15, PL = 54, OPEN = 58, REST = 0.25;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const WELLS = [];
for (const y of [12, 26, 40]) for (const x of [18, 42]) WELLS.push([x, y]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const s0 = Math.sin((OPEN * Math.PI) / 180), c0 = Math.cos((OPEN * Math.PI) / 180);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, HY + PL * c0, HZ + PL * s0 + 3], [W, HY + PL * c0, HZ + PL * s0 + 3], [W, HY, HZ + 4]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, D, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, H));
  const wafers = WELLS.map(([x, y]) => {
    mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, y, 7.5), H)) }, g);
    return mk("path", { class: "dot off", d: poly(ringAt(P, disc(x, y, 5), H + 0.2)) }, g);
  });
  for (const x of [6, 46]) { const [r, i] = rings(x, HY - 3, x + 8, HY + 3, 2.5, 0.8); put(solid(g), prism(P, front, r, i, H, HZ + 3)); }
  const plate = mk("path", { class: "sil hi" }, g), crease = mk("path", { class: "lo nf" }, g), knob = mk("path", { class: "sil" }, g);
  const outer = rrect(2, 2, W - 2, PL, 6, 6), inner = rrect(4, 4, W - 4, PL - 2, 4.5, 6);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (Math.abs(sp.x - last) < 1e-4) return;
    last = sp.x;
    const th = (lerp(OPEN, 0, clamp(sp.x, 0, 1)) * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
    const X = (u, v, z) => P(u, HY + v * c - z * s, HZ + v * s + z * c);
    const ring = (rg, z) => rg.map((q) => X(q.u, q.v, z));
    plate.setAttribute("d", poly(hull(ring(outer, 0).concat(ring(outer, 3)))));
    crease.setAttribute("d", poly(ring(inner, 3)));
    knob.setAttribute("d", poly(hull(ring(disc(W / 2, PL - 9, 3, 16), 3).concat(ring(disc(W / 2, PL - 9, 3, 16), 7)))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let cur = -1;
  function retarget() {
    const t = cur < 0 ? REST : cur, n = Math.floor(t * 3 + 0.01) * 2;
    sp.t = t;
    wafers.forEach((w, k) => w.setAttribute("class", cur >= 0 && k < n ? "dot m" : "dot off"));
    read.textContent = cur < 0 ? "rest" : n + "/6";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H);
      cur = x < -20 || x > W + 20 || y < -20 || y > D + 24 ? -1 : clamp((y - 4) / 44, 0, 1);
      retarget();
    },
    leave: () => { cur = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cachetmachine",
  means: "A cachet machine: its hinged top plate swings down toward the pointer over six wafers, sealing the rows it reaches.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[230, 184], [172, 213], [152, 223], null],
  mount,
});
