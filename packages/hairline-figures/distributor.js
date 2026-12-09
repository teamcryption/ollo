/**
 * Distributor: an ignition distributor, a drum on a narrow stem over its
 * drive gear, six lead towers round the rim of the cap. The rotor arm under
 * the cap sweeps round on a spring to point at the pointer; the farther out
 * the pointer, the higher the engine speed it reads. At rest the rotor points
 * between two towers. The slider is how quickly the rotor follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the rotor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rrect, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], RB = 24, ZB = 20, RT = 18.5, REST = -0.55;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** A rounded box: centre c, axes E (three unit vectors), half sizes hs, corner r, crease inset b. */
function obox(P, s, c, E, hs, r, b) {
  const pt = (u, v, w) => P(...[0, 1, 2].map((j) => c[j] + E[0][j] * u + E[1][j] * v + E[2][j] * w));
  const ring = rrect(-hs[0], -hs[1], hs[0], hs[1], r, 4);
  s.sil.setAttribute("d", poly(hull(ring.map((q) => pt(q.u, q.v, hs[2])).concat(ring.map((q) => pt(q.u, q.v, -hs[2]))))));
  const w = E[2][0] * V[0] + E[2][1] * V[1] + E[2][2] * V[2] >= 0 ? hs[2] : -hs[2];
  const inner = rrect(-hs[0] + b, -hs[1] + b, hs[0] - b, hs[1] - b, Math.max(r - b, 0.5), 4);
  const faces = (q) => [0, 1, 2].reduce((a, j) => a + (E[0][j] * q.nu + E[1][j] * q.nv) * V[j], 0) > 0;
  s.cr.setAttribute("d", open(run(inner, faces).map((q) => pt(q.u, q.v, w))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const box = [];
  for (const z of [-30, ZB + 12]) for (const [x, y] of [[-RB, -RB], [RB, RB], [RB, -RB], [-RB, RB]]) box.push([x * 0.8, y * 0.8, z]);
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const cyl = (x, y, r, z0, z1, b) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  cyl(0, 0, 10, -30, -25, 1.4);
  cyl(0, 0, 7, -25, 0, 1.2);
  cyl(0, 0, RB, 0, ZB, 2);
  cyl(0, 0, 3, ZB, ZB + 2, 0.8);
  const towers = [30, 90, 150, 210, 270, 330].map((a) => [RT * Math.cos(a * Math.PI / 180), RT * Math.sin(a * Math.PI / 180)]);
  for (const [x, y] of towers.filter(([x, y]) => x + y < 0)) cyl(x, y, 3.4, ZB, ZB + 11, 1);
  const rotor = solid(g);
  rotor.sil.classList.add("hi");
  for (const [x, y] of towers.filter(([x, y]) => x + y >= 0)) cyl(x, y, 3.4, ZB, ZB + 11, 1);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const c = Math.cos(sp.x), s = Math.sin(sp.x);
    obox(P, rotor, [c * 6, s * 6, ZB + 3.8], [[c, s, 0], [-s, c, 0], [0, 0, 1]], [10.5, 3.2, 1.8], 2.2, 0.8);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(a) {
    let d = a - sp.t;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    sp.t += d;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZB + 4), r = Math.hypot(x, y);
      if (r > RB + 34 || r < 2) { aim(REST); read.textContent = "rest"; return; }
      aim(Math.atan2(y, x));
      read.textContent = Math.round((800 + 3200 * clamp(r / (RB + 20), 0, 1)) / 50) * 50 + " rpm";
    },
    leave: () => { aim(REST); read.textContent = "rest"; },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "distributor",
  means: "An ignition distributor: the rotor arm under the cap sweeps round to point at the pointer, past the six lead towers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 135], [262, 150], [140, 160], null],
  mount,
});
