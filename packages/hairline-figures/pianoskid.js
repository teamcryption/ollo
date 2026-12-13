/**
 * Piano skid: a movers' padded skid board, a long plank with a hand slot cut
 * at each end, carrying an upright piano strapped on it: the tall case, the
 * keyboard shelf with its keys, the panel above, two legs. The pointer says
 * which way to tip: the board rocks onto its near or far long edge, piano
 * and all, as far as the pointer is from the middle, on a spring. At rest it
 * leans back a little and the strap is bright. The slider is how far it may
 * tip.
 *
 * The pattern: a continuous lean (spotlights' spring, on one angle); the
 * pointer is read on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, proj, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const MAX = 14, REST = -4, HW = 15;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-62, -HW, 0], [62, HW, 0], [62, -HW, 0], [-62, HW, 0], [-46, -32, 74], [46, 32, 74], [-46, 32, 74], [46, -32, 74], [42, 40, 40]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const skid = solid(g), slots = mk("path", { class: "nf lo" }, g);
  const parts = [
    [-46, -12, 46, 10, 2.5, 1.2, 5, 72],
  ].map((d) => ({ d, el: solid(g) }));
  const panel = mk("path", { class: "nf lo" }, g), strapLo = mk("path", { class: "nf hi" }, g);
  const legs = [[-43, 12, -38, 17, 1.2, 0.5, 5, 36], [38, 12, 43, 17, 1.2, 0.5, 5, 36]].map((d) => ({ d, el: solid(g) }));
  const shelf = { d: [-43, 9, 43, 22, 1.5, 0.7, 36, 42], el: solid(g) };
  const keys = mk("path", { class: "nf lo" }, g), strap = mk("path", { class: "nf hi" }, g);
  const th = spring(REST);
  let last = "", over = null;

  function draw() {
    const key = th.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = (th.x * Math.PI) / 180, py = th.x >= 0 ? HW : -HW, c = Math.cos(a), s = Math.sin(a);
    const T = (x, y, z) => { const dy = y - py; return P(x, py + dy * c + z * s, -dy * s + z * c); };
    const box = ({ d: [x0, y0, x1, y1, r, b, z0, z1], el }) => {
      const [ring, inner] = rings(x0, y0, x1, y1, r, b);
      el.sil.setAttribute("d", poly(hull(ring.map((q) => T(q.u, q.v, z0)).concat(ring.map((q) => T(q.u, q.v, z1))))));
      el.cr.setAttribute("d", open(run(inner, front).map((q) => T(q.u, q.v, z1))));
    };
    box({ d: [-62, -HW, 62, HW, 3, 1.2, 0, 5], el: skid });
    slots.setAttribute("d", [-56, 50].map((x) => poly(rrect(x, -6, x + 6, 6, 3, 4).map((q) => T(q.u, q.v, 5)))).join(""));
    parts.forEach(box);
    panel.setAttribute("d", poly(rrect(-40, 46, 40, 68, 2.5, 4).map((q) => T(q.u, 10, q.v))) + poly(rrect(-40, 6, 40, 33, 2.5, 4).map((q) => T(q.u, 10, q.v))));
    legs.forEach(box);
    box(shelf);
    let k = "";
    for (let x = -40; x <= 40; x += 4) { const p = T(x, 12, 42), q = T(x, 21, 42); k += `M${p[0]},${p[1]}L${q[0]},${q[1]}`; }
    keys.setAttribute("d", k);
    strapLo.setAttribute("d", [-24, 24].map((x) => open([T(x, HW, 2.5), T(x, 10, 5), T(x, 10, 36)])).join(""));
    strap.setAttribute("d", [-24, 24].map((x) => open([T(x, 10, 42), T(x, 10, 72), T(x, -12, 72)])).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    th.t = over === null ? REST : clamp(over / 30, -1, 1) * MAX * reach;
    skid.sil.classList.toggle("hi", over !== null);
    for (const el of [strap, strapLo]) el.setAttribute("class", over === null ? "nf hi" : "nf lo");
    read.textContent = over === null ? "rest" : Math.round(th.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x) < 80 && Math.abs(y) < 60 ? y : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(); draw();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pianoskid",
  means: "A movers' skid board carrying an upright piano: it rocks onto its near or far edge, piano and all, toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[157, 256], [258, 205], [215, 236], null],
  mount,
});
