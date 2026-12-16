/**
 * Ribbon burner: a long bar burner with a row of jets along its top, and a
 * glass tube held level over it. The pointer is the heat: the tube softens
 * where the pointer is along it and bends toward it, sagging into the flame.
 * At rest the tube lies straight with a slight droop and the jet row is
 * bright. The slider is how far the bend reaches.
 *
 * The pattern: a continuous bend (three springs: where, which way, how deep);
 * the hit is on the tube's resting plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 60, ZT = 36, RT = 3.2, N = 40, REST = [-12, 0, -3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-L, -8, 0], [L, 8, 0], [-L, 0, ZT + 4], [L, 0, ZT + 4], [0, 26, ZT - 18], [0, -26, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-L + 6, -7, L - 6, 7, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 14));
  const jets = [];
  for (let x = -L + 14; x <= L - 14; x += 6) jets.push(open([P(x - 1.6, 0, 14), P(x + 1.6, 0, 14)]));
  const jetEl = mk("path", { class: "nf", d: jets.join("") }, g);
  const tube = mk("path", { class: "sil" }, g), ends = mk("path", { class: "nf lo" }, g);
  const sx = spring(REST[0]), sy = spring(REST[1]), sz = spring(REST[2]);
  let lastKey = "", over = null;

  const ring = (x, y, z) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x, y + RT * Math.cos(t), z + RT * Math.sin(t)); });
  function draw() {
    const key = [sx.x, sy.x, sz.x].map((v) => v.toFixed(2)).join();
    if (key === lastKey) return;
    lastKey = key;
    const c3 = [];
    for (let i = 0; i <= N; i++) {
      const x = -L + (2 * L * i) / N, w = Math.exp(-((x - sx.x) ** 2) / (2 * 16 * 16));
      c3.push([x, sy.x * w, ZT + sz.x * w]);
    }
    const left = [], right = [];
    c3.forEach((q, i) => {
      const c = P(...q), a = P(...c3[Math.max(0, i - 1)]), b = P(...c3[Math.min(N, i + 1)]);
      let nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
      let lo = Infinity, hi = -Infinity;
      for (const p of ring(...q)) { const d = (p[0] - c[0]) * nx + (p[1] - c[1]) * ny; lo = Math.min(lo, d); hi = Math.max(hi, d); }
      left.push([c[0] + nx * hi, c[1] + ny * hi]); right.push([c[0] + nx * lo, c[1] + ny * lo]);
    });
    tube.setAttribute("d", poly(left.concat(right.reverse())));
    ends.setAttribute("d", poly(ring(...c3[0])) + poly(ring(...c3[N])));
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt), c = stepS(sz, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function retarget() {
    sx.t = over ? clamp(over[0], -L + 18, L - 18) : REST[0];
    sy.t = over ? clamp(over[1] * 0.8, -22, 22) * reach : REST[1];
    sz.t = over ? -14 * reach : REST[2];
    tube.classList.toggle("hi", !!over);
    jetEl.classList.toggle("hi", !over);
    read.textContent = over ? `${Math.round((Math.atan2(Math.hypot(sy.t, sz.t), 16) * 180) / Math.PI)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      over = Math.abs(x) < L + 12 && Math.abs(y) < 44 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "ribbonburner",
  means: "A ribbon burner: the glass tube over it softens where the pointer is and bends toward it, sagging into the flame.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1.4],
  tour: [[191, 150], [140, 120], [250, 185], null],
  mount,
});
