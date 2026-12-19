/**
 * Cold planer: a road milling machine on four tracks, an operator's stand
 * under a canopy, and the long discharge conveyor out of its front. The
 * conveyor slews toward the pointer and raises its head the farther the
 * pointer stands, as if over a truck. At rest it is slewed a little and
 * raised, bright. The slider is how stiffly it follows.
 *
 * The pattern: one continuous aim (spotlights); the hit is the ground plane.
 */
const { Cam, clamp, fit, hull, open, poly, prism, proj, facing, rings, run, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const PV = [32, 0, 16], LEN = 70, REST = [16, 16], DEG = Math.PI / 180;
const V = [0.6124, 0.6124, 0.5], dot = (a) => a[0] * V[0] + a[1] * V[1] + a[2] * V[2];
const aim = (yaw, pitch) => {
  const cy = Math.cos(yaw * DEG), sy = Math.sin(yaw * DEG), cp = Math.cos(pitch * DEG), sp = Math.sin(pitch * DEG);
  return ([x, y, z]) => { const X = x * cp - z * sp, Z = x * sp + z * cp; return [PV[0] + X * cy - y * sy, PV[1] + X * sy + y * cy, PV[2] + Z]; };
};
function tsolid(P, T, ring, inner, w0, w1) {
  const o = T([0, 0, 0]), dir = (v) => T(v).map((x, i) => x - o[i]);
  const at = (rg, w) => rg.map((q) => P(...T([q.u, q.v, w])));
  const w = dot(dir([0, 0, 1])) > 0 ? w1 : w0;
  return { sil: poly(hull(at(ring, w0).concat(at(ring, w1)))), crease: open(at(run(inner, (q) => dot(dir([q.nu, q.nv, 0])) > 0), w)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  const ext = [-50, 35].flatMap((y) => [6, 30].map((p) => aim(y, p)([LEN, 0, 2])));
  fit(C, ext.concat([[-40, -22, 0], [30, 22, 0], [30, -22, 0], [-40, 22, 0], [-16, -17, 50], [16, 17, 50]]), 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, Math.min(1, r / 2)), z0, z1));
  box(-40, -22, -22, -14, 0, 10, 4);
  box(12, -22, 30, -14, 0, 10, 4);
  box(-40, -14, 30, 14, 8, 28, 3);
  box(-15, -16, -13, -14, 28, 48, 0.8);
  box(-12, -10, 6, 10, 28, 36, 2);
  box(13, -16, 15, -14, 28, 48, 0.8);
  box(-15, 14, -13, 16, 28, 48, 0.8);
  box(13, 14, 15, 16, 28, 48, 0.8);
  box(-16, -17, 16, 17, 48, 50, 2);
  box(-40, 14, -22, 22, 0, 10, 4);
  box(12, 14, 30, 22, 0, 10, 4);
  const conv = solid(g), belt = mk("path", { class: "nf lo" }, conv.g);
  conv.sil.classList.add("hi");
  const [cr, ci] = rings(0, -5, LEN, 5, 2.5, 1.2);

  const yw = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), pt = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = "";
  function draw() {
    const key = yw.x.toFixed(2) + "," + pt.x.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const T = (p) => aim(yw.x, pt.x)([p[0], p[1], p[2]]);
    put(conv, tsolid(P, T, cr, ci, -2, 2));
    belt.setAttribute("d", [-2.5, 2.5].map((y) => seg(P(...T([5, y, 2])), P(...T([LEN - 5, y, 2])))).join(""));
  }
  const B = register(stage, (dt) => { const a = stepS(yw, dt), b = stepS(pt, dt); draw(); return a || b; });
  bag.add(B.unregister);

  const set = (y, p, rest) => { yw.t = y; pt.t = p; read.textContent = rest ? "rest" : Math.round(y) + "°"; B.wake(); };
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), dx = x - PV[0];
      if (dx < -10 || dx > 120 || Math.abs(y) > 100) return set(...REST, 1);
      const yaw = clamp(Math.atan2(y, Math.max(dx, 1)) / DEG, -50, 35), d = Math.hypot(dx, y);
      set(yaw, clamp(6 + ((d - 30) / 70) * 24, 6, 30));
    },
    leave: () => set(...REST, 1),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(...REST, 1);
  return { set: (v) => { yw.k = pt.k = 100 * v; yw.c = pt.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "coldplaner",
  means: "A cold planer on its tracks: the discharge conveyor slews toward the pointer and raises its head the farther the pointer is.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.6],
  tour: [[337, 251], [210, 299], [380, 240], null],
  mount,
});
