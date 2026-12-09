/**
 * Pipe threader: a cabinet with a chuck gripping a length of pipe along its
 * top, and a die head standing on the cabinet with four dies set round the
 * pipe. The pointer is the work: the nearer it sits to the die head along the
 * pipe, the further the dies close in on it, on a spring, and thread rings
 * show on the cut end. At rest the dies stand open at uneven gaps, one
 * bright. The slider is how far along the pipe the pointer reaches the dies.
 *
 * The pattern: a continuous falloff (one spring on the dies' gap); the hit is
 * on the cabinet top's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PY = 13, PZ = 44, PR = 4, XD = 62, G0 = 6, OFF = [0.3, 1.2, 0.6, 1.6], FAV = 0;
const ANG = [45, 135, 225, 315].map((d) => (d * Math.PI) / 180);

function rod(P, a, b, r, n = 32) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map((v) => v / L);
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = cr(w, Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
  const lu = Math.hypot(...u); u = u.map((v) => v / lu);
  const v = cr(w, u);
  const ring = (c, rr) => {
    const o = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, cs = Math.cos(t) * rr, sn = Math.sin(t) * rr; o.push(P(c[0] + u[0] * cs + v[0] * sn, c[1] + u[1] * cs + v[1] * sn, c[2] + u[2] * cs + v[2] * sn)); }
    return o;
  };
  const near = (p) => 0.612 * (p[0] + p[1]) + 0.5 * p[2], cap = near(b) >= near(a) ? b : a;
  return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), crease: poly(ring(cap, r - Math.min(1.2, r * 0.25))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-14, PY, PZ + 12], [100, PY, PZ - 12], [0, 0, 0], [90, 26, 0], [0, 26, 0], [90, 0, 0], [XD, PY - 14, PZ + 14], [XD, PY + 14, PZ - 14]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [o, i] = rings(0, 0, 90, 26, 4, 1.4);
  put(solid(g), prism(P, front, o, i, 0, 30));
  put(solid(g), prism(P, front, ...rings(8, 5, 20, 21, 2, 0.8), 30, 33));
  put(solid(g), rod(P, [-14, PY, PZ], [8, PY, PZ], PR, 28));
  put(solid(g), rod(P, [8, PY, PZ], [20, PY, PZ], 11, 40));
  put(solid(g), rod(P, [20, PY, PZ], [56, PY, PZ], PR, 28));
  put(solid(g), prism(P, front, ...rings(52, 3, 60, 23, 2, 0.8), 30, 33));
  put(solid(g), rod(P, [55, PY, PZ], [59, PY, PZ], 13, 48));
  const jaws = ANG.map((a, k) => ({ a, k, s: null, far: 0.612 * Math.cos(a) + 0.5 * Math.sin(a) < 0 }));
  jaws.filter((j) => j.far).forEach((j) => { j.s = solid(g); });
  put(solid(g), rod(P, [59, PY, PZ], [100, PY, PZ], PR, 28));
  const threads = mk("path", { class: "nf lo" }, g);
  jaws.filter((j) => !j.far).forEach((j) => { j.s = solid(g); });

  const gap = spring(G0);
  let drawn = NaN;
  function ringFront(x, r) {
    const pts = [];
    for (let s = 0; s <= Math.PI + 1e-6; s += Math.PI / 16) {
      const a = Math.atan2(0.5, 0.612) - Math.PI / 2 + s;
      pts.push(P(x, PY + r * Math.cos(a), PZ + r * Math.sin(a)));
    }
    return open(pts);
  }
  function draw(gp) {
    if (Math.abs(gp - drawn) < 1e-3) return;
    drawn = gp;
    for (const j of jaws) {
      const c = Math.cos(j.a), s = Math.sin(j.a), r0 = PR + 0.4 + gp * (1 + OFF[j.k] * 0.2), r1 = r0 + 8;
      put(j.s, rod(P, [XD, PY + c * r0, PZ + s * r0], [XD, PY + c * r1, PZ + s * r1], 2.8, 20));
    }
    const n = Math.round(clamp((G0 - gp) / (G0 - 0.4), 0, 1) * 6);
    let d = "";
    for (let k = 0; k < n; k++) d += ringFront(68 + k * 3, PR);
    threads.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(gap, dt); draw(gap.x); return m; });
  bag.add(B.unregister);

  function retarget(t) {
    gap.t = t === null ? G0 : lerp(G0, 0.4, t);
    jaws.forEach((j) => j.s.sil.classList.toggle("hi", t === null ? j.k === FAV : true));
    read.textContent = t === null ? "rest" : Math.round(t * 12) + " turns";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 30);
      const out = x < -20 || x > 110 || y < -15 || y > 45;
      retarget(out ? null : clamp(1 - Math.abs(x - XD) / reach, 0, 1));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(G0);
  retarget(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "pipethreader",
  means: "A pipe threading machine: the dies of the die head close on the pipe as the pointer nears them.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 90],
  tour: [[150, 150], [232, 182], [290, 212], null],
  mount,
});
