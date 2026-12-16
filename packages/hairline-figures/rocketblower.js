/**
 * Rocket blower: a lens blower standing on three fins, a rubber bulb with a
 * tapered nozzle on top. The pointer is where the air should go: the nozzle
 * turns to face it, the bulb squeezes in at the waist, and a puff of three
 * rings jets out, longer the farther away the pointer is. At rest the bulb is
 * full, the nozzle points right, and the nozzle is bright. The slider is how
 * quickly the blower follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim and squeeze (two springs); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, proj, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 8, H = 44, TILT = 50 * (Math.PI / 180), NL = 17;
const PROF = [[0, 5.5], [4, 10.5], [10, 13.5], [20, 14], [30, 12.5], [37, 9], [42, 5.5], [44, 4]];
const FIN = fillet([[5.5, Z0 + 19], [19, 3], [18, 0], [5.5, 0]], [2, 2, 1, 1]);
const FINS = [255, 135, 15].map((d) => d * (Math.PI / 180));
const REST = -25 * (Math.PI / 180);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.75);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([24 * Math.cos(a), 24 * Math.sin(a), 0], [28 * Math.cos(a), 28 * Math.sin(a), 72]); }
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const fin = (a) => {
    const c = Math.cos(a), s = Math.sin(a), pts = [];
    for (const off of [-0.9, 0.9]) for (const [d, z] of FIN) pts.push(P(d * c - off * s, d * s + off * c, z));
    return { sil: poly(hull(pts)), crease: "" };
  };
  put(solid(g), fin(FINS[0]));
  put(solid(g), fin(FINS[1]));
  const body = solid(g);
  put(solid(g), fin(FINS[2]));
  const noz = solid(g);
  const puffs = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));

  const tube = (o, d, off, r) => {
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2, q = (j) => o[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  };

  const sq = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const am = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = null;

  function draw() {
    const key = sq.x.toFixed(3) + "," + am.x.toFixed(3);
    if (key === last) return;
    last = key;
    const s = clamp(sq.x, 0, 1), hz = 1 + 0.06 * s, pts = [];
    const f = (z) => 1 - 0.26 * s * Math.sin((Math.PI * z) / H);
    for (const [z, r] of PROF) for (const q of circ(r * f(z), 28)) pts.push(P(q.u, q.v, Z0 + z * hz));
    const zs = Z0 + 37 * hz, rs = 8.4 * f(37);
    put(body, { sil: poly(hull(pts)), crease: open(run(circ(rs, 32), front).map((q) => P(q.u, q.v, zs))) });
    const o = [0, 0, Z0 + H * hz - 1], a = am.x;
    const d = [Math.cos(a) * Math.sin(TILT), Math.sin(a) * Math.sin(TILT), Math.cos(TILT)];
    const tip = tube(o, d, NL, 1.5);
    put(noz, { sil: poly(hull(tube(o, d, 0, 3.6).concat(tip))), crease: poly(tip) });
    puffs.forEach((el, i) => {
      el.setAttribute("d", s < 0.12 ? "" : poly(tube(o, d, NL + 4 + i * (3 + 4 * s), 1.6 + i * (0.5 + 1.2 * s))));
    });
  }

  const B = register(stage, (dt) => { const m1 = stepS(sq, dt), m2 = stepS(am, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      sq.t = clamp((over[2] - 12) / 50, 0.2, 1);
      am.t = am.t + wrap(Math.atan2(over[1], over[0]) - am.t);
    } else { sq.t = 0; am.t = am.t + wrap(REST - am.t); }
    noz.sil.classList.toggle("hi", !over);
    puffs.forEach((el) => el.setAttribute("class", over ? "nf hi" : "nf lo"));
    read.textContent = over ? Math.round(sq.t * 90) + " ml" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 90 || r < 4 ? null : [x, y, r];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const sp of [sq, am]) { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rocketblower",
  means: "A lens blower on three fins: the bulb squeezes and a puff of air jets from the nozzle toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[41, 291], [200, 224], [319, 297], null],
  mount,
});
