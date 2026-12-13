/**
 * Crab winch: two cast A-frame cheeks with open windows, tie rods between
 * them, a rope drum, a big spur gear on the near side driven by a pinion on
 * the crank shaft, and a crank handle at each end. The pointer is how far the
 * winch has been cranked: across the figure, the cranks turn, the gear and
 * drum turn slower, rope wraps onto the drum and the hook comes in, on a
 * spring. At rest the near crank handle is bright. The slider is how quickly
 * it follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const X1 = 40, DZ = 14, DR = 8, SZ = 33, GR = 15, CR = 13, REST = 0.3;
const V = [0.612, 0.612, 0.5];

function tube(P, a, b, r0, r1, n = 20) {
  let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...d) || 1; d = d.map((x) => x / L);
  const w = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]]; const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI, cs = Math.cos(t) * r, sn = Math.sin(t) * r;
    return P(c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]);
  });
  const A = ring(a, r0), B = ring(b, r1), toB = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] > 0;
  return { sil: poly(hull(A.concat(B))), end: poly(toB ? B : A) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-18, -20, 0], [X1 + 18, 20, 0], [X1 + 18, -20, 0], [-18, 62, 0], [X1 + 14, 0, SZ + CR + 2], [-14, 0, SZ + CR + 2]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const el = (cls) => mk("path", { class: cls }, g);

  // a cheek: an A-shaped plate with a triangular window, given its thickness along x
  const cheek = fillet([[-18, 0], [18, 0], [7, 42], [-7, 42]], [2, 2, 5, 5], 4);
  const win = fillet([[-11, 5], [11, 5], [0, 27]], [2.5, 2.5, 2.5], 3);
  const plate = (x) => {
    el("sil").setAttribute("d", poly(hull(cheek.map(([y, z]) => P(x - 1.5, y, z)).concat(cheek.map(([y, z]) => P(x + 1.5, y, z))))));
    el("nf lo").setAttribute("d", poly(win.map(([y, z]) => P(x + 1.5, y, z))));
  };
  const crank = (x, dir) => ({ arm: el("sil"), grip: el(dir > 0 ? "sil hi" : "sil"), x, dir });
  const cranks = [crank(-6, -1)];
  el("sil").setAttribute("d", tube(P, [-6, 0, SZ], [-1.5, 0, SZ], 1.8, 1.8).sil);
  plate(0);
  ["rod", "rod"].forEach((_, i) => { const y = i ? 13 : -13; el("sil").setAttribute("d", tube(P, [1, y, 5], [X1 - 1, y, 5], 1.6, 1.6).sil); });
  el("sil").setAttribute("d", tube(P, [1.5, 0, DZ], [X1 - 1.5, 0, DZ], DR, DR, 32).sil);
  const wraps = el("nf lo"), rope = el("nf"), hook = el("nf sil");
  el("sil").setAttribute("d", tube(P, [1, 0, SZ], [X1 - 1, 0, SZ], 1.8, 1.8).sil);
  plate(X1);
  const gearF = el("nf lo"), gearN = el("sil"), pin = el("sil");
  el("sil").setAttribute("d", tube(P, [X1 + 1.5, 0, SZ], [X1 + 8, 0, SZ], 1.8, 1.8).sil + tube(P, [X1 + 1.5, 0, DZ], [X1 + 6, 0, DZ], 2.6, 2.6).end);
  cranks.push(crank(X1 + 8, 1));

  const teeth = (x, cz, R, n, ph) => {
    const pts = [];
    for (let j = 0; j < n * 4; j++) { const a = ph + (j * Math.PI * 2) / (n * 4), r = j % 4 < 2 ? R : R - 2.2; pts.push(P(x, r * Math.cos(a), cz + r * Math.sin(a))); }
    return poly(pts);
  };
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const w = Math.round(sp.x * 1e4) / 1e4;
    if (w === last) return;
    last = w;
    const c = w * Math.PI * 4 + 0.6, a = c * (4.5 / GR);
    gearF.setAttribute("d", teeth(X1 + 3, DZ, GR, 22, a));
    gearN.setAttribute("d", teeth(X1 + 5, DZ, GR, 22, a));
    const gd = gearN.getAttribute("d");
    gearN.setAttribute("d", gd + poly(Array.from({ length: 20 }, (_, i) => P(X1 + 5, 4 * Math.cos(i * 0.314), DZ + 4 * Math.sin(i * 0.314)))));
    pin.setAttribute("d", teeth(X1 + 5, SZ, 4.5, 8, -c));
    for (const k of cranks) {
      const hy = CR * Math.cos(c * k.dir * -1 + (k.dir > 0 ? 0 : Math.PI)), hz = SZ + CR * Math.sin(c * k.dir * -1 + (k.dir > 0 ? 0 : Math.PI));
      k.arm.setAttribute("d", tube(P, [k.x, 0, SZ], [k.x, hy, hz], 2, 1.4).sil);
      k.grip.setAttribute("d", tube(P, [k.x, hy, hz], [k.x + 8 * k.dir, hy, hz], 1.8, 1.8).sil);
    }
    // rope turns on the drum's face toward us, more as it winds
    const turns = Math.round(3 + w * 8), parts = [];
    for (let i = 0; i < turns; i++) {
      const x = 4 + i * 3, arc = [];
      for (let j = 0; j <= 16; j++) { const t = -0.8 + (j / 16) * 2.95; arc.push(P(x + j * 0.18, DR * Math.cos(t), DZ + DR * Math.sin(t))); }
      parts.push(open(arc));
    }
    wraps.setAttribute("d", parts.join(""));
    const hx = 4 + turns * 3, hy = 26 + (1 - w) * 32;
    rope.setAttribute("d", seg(P(hx, DR, DZ), P(hx, hy, 2)));
    hook.setAttribute("d", open([[0, 0], [0, 4], [1, 6.5], [3, 7.2], [4.6, 5.8], [4.4, 4]].map(([dx, dy]) => P(hx + dx, hy + dy, 2))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), q = x - y;
      if (Math.abs(q - 10) < 100 && x + y > -80 && x + y < 140) { on = true; t = clamp((q + 50) / 120, 0, 1); }
    }
    sp.t = t;
    read.textContent = on ? Math.round(10 + t * 50) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "crabwinch",
  means: "A crab winch: the crank handles turn, the gear drives the drum, and rope winds on as the pointer crosses it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 250], [206, 155], [309, 132], null],
  mount,
});
