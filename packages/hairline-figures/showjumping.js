/**
 * Show jumping arena: a railed ring with a judges' hut in the corner and four
 * different fences, an upright, an oxer over a cross, a brick wall and a
 * triple bar over water. The fence under the pointer is raised, its poles
 * climbing between their wings; the others go up less the farther off they
 * are. At rest the course is set uneven, the oxer bright. The slider is how
 * high a fence may go.
 *
 * The pattern: a falloff over separate things (a spring each), hit by the
 * nearest resting middle.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 178, H = 150, S = 1.34, REST = [0.35, 0.8, 0.12, 0.5];
/** The fences: middle, whether the poles run along x, half width, and the rows as [offset, pole heights as shares of the top]. */
const FENCES = [
  { x: 80, y: 38, ax: 1, rows: [[0, [0.25, 0.5, 0.75, 1]]] },
  { x: 146, y: 64, ax: 0, rows: [[-8, [0.72, 1]], [8, [0.92]]], cross: 1 },
  { x: 40, y: 100, ax: 0, rows: [[0, [1]]], wall: 1 },
  { x: 104, y: 116, ax: 1, rows: [[-12, [0.6, 1]], [0, [0.7]], [12, [0.42]]], water: 1 },
];
const HALF = 21, LOW = 14, HIGH = 38;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, hover = -1;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, H, -7], [W, 0, -7], [W, H, -7], [12, 12, 46], [0, 60, 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls = "", to = g) => mk("path", { d, class: cls }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, to = g) => { const [o, i] = rings(x0, y0, x1, y1, r, Math.min(0.8, (x1 - x0) * 0.3, (y1 - y0) * 0.3)), s = solid(to); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ball = ([a, b], r) => Array.from({ length: 12 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 6), b + r * S * Math.sin(i * Math.PI / 6)]);
  const bar = (a, b, r) => poly(hull([...ball(P(...a), r), ...ball(P(...b), r)]));
  /** One side of the ring: white posts with two rails. */
  const rail = (x0, y0, x1, y1, to, gap = null) => {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 21), at = (i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n];
    for (let i = 0; i < n; i++) if (i !== gap) for (const z of [5, 10]) path(bar([...at(i), z], [...at(i + 1), z], 0.7), "", to);
    for (let i = 0; i <= n; i++) { const [x, y] = at(i); box(x - 1, y - 1, x + 1, y + 1, 0, 12, 0.5, to); }
  };

  box(0, 0, W, H, -7, 0, 10);
  path(poly(fillet([[12, 12], [W - 12, 12], [W - 12, H - 12], [12, H - 12]], [8, 8, 8, 8], 6).map(([x, y]) => P(x, y, 0))), "nf lo");
  rail(38, 6, W - 6, 6, g); rail(6, 38, 6, H - 6, g);
  // the judges' hut: a deep window, a step and a pitched roof
  box(6, 6, 32, 32, 0, 5, 1.5); box(8, 8, 30, 30, 5, 28, 1);
  path(poly(fillet([[11, 14], [27, 14], [27, 25], [11, 25]], [1, 1, 1, 1]).map(([x, z]) => P(x, 30, z))), "nf");
  path(poly(fillet([[12, 5], [20, 5], [20, 24], [12, 24]], [1, 1, 1, 1]).map(([y, z]) => P(30, y, z))), "nf");
  const roof = [[4, 34], [34, 34], [34, 4], [4, 4]].map(([x, y]) => P(x, y, 28)), peak = P(19, 19, 42);
  path(poly(fillet(hull([...roof, peak]), [1, 1, 1, 1, 1].slice(0, hull([...roof, peak]).length))), "sil");
  path(seg(peak, roof[1]), "nf lo");

  // the fences, far to near: tray, far wings, poles, near wings
  const jumps = FENCES.map((f, k) => {
    const j = mk("g", {}, svg), q = (u, v, z) => f.ax ? P(f.x + u, f.y + v, z) : P(f.x + v, f.y + u, z), w = (u, v, z) => f.ax ? [f.x + u, f.y + v, z] : [f.x + v, f.y + u, z];
    const b = (u0, v0, u1, v1, z0, z1, r, to) => f.ax ? box(f.x + u0, f.y + v0, f.x + u1, f.y + v1, z0, z1, r, to) : box(f.x + v0, f.y + u0, f.x + v1, f.y + u1, z0, z1, r, to);
    if (f.water) { b(-18, -9, 18, 9, 0, 1.5, 2, j); path([[-12, -3, -4], [2, 12, -2], [-8, 4, 4]].map(([a, c, v]) => seg(q(a, v, 1.5), q(c, v, 1.5))).join(""), "nf lo", j); }
    const live = [], lit = [];
    const wing = (s, v, h, to) => {
      const u0 = s * (HALF + 1), u1 = s * (HALF + 9), top = h * 0.62;
      const slim = f.water || (f.rows.length > 1 && v < 0);
      for (const u of slim ? [u0] : [u1, u0]) b(u - 1, v - 3.5, u + 1, v + 3.5, 0, 1.5, 0.5, to);
      if (!slim) path(poly(fillet([q(u0, v, 4), q(u0, v, h - 3), q(u1, v, top), q(u1, v, 4)], [1, 1, 1, 1])), "", to);
      if (!slim) path([0.35, 0.7].map((t) => seg(q(u0 + (u1 - u0) * t, v, 5), q(u0 + (u1 - u0) * t, v, h - 3 + (top - h + 3) * t - 1))).join(""), "nf lo", to);
      if (!slim) path(bar(w(u1, v, 1), w(u1, v, top + 1), 0.8), "", to);
      path(bar(w(u0, v, 1), w(u0, v, h), 1.1), "", to);
    };
    f.rows.forEach(([v, hs], i) => {
      const h = HIGH * Math.max(...hs) + 5;
      wing(-1, v, h, j);
      if (f.wall) {
        const el = path("", "", j), cap = path("", "", j), face = path("", "nf lo", j);
        live.push((t) => {
          const z = t - 5, rows = Math.floor((z - 2) / 5), [o, n] = f.ax ? rings(f.x - 20, f.y - 4, f.x + 20, f.y + 4, 1, 0.8) : rings(f.x - 4, f.y - 20, f.x + 4, f.y + 20, 1, 0.8);
          const [o2] = rings(f.x - 5.5, f.y - 21, f.x + 5.5, f.y + 21, 1.5, 0.8), c = prism(P, front, o2, n, z - 2.5, z);
          el.setAttribute("d", prism(P, front, o, n, 0, z - 2).sil); cap.setAttribute("d", c.sil);
          let d = "";
          for (let r = 0; r <= rows; r++) { const z0 = r * 5, z1 = Math.min(z0 + 5, z - 2.5); if (z1 <= z0) break; if (r) d += seg(q(-20, 4, z0), q(20, 4, z0)); for (let u = r % 2 ? -15 : -10; u < 20; u += 10) d += seg(q(u, 4, z0), q(u, 4, z1)); }
          face.setAttribute("d", d);
        });
        lit.push(el, cap);
      }
      if (f.cross && i === 1) {
        const a = path("", "", j), c = path("", "", j);
        live.push((t) => { a.setAttribute("d", bar(w(-HALF, v, 3), w(HALF, v, t * 0.72), 1.5)); c.setAttribute("d", bar(w(HALF, v, 3), w(-HALF, v, t * 0.72), 1.5)); });
        lit.push(a, c);
      }
      for (const share of hs) {
        const el = path("", "", j), band = path("", "nf lo", j);
        live.push((t) => {
          const z = t * share, near = (u) => { const [a, c] = q(u, v, z); return seg([a, c - 1.7 * S], [a, c + 1.7 * S]); };
          el.setAttribute("d", bar(w(-HALF, v, z), w(HALF, v, z), 1.6)); band.setAttribute("d", [-13, -5, 5, 13].map(near).join(""));
        });
        lit.push(el);
      }
      wing(1, v, h, j);
    });
    return { f, live, lit, sp: spring(REST[k]), last: NaN };
  });
  // the near rails, with the way in
  const near = mk("g", {}, svg);
  rail(W - 6, 6, W - 6, H - 6, near); rail(6, H - 6, W - 6, H - 6, near, 3);

  function draw() {
    for (const j of jumps) { if (j.sp.x === j.last) continue; j.last = j.sp.x; const t = LOW + (HIGH - LOW) * j.sp.x; j.live.forEach((fn) => fn(t)); }
  }
  const B = register(stage, (dt) => { let m = false; for (const j of jumps) m = stepS(j.sp, dt) || m; draw(); return m; });
  bag.add(B.unregister);
  function aim() {
    jumps.forEach((j, i) => {
      const d = hover < 0 ? 0 : Math.hypot(j.f.x - jumps[hover].f.x, j.f.y - jumps[hover].f.y);
      j.sp.t = hover < 0 ? REST[i] : i === hover ? reach : d < 85 ? 0.3 * reach : 0;
      for (const el of j.lit) el.classList.toggle("hi", i === (hover < 0 ? 1 : hover));
    });
    read.textContent = hover < 0 ? "rest" : Math.round(80 + 80 * reach) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const [x, y] = unproj(C, px, py, 14);
      hover = x < -20 || y < -20 || x > W + 20 || y > H + 20 ? -1 : jumps.reduce((b, j, i) => Math.hypot(j.f.x - x, j.f.y - y) < Math.hypot(jumps[b].f.x - x, jumps[b].f.y - y) ? i : b, 0);
      aim();
    },
    leave: () => { hover = -1; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "showjumping",
  means: "A show jumping ring: the fence under the pointer is raised, its poles climbing between their wings.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.08],
  tour: [[227, 145], [130, 155], [175, 193], null],
  mount,
});
