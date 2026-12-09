/**
 * Enrober: a chocolate enrobing line, a long mesh conveyor on four short legs
 * running under a hood whose curtain of chocolate falls across the belt. Five
 * bars ride on the mesh. The pointer says where the leading bar should be: the
 * belt carries the bars to it on a spring, and each bar that passes the
 * curtain comes out coated, the newest coated bar bright. At rest one bar has
 * just come through. The slider is how quickly the belt follows.
 *
 * The pattern: a continuous aim (terrain's spring, along a line); the hit is
 * on the belt's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 70, W = 12, BT = 10, N = 5, GAP = 13, BX = 4.5, BY = 8, BZ = 4.5, OFF0 = 14, OFF1 = 64, HX = 13, HY = 19, HZ = 26;
const BASE = Array.from({ length: N }, (_, i) => -64 + GAP * i);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-L, -HY, 0], [L, HY, 0], [L, -HY, 0], [-L, HY, 0], [0, 0, HZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // legs, then the belt with its mesh, then the hood's far wall
  for (const [x, y] of [[-60, -8], [60, -8], [-60, 8], [60, 8]]) box(g, x - 2, y - 2, x + 2, y + 2, 1, 0.5, 0, 5);
  const belt = box(g, -L, -W, L, W, 6, 1.2, 4, BT);
  let mesh = "";
  for (let x = -60; x <= 60; x += 8) mesh += seg(P(x, -W + 1.5, BT), P(x, W - 1.5, BT));
  mk("path", { class: "nf lo", d: mesh }, belt.g);
  box(g, -HX, -HY, HX, -HY + 3, 1.5, 0.6, 4, HZ);

  // the bars, and the curtain that falls between those through and those not
  const bg = mk("g", {}, g);
  const curtain = mk("path", { class: "nf dash", d: [-8, -3, 3, 8].map((y) => seg(P(0, y, HZ), P(0, y, BT + BZ + 0.5))).join("") }, bg);
  const bars = BASE.map((x0) => {
    const s = solid(bg), dot = mk("circle", { class: "dot off", r: 1.4 }, s.g);
    return { x0, s, dot, last: NaN };
  });

  // the hood's near wall and its roof
  box(g, -HX, HY - 3, HX, HY, 1.5, 0.6, 4, HZ);
  const roof = box(g, -HX - 2, -HY - 1, HX + 2, HY + 1, 4, 1.4, HZ, HZ + 7);
  mk("path", { class: "nf lo", d: poly([[-6, -10], [6, -10], [6, 10], [-6, 10]].map(([x, y]) => P(x, y, HZ + 7))) }, roof.g);

  const off = spring(OFF0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let coatedLast = -1, over = false;
  function draw() {
    let first = null, coated = 0;
    for (const b of bars) {
      const x = b.x0 + off.x;
      if (x >= 0) { coated++; if (!first) first = b; }
      if (x === b.last) continue;
      b.last = x;
      const [o, i] = rings(x - BX, -BY, x + BX, BY, 1.6, 0.7);
      put(b.s, prism(P, front, o, i, BT, BT + BZ));
      const c = P(x, 0, BT + BZ);
      b.dot.setAttribute("cx", c[0]); b.dot.setAttribute("cy", c[1]);
    }
    if (coated !== coatedLast) {
      coatedLast = coated;
      if (first) bg.insertBefore(curtain, first.s.g); else bg.appendChild(curtain);
      bars.forEach((b) => {
        const on = b.x0 + off.x >= 0;
        b.s.sil.classList.toggle("hi", b === first);
        b.dot.setAttribute("class", on ? "dot m" : "dot off");
      });
      if (over) read.textContent = coated + " coated";
    }
  }
  const B = register(stage, (dt) => { const m = stepS(off, dt); draw(); return m; });
  bag.add(B.unregister);


  function aim(x) {
    over = x != null;
    off.t = over ? clamp(x - BASE[N - 1], 0, OFF1) : OFF0;
    coatedLast = -1;
    if (!over) read.textContent = "rest";
    B.wake();
  }
  // the hit: the pointer on the belt's plane; the leading bar is carried to it
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BT);
    return x < -L - 10 || x > L + 10 || Math.abs(y) > HY + 14 ? null : x;
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { off.k = 100 * v; off.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "enrober",
  means: "A chocolate enrober: the belt carries its bars to the pointer, and every bar that passes under the curtain comes out coated.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[79, 84], [252, 162], [321, 205], null],
  mount,
});
