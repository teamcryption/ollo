/**
 * Spreader box: a long tapered hopper of chippings on two end skids, with a
 * strike-off gate in six leaves along its foot. The pointer picks a place
 * along the box: the leaf there lifts highest and its neighbours less,
 * staggered out from it, and chippings spill onto the road under every open
 * leaf. At rest one leaf is cracked open, bright, with a few chips below.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the
 * ground plane, nearest leaf along x.
 */
const {
  Cam, clamp, fit, facing, flatDot, hull, open, place, poly, prism, proj, rings, ringAt, rrect, run, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, X0 = -45, LW = 15, ZF = 12, ZT = 36, LIFT = 9, REST = [0, 0, 3, 0, 0, 0], FAV = 2;
const lx = (k) => X0 + k * LW;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-50, -20, 0], [50, 28, 0], [50, -20, 0], [-50, 28, 0], [-48, -16, ZT], [48, 16, ZT]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-50, -12, -46, 12, 1.6, 0.6, 0, ZF + 6);
  // the hopper: a narrow foot, a wide top
  const foot = rrect(X0 - 1, -5, X0 + N * LW + 1, 5, 3, 8), top = rrect(X0 - 1, -17, X0 + N * LW + 1, 17, 4, 8), inner = rrect(X0, -16, X0 + N * LW, 16, 3, 8);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, ZF).concat(ringAt(P, top, ZT)))), crease: open(ringAt(P, run(inner, front), ZT)) });
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(X0 + 3, -12, X0 + N * LW - 3, 12, 3, 6), ZT - 3)) }, g);
  const leaves = [];
  for (let k = 0; k < N; k++) leaves.push({ k, s: solid(g), z: tween(REST[k]), last: NaN });
  box(46, -12, 50, 12, 1.6, 0.6, 0, ZF + 6);
  // chippings on the road in front of each leaf
  const chips = [];
  for (let k = 0; k < N; k++) for (let j = 0; j < 4; j++) {
    const d = flatDot(g, C, 1.3, "dot off");
    place(d, P(lx(k) + 3 + ((j * 5 + k * 3) % 10), 9 + j * 4.5, 0));
    chips.push({ k, j, d, on: null });
  }

  function draw(l, z) {
    if (z === l.last) return;
    l.last = z;
    const [o, i] = rings(lx(l.k) + 0.6, 5.5, lx(l.k + 1) - 0.6, 7.3, 0.8, 0.4);
    put(l.s, prism(P, front, o, i, z, z + ZF + 2));
    chips.filter((c) => c.k === l.k).forEach((c) => {
      const on = z > 0.8 + c.j * 1.6;
      if (on !== c.on) { c.on = on; c.d.setAttribute("class", on ? "dot m" : "dot off"); }
    });
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    leaves.forEach((l) => { draw(l, tval(l.z, now)); if (!tdone(l.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < X0 - 6 || x > X0 + N * LW + 6 || y < -24 || y > 32) return -1;
    return clamp(Math.floor((x - X0) / LW), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    leaves.forEach((l, k) => {
      const z = a < 0 ? REST[k] : Math.max(0, LIFT - Math.abs(k - a) * 3.2);
      tset(l.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      l.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${a + 1} · ${Math.round(LIFT * 0.45)} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "spreaderbox",
  means: "A chip spreader box: the strike-off gate leaf under the pointer lifts highest, its neighbours less, and chippings spill out.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[143, 162], [222, 201], [270, 225], null],
  mount,
});
