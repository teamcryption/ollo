/**
 * Upright vacuum cleaner: a floor head on two back wheels, and the upright
 * body on its pivot at the back of the head, a bag column, a slim pole and a
 * grip on top. The handle tilts back toward the pointer on a spring, further
 * the further away the pointer is, clamped. At rest it leans back a little,
 * its grip bright. The slider is how far it may tilt.
 *
 * The pattern: a continuous aim (terrain's spring, on a tilt vector); the hit
 * is on the floor's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = [-9, 0, 7], REST = [-0.16, 0.1];
const COL = rrect(-6, -8, 6, 8, 5, 8), COLI = rrect(-4.8, -6.8, 4.8, 6.8, 3.8, 8);
const POLE = rrect(-1.6, -1.6, 1.6, 1.6, 1.6, 6), GRIP = rrect(-2.2, -6, 2.2, 6, 2.2, 6), GRIPI = rrect(-1.4, -5.2, 1.4, 5.2, 1.4, 6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = 0.5 * value;
  const C = Cam(45, 0.5, 3.4);
  const far = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; far.push([PV[0] + 30 * Math.cos(a), PV[1] + 30 * Math.sin(a), 62]); }
  fit(C, far.concat([[-16, -16, 0], [16, 16, 0], [16, -16, 0], [-16, 16, 0]]), 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (y) => {
    const o = [];
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; o.push(P(-9 + 5 * Math.cos(a), y, 5 + 5 * Math.sin(a)), P(-9 + 5 * Math.cos(a), y + 2.6, 5 + 5 * Math.sin(a))); }
    return mk("path", { class: "sil", d: poly(hull(o)) }, g);
  };
  wheel(-17.6);
  const [hr, hi] = rings(-14, -15, 16, 15, 6, 1.6);
  const head = solid(g);
  put(head, prism(P, front, hr, hi, 0, 7));
  wheel(15);
  const parts = [solid(g), solid(g), solid(g)];
  parts[2].sil.classList.add("hi");
  const tx = spring(REST[0]), ty = spring(REST[1]);
  let last = "";

  function draw() {
    const ax = tx.x, ay = ty.x, key = ax.toFixed(4) + "," + ay.toFixed(4);
    if (key === last) return;
    last = key;
    const th = Math.hypot(ax, ay) || 1e-6, kx = -ay / th, ky = ax / th, c = Math.cos(th), s = Math.sin(th);
    const W = (x, y, z) => {
      const d = kx * x + ky * y;
      const cx = ky * z, cy = -kx * z, cz = kx * y - ky * x;
      return P(PV[0] + x * c + cx * s + kx * d * (1 - c), PV[1] + y * c + cy * s + ky * d * (1 - c), PV[2] + z * c + cz * s);
    };
    const ring = (r, z) => r.map((q) => W(q.u, q.v, z));
    const body = (sd, foot, top, inner, z0, z1) => {
      sd.sil.setAttribute("d", poly(hull(ring(foot, z0).concat(ring(top, z1)))));
      sd.cr.setAttribute("d", inner ? open(ring(run(inner, front), z1)) : "");
    };
    body(parts[0], COL, COL, COLI, 0, 30);
    body(parts[1], POLE, POLE, null, 30, 52);
    body(parts[2], GRIP, GRIP, GRIPI, 52, 56);
  }
  draw();

  const B = register(stage, (dt) => {
    const m = stepS(tx, dt) | stepS(ty, dt);
    draw();
    return !!m;
  });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    let t = REST;
    if (over) {
      const dx = over[0] - PV[0], dy = over[1] - PV[1], d = Math.hypot(dx, dy) || 1, th = clamp(d * 0.012, 0.05, maxT);
      t = [(dx / d) * th, (dy / d) * th];
    }
    tx.t = t[0]; ty.t = t[1];
    read.textContent = over ? Math.round((Math.hypot(t[0], t[1]) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      over = Math.hypot(x - PV[0], y - PV[1]) > 110 ? null : [x, y];
      aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxT = 0.5 * v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "uprightvacuum",
  means: "An upright vacuum cleaner: the handle tilts back on its pivot toward the pointer, further the further away it is.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[140, 230], [290, 230], [222, 300], null],
  mount,
});
