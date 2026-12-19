/**
 * Footlights: the row of lamps along the front edge of a stage, a long trough
 * and six hooded lamps on it, each hood hinged at its back with its opening
 * and lens toward us. The pointer runs along the row: the hoods near it tilt
 * up on their springs, falling off with distance, and the nearest is bright.
 * At rest the hoods stand at uneven tilts, the fourth highest and bright.
 * The slider is how far along the row the tilt reaches.
 *
 * The pattern: a falloff along a single row (terrain's springs); the hit is
 * on a fixed plane through the hoods at rest.
 */
const {
  Cam, clamp, fit, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 21, T = 6, HW = 8, HD = 16, HH = 11, MAX = 58, FAV = 3;
const REST = [8, 15, 22, 34, 19, 10].map((d) => (d * Math.PI) / 180);
const X1 = (N - 1) * STEP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  const R = (MAX * Math.PI) / 180;
  const lift = [-HD / 2 + HD * Math.cos(R), T + HD * Math.sin(R) + HH * Math.cos(R)];
  fit(C, [[-14, -14, 0], [X1 + 14, 14, 0], [X1 + 14, -14, 0], [-14, 14, 0], [0, lift[0], lift[1]], [X1, lift[0], lift[1]]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(-14, -14, X1 + 14, 14, 4, 1.2);
  put(solid(g), prism(P, front, tr, ti, 0, T));

  const box = rrect(-HW, 0, HW, HD, 3.5, 6), mouth = rrect(-HW + 1.6, 1.4, HW - 1.6, HH - 1.6, 2.6, 4);
  const lamps = REST.map((r, k) => {
    const grp = mk("g", {}, g);
    return { k, x: k * STEP, sp: spring(r), sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), last: NaN };
  });

  // a point of a hood: local x, depth from the hinge, height above the trough, tilted by a about the hinge
  const H = (l, a, x, d, h) => P(l.x + x, -HD / 2 + d * Math.cos(a) - h * Math.sin(a), T + d * Math.sin(a) + h * Math.cos(a));
  function draw(l) {
    const a = Math.round(l.sp.x * 1000) / 1000;
    if (a === l.last) return;
    l.last = a;
    const pts = [];
    for (const q of box) pts.push(H(l, a, q.u, q.v, 0), H(l, a, q.u, q.v, HH));
    l.sil.setAttribute("d", poly(hull(pts)));
    const lens = Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return H(l, a, 2.6 * Math.cos(t), HD - 0.6, HH / 2 + 2.6 * Math.sin(t)); });
    l.cr.setAttribute("d", poly(mouth.map((q) => H(l, a, q.u, HD, q.v))) + poly(lens));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const l of lamps) { if (stepS(l.sp, dt)) m = true; draw(l); }
    return m;
  });
  bag.add(B.unregister);

  let px = null;
  function retarget() {
    let near = FAV;
    if (px !== null) near = clamp(Math.round(px / STEP), 0, N - 1);
    for (const l of lamps) {
      if (px === null) l.sp.t = REST[l.k];
      else { const f = Math.max(0.1, Math.exp(-(((l.x - px) / (STEP * reach)) ** 2))); l.sp.t = R * f; }
      l.sil.classList.toggle("hi", l.k === near);
    }
    read.textContent = px === null ? "rest" : Math.round((100 * lamps[near].sp.t) / (Math.PI / 2)) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], T + HH / 2);
      px = x < -24 || x > X1 + 24 || y < -40 || y > 40 ? null : clamp(x, 0, X1);
      retarget();
    },
    leave: () => { px = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (px !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "footlights",
  means: "A row of hooded footlights on their trough: the hoods near the pointer tilt up, falling off along the row.",
  rules: [1, 2, 3, 5],
  range: [0.6, 1, 1.6],
  tour: [[152, 138], [216, 170], [280, 202], null],
  mount,
});
