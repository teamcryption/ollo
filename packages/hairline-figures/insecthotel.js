/**
 * Insect hotel: a timber box under an overhanging roof, its front packed
 * with nesting tubes, and a small cloud of bees hovering off to the side.
 * The pointer picks the nearest tube: bees fly into it and the tubes round
 * it, staggered by distance. At rest one tube is bright. The slider is the
 * reach, in tubes.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 0, X1 = 50, Y0 = 0, Y1 = 22, H = 40, COLS = 4, ROWS = 3, FAV = 6, SWARM = [-14, 52, 40];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[X0 - 4, Y0 - 4, 0], [X1 + 4, Y1 + 4, 0], [X1 + 4, Y0 - 4, H + 6], [X0 - 4, Y1 + 4, H + 6], [SWARM[0] - 12, SWARM[1] + 10, SWARM[2] + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [r, i] = rings(X0, Y0, X1, Y1, 3, 1);
  put(solid(g), prism(P, front, r, i, 0, H));
  const [rr, ri] = rings(X0 - 4, Y0 - 4, X1 + 4, Y1 + 4, 2, 1);
  put(solid(g), prism(P, front, rr, ri, H, H + 4));
  const tubes = [], bees = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const cx = X0 + 8 + col * 11.3, cz = 8 + row * 11.5, k = tubes.length;
    const ring = (R) => poly(circ(R, 20).map((q) => P(cx + q.u, Y1, cz + q.v)));
    const el = mk("path", { class: "sil", d: ring(4.4) }, g);
    mk("path", { class: "nf lo", d: ring(2.6) }, g);
    tubes.push({ k, col, row, el, mouth: [cx, Y1 + 0.5, cz], c: P(cx, Y1, cz) });
  }
  tubes.forEach((t, k) => {
    const home = [SWARM[0] + Math.cos(k * 2.1) * 11, SWARM[1] + Math.sin(k * 2.1) * 9, SWARM[2] + ((k * 5) % 11) - 5];
    bees.push({ t, home, w: tween(0), last: NaN, el: mk("ellipse", { class: "dot m", rx: 3, ry: 2 }, g) });
  });

  function draw(b, s) {
    if (s === b.last) return;
    b.last = s;
    const lift = Math.sin(s * Math.PI) * 10;
    const [sx, sy] = P(...b.home.map((c, j) => c + (b.t.mouth[j] - c) * s + (j === 2 ? lift : 0)));
    b.el.setAttribute("cx", sx.toFixed(2)); b.el.setAttribute("cy", sy.toFixed(2));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    bees.forEach((b) => { draw(b, tval(b.w, now)); if (!tdone(b.w, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 16;
    tubes.forEach((t, k) => { const d = Math.hypot(t.c[0] - sx, t.c[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), A = tubes[a];
    let n = 0;
    bees.forEach((b) => {
      const d = A ? Math.max(Math.abs(b.t.col - A.col), Math.abs(b.t.row - A.row)) : 99, on = d <= reach;
      if (on) n++;
      tset(b.w, on ? 1 : 0, now, A ? d * 50 : 0);
    });
    tubes.forEach((t, k) => t.el.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    read.textContent = a < 0 ? "rest" : "bees " + n;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = Math.round(v); const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "insecthotel",
  means: "An insect hotel: bees fly into the nesting tube under the pointer and the tubes round it, nearest first.",
  rules: [1, 2, 3, 5],
  range: [0, 1, 2],
  tour: [[249, 146], [202, 183], [274, 159], null],
  mount,
});
