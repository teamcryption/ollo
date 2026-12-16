/**
 * Dreidel: a four-sided top, a square body with rounded corners tapering to
 * a point below and a short stem above, spinning on its tip inside a dashed
 * ring on the floor. The pointer is where it falls: near the middle it spins
 * upright and fast, farther out it leans over toward the pointer and slows.
 * At rest it leans a little to one side and its stem is bright. The slider is
 * how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous lean (a spring per tilt axis, one for the spin);
 * the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, lerp, poly, proj, rrect, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const AMAX = 0.62, REACH = 62, REST = [-0.2, 0.12, 0.35];
const BODY = rrect(-8, -8, 8, 8, 2.6, 4), TOPI = rrect(-6.6, -6.6, 6.6, 6.6, 1.6, 4);
const TIP = rrect(-1, -1, 1, 1, 1, 2), STEM = circ(1.9, 14), KNOB = circ(2.6, 14);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.9);
  const xf = (tx, ty, psi) => {
    const a = Math.hypot(tx, ty), ph = Math.atan2(ty, tx), ca = Math.cos(a), sa = Math.sin(a);
    const k = [-Math.sin(ph), Math.cos(ph), 0], cs = Math.cos(psi), sn = Math.sin(psi);
    return (u, v, w) => {
      const p = [u * cs - v * sn, u * sn + v * cs, w];
      const kp = [k[1] * p[2] - k[2] * p[1], k[2] * p[0] - k[0] * p[2], k[0] * p[1] - k[1] * p[0]];
      const kd = k[0] * p[0] + k[1] * p[1];
      return [0, 1, 2].map((j) => p[j] * ca + kp[j] * sa + k[j] * kd * (1 - ca));
    };
  };
  const ext = [[-REACH * 0.5, -REACH * 0.5, 0], [REACH * 0.5, REACH * 0.5, 0]];
  for (let i = 0; i < 8; i++) {
    const f = xf(AMAX * Math.cos(i * Math.PI / 4), AMAX * Math.sin(i * Math.PI / 4), 0);
    for (const [u, v] of [[-8, -8], [8, 8], [8, -8], [-8, 8], [0, 0]]) ext.push(f(u, v, 25), f(u, v, 9), f(0, 0, 37));
  }
  ext.push([0, 0, 37]);
  fit(C, ext, 200, 160);
  const P = proj(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf dash", d: poly(circ(26, 48).map((q) => P(q.u, q.v, 0))) }, g);
  const body = mk("path", { class: "sil" }, g), crease = mk("path", { class: "nf lo" }, g);
  const stem = mk("path", { class: "sil" }, g);
  const tx = spring(REST[0]), ty = spring(REST[1]), ps = spring(REST[2]);
  let lastKey = "";

  function draw() {
    const key = [tx.x, ty.x, ps.x].map((n) => n.toFixed(4)).join(",");
    if (key === lastKey) return;
    lastKey = key;
    const f = xf(tx.x, ty.x, ps.x), at = (ring, w) => ring.map((q) => P(...f(q.u, q.v, w)));
    body.setAttribute("d", poly(hull(at(BODY, 25).concat(at(BODY, 9), at(TIP, 1), [P(...f(0, 0, 0))]))));
    crease.setAttribute("d", poly(at(TOPI, 25)));
    stem.setAttribute("d", poly(hull(at(STEM, 25).concat(at(STEM, 33), at(KNOB, 34), at(KNOB, 37)))));
  }

  const B = register(stage, (dt) => {
    const a = stepS(tx, dt), b = stepS(ty, dt), c = stepS(ps, dt);
    draw();
    return a || b || c;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let rpm = 0;
    if (over) {
      const [x, y] = over, d = Math.hypot(x, y), a = clamp(d / 50, 0, 1) * AMAX, ph = Math.atan2(y, x);
      tx.t = a * Math.cos(ph); ty.t = a * Math.sin(ph);
      ps.t = REST[2] + (1 - a / AMAX) * Math.PI * 1.5;
      rpm = Math.round(lerp(900, 120, a / AMAX) / 10) * 10;
    } else { tx.t = REST[0]; ty.t = REST[1]; ps.t = REST[2]; }
    stem.classList.toggle("hi", !over);
    body.classList.toggle("hi", !!over);
    read.textContent = over ? `${rpm} rpm` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > REACH + 20 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const s of [tx, ty, ps]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "dreidel",
  means: "A dreidel spinning on its tip: near the middle it spins upright, farther out it leans toward the pointer and slows.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 115], [120, 200], [280, 230], null],
  mount,
});
