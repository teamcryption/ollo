/**
 * Ghost light: a bare bulb in a wire cage on a pole, standing on a round
 * base, left on an empty stage. The pointer brightens the bulb: the nearer
 * it comes, the longer the light's rays reach out from the cage, on a spring.
 * At rest the bulb burns low and is the bright mark. The slider is the reach.
 *
 * The pattern: one continuous value (terrain's spring) from the pointer's
 * distance to the bulb's rest point on screen, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 62, BR = 7, REST = 0.3, NR = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [-48, 0, BZ], [48, 0, BZ], [0, -48, BZ], [0, 48, BZ], [0, 0, BZ + 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(18, 48), circ(16, 48), 0, 4));
  put(solid(g), prism(P, front, circ(1.8, 16), circ(1.1, 16), 4, BZ - 12));
  put(solid(g), prism(P, front, circ(3.6, 24), circ(2.6, 24), BZ - 12, BZ - 6));
  const back = mk("g", {}, g);
  // cage wires: six bent ribs, the far ones behind the bulb
  const wire = (phi) => open(Array.from({ length: 11 }, (_, i) => { const z = BZ - 10 + i * 2, r = 2.5 + 9 * Math.sin((Math.PI * i) / 10); return P(r * Math.cos(phi), r * Math.sin(phi), z); }));
  const ribs = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3 + 0.3);
  const isFront = (phi) => front({ u: Math.cos(phi), v: Math.sin(phi), nu: Math.cos(phi), nv: Math.sin(phi) });
  ribs.filter((p) => !isFront(p)).forEach((p) => mk("path", { class: "nf lo", d: wire(p) }, back));
  const rays = Array.from({ length: NR }, (_, i) => ({ phi: (i / NR) * Math.PI * 2, el: i % 2 ? 0.45 : 0 }));
  rays.forEach((r) => { r.front = isFront(r.phi); r.path = mk("path", { class: "nf" }, r.front ? null : back); });
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + (i / 8) * Math.PI; pts.push(...ringAt(P, circ(BR * Math.cos(t) + 0.01, 24), BZ + BR * Math.sin(t))); }
  pts.push(...ringAt(P, circ(2.4, 16), BZ - 8));
  const bulb = mk("path", { class: "sil hi", d: poly(hull(pts)) }, g);
  mk("path", { class: "nf lo", d: seg(P(-2, 0, BZ - 1), P(2, 0, BZ - 1)) }, g);
  const fr = mk("g", {}, g);
  ribs.filter((p) => isFront(p)).forEach((p) => mk("path", { class: "nf lo", d: wire(p) }, fr));
  put(solid(g), prism(P, front, circ(3, 20), circ(2, 20), BZ + 10, BZ + 12));
  rays.filter((r) => r.front).forEach((r) => g.appendChild(r.path));
  rays.filter((r) => !r.front).forEach((r) => back.appendChild(r.path));

  const lit = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const v = Math.round(lit.x * 400) / 400;
    if (v === last) return;
    last = v;
    for (const r of rays) {
      const c = Math.cos(r.el), s = Math.sin(r.el), a = 14, b = 14 + reach * v;
      r.path.setAttribute("d", seg(P(a * c * Math.cos(r.phi), a * c * Math.sin(r.phi), BZ + a * s), P(b * c * Math.cos(r.phi), b * c * Math.sin(r.phi), BZ + b * s)));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(lit, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, BZ);
  function aim(p) {
    const d = p ? Math.hypot(p[0] - mid[0], p[1] - mid[1]) : Infinity;
    over = d < 170;
    lit.t = over ? clamp(1 - (d - 20) / 170, 0.15, 1) : REST;
    read.textContent = over ? Math.round(lit.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "ghostlight",
  means: "A caged bulb on a pole: the nearer the pointer comes, the brighter it burns, its rays reaching further out.",
  rules: [3, 4, 5, 8],
  range: [18, 28, 34],
  tour: [[200, 103], [260, 150], [150, 240], null],
  mount,
});
