/**
 * Aerial camera: a quadcopter, four arms with motors and rotor discs, a
 * battery on its back and a camera on a gimbal under its nose. The pointer is
 * what the camera should film: the gimbal pans and the camera tilts its lens
 * toward it on springs. At rest it looks ahead and down, the lens rim bright.
 * The read-out is the tilt below the horizon. The slider is the spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on yaw and pitch); the
 * hit is on a fixed plane under the drone, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 60, ARM = 32, RR = 13, G = [10, 10], GZ = H - 15, DROP = 24;
const REST = [(115 * Math.PI) / 180, (28 * Math.PI) / 180];
const V = [0.612, 0.612, 0.5];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
function basis(d) {
  const a = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const n = Math.hypot(...u); u = u.map((x) => x / n);
  return [u, [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]];
}
const disk = (P, c, d, off, r, n = 28) => {
  const [u, v] = basis(d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  const E = ARM + RR;
  fit(C, [[-E, 0, H + 6], [E, 0, H + 6], [0, -E, H + 6], [0, E, H + 6], [G[0] + 8, G[1] + 8, GZ - 9], [0, 0, H + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const DIRS = [[-1, 0], [0, -1], [1, 0], [0, 1]];
  const arm = ([dx, dy], s) => {
    const a = dx ? [Math.min(s * dx, ARM * dx), -2, Math.max(s * dx, ARM * dx), 2] : [-2, Math.min(s * dy, ARM * dy), 2, Math.max(s * dy, ARM * dy)];
    const [r, i] = rings(a[0], a[1], a[2], a[3], 1.2, 0.5);
    put(solid(g), prism(P, front, r, i, H - 1, H + 1.5));
    put(solid(g), prism(P, front, disc(dx * ARM, dy * ARM, 3.5), null, H - 1.5, H + 5));
  };
  arm(DIRS[0], 8); arm(DIRS[1], 8);
  const [br, bi] = rings(-13, -13, 13, 13, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, H - 3, H + 3));
  const [tr, ti] = rings(-9, -6, 7, 6, 2.5, 1);
  put(solid(g), prism(P, front, tr, ti, H + 3, H + 7));
  arm(DIRS[2], 12.5); arm(DIRS[3], 12.5);
  DIRS.forEach(([dx, dy], k) => {
    const x = dx * ARM, y = dy * ARM, b = 0.5 + k * 0.9;
    mk("path", { class: "nf lo", d: poly(disc(x, y, RR, 40).map((q) => P(q.u, q.v, H + 6))) }, g);
    mk("path", { class: "nf sil", d: seg(P(x - 11 * Math.cos(b), y - 11 * Math.sin(b), H + 6), P(x + 11 * Math.cos(b), y + 11 * Math.sin(b), H + 6)) }, g);
  });
  // the gimbal: a stem, a yoke, the camera housing and its lens
  mk("path", { class: "nf sil", d: seg(P(G[0], G[1], H - 3), P(G[0], G[1], GZ + 8)) }, g);
  const gim = mk("g", {}, g);
  const el = {};
  for (const [k, cls] of [["bar", "nf sil"], ["armA", "nf sil"], ["armB", "nf sil"], ["housing", "sil"], ["face", "nf lo"], ["barrel", "sil"], ["rim", "nf hi"], ["glass", "nf lo"]]) el[k] = mk("path", { class: cls }, gim);
  const yaw = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), pit = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", order = "";

  function draw() {
    const key = yaw.x.toFixed(4) + "," + pit.x.toFixed(4);
    if (key === last) return;
    last = key;
    const cy = Math.cos(yaw.x), sy = Math.sin(yaw.x), cp = Math.cos(pit.x), sp = Math.sin(pit.x);
    const d = [cp * cy, cp * sy, -sp], l = [-sy, cy, 0], c = [G[0], G[1], GZ];
    const A = (s, z) => P(G[0] + s * 8 * l[0], G[1] + s * 8 * l[1], z);
    el.bar.setAttribute("d", seg(A(-1, GZ + 8), A(1, GZ + 8)));
    const near = dot3(l, V) > 0 ? 1 : -1;
    el.armA.setAttribute("d", seg(A(-near, GZ + 8), A(-near, GZ)));
    el.armB.setAttribute("d", seg(A(near, GZ + 8), A(near, GZ)));
    el.housing.setAttribute("d", poly(hull(disk(P, c, d, -6, 6).concat(disk(P, c, d, 6, 6)))));
    const toward = dot3(d, V) > 0;
    el.face.setAttribute("d", poly(disk(P, c, d, toward ? 6 : -6, 4.6)));
    el.barrel.setAttribute("d", poly(hull(disk(P, c, d, 6, 4).concat(disk(P, c, d, 11, 4)))));
    el.rim.setAttribute("d", poly(disk(P, c, d, 11, 4)));
    el.glass.setAttribute("d", poly(disk(P, c, d, 11.2, 2.3, 20)));
    const o = toward ? "t" : "a";
    if (o !== order) {
      order = o;
      if (toward) gim.append(el.bar, el.armA, el.housing, el.face, el.barrel, el.rim, el.glass, el.armB);
      else gim.append(el.bar, el.armA, el.barrel, el.rim, el.glass, el.housing, el.face, el.armB);
    }
  }

  const B = register(stage, (dt) => { const a = stepS(yaw, dt), b = stepS(pit, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const [y, p] = over ?? REST;
    yaw.t = yaw.t + wrap(y - yaw.t); pit.t = p;
    read.textContent = over ? Math.round((p * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], GZ - DROP), dx = x - G[0], dy = y - G[1], h = Math.hypot(dx, dy);
      over = h > 150 ? null : [h < 2 ? yaw.t : Math.atan2(dy, dx), clamp(Math.atan2(DROP, h), 0.2, 1.48)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { yaw.k = pit.k = 100 * v; yaw.c = pit.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "aerialcamera",
  means: "A quadcopter with a gimbal camera: the camera pans and tilts its lens toward the pointer, and reads the tilt in degrees.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 230], [120, 250], [300, 200], null],
  mount,
});
