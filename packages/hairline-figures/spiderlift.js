/**
 * Spider lift: a compact tracked access lift, a chassis on two rubber tracks
 * with four spider outriggers, a turret and a boom carrying a railed basket.
 * The pointer's height is the lift: low, the legs fold in; as it rises the
 * legs reach out and plant their pads, then the boom swings up and the basket
 * climbs. At rest the legs are planted and the boom a little up, the basket
 * bright. The slider is how far the boom reaches.
 *
 * The pattern: one continuous value (a spring) on the pointer's height,
 * read off the screen, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 14, PIV = [-8, 0, 23], REST = 0.62, LEGS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

function mount({ stage, svg, read }, value) {
  let reach = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-38, -26, 0], [38, 26, 0], [38, -26, 0], [-38, 26, 0], [26, 8, 106], [12, -8, 106], [62, 8, 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // a rod from a to b: the hull of two small rings across its axis
  function rod(el, a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = [-e[1], e[0], 0];
    const un = Math.hypot(...u);
    u = un < 1e-3 ? [1, 0, 0] : u.map((x) => x / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const pts = [];
    for (const c of [a, b]) for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      pts.push(P(q(0), q(1), q(2)));
    }
    el.setAttribute("d", poly(hull(pts)));
  }

  // tracks and chassis
  for (const y of [-11, 4]) { const [r, i] = rings(-22, y, 22, y + 7, 3.4, 1); put(solid(g), prism(P, front, r, i, 0, 7)); }
  const [cr, ci] = rings(-18, -9, 18, 9, 3, 1.2);
  put(solid(g), prism(P, front, cr, ci, 7, ZC));
  const mkLeg = () => ({ a: mk("path", { class: "sil" }, g), b: mk("path", { class: "sil" }, g), pad: solid(g) });
  const legs = LEGS.slice(0, 3).map(mkLeg);
  const [tr, ti] = rings(-16, -7, 0, 7, 4, 1.2);
  put(solid(g), prism(P, front, tr, ti, ZC, PIV[2] - 2));
  const boom = mk("path", { class: "sil" }, g), fly = mk("path", { class: "sil" }, g);
  const basket = solid(g), rail = mk("path", { class: "nf" }, g);
  basket.sil.classList.add("hi");
  legs.push(mkLeg());

  const t = spring(REST);
  let last = NaN;
  function draw(v) {
    const k = Math.round(v * 400) / 400;
    if (k === last) return;
    last = k;
    const out = clamp(v / 0.3, 0, 1), up = clamp((v - 0.3) / 0.7, 0, 1);
    LEGS.forEach(([sx, sy], i) => {
      const h = [sx * 14, sy * 7, ZC];
      const f = [sx * lerp(17, 38, out), sy * lerp(9, 24, out), lerp(ZC + 2, 2, out)];
      const kn = [(h[0] + f[0]) / 2 + sx * 2, (h[1] + f[1]) / 2 + sy * 2, lerp(ZC + 6, ZC + 10, out)];
      rod(legs[i].a, h, kn, 1.6);
      rod(legs[i].b, kn, f, 1.4);
      put(legs[i].pad, prism(P, front, circ(4.2, 16), circ(3.2, 16), f[2] - 2, f[2]));
    });
    const ang = rad(lerp(8, 70, up)), L1 = 40, L2 = lerp(8, 8 + 26 * reach, up);
    const e = [Math.cos(ang), 0, Math.sin(ang)];
    const mid = PIV.map((p, j) => p + e[j] * L1), tip = PIV.map((p, j) => p + e[j] * (L1 + L2));
    rod(boom, PIV, mid, 2.6);
    rod(fly, mid, tip, 1.8);
    const zb = tip[2] - 4, x0 = tip[0] + 1;
    const [br, bi] = rings(x0, -8, x0 + 11, 8, 1.6, 0.8);
    put(basket, prism(P, front, br, bi, zb, zb + 5));
    const zr = zb + 13, c = [[x0, -8], [x0 + 11, -8], [x0 + 11, 8], [x0, 8]];
    let d = "M" + c.map(([x, y]) => P(x, y, zr).join(",")).join("L") + "Z";
    for (const [x, y] of c) d += seg(P(x, y, zb + 5), P(x, y, zr));
    rail.setAttribute("d", d);
    read.textContent = over ? Math.round(zb / 5.5) + " m" : "rest";
  }

  let over = false;
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    if (Math.abs(sx - 200) > 140 || sy < 10 || sy > 305) return leave();
    over = true;
    t.t = clamp((290 - sy) / 230, 0, 1);
    last = NaN;
    B.wake();
  }
  function leave() { over = false; t.t = REST; last = NaN; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = clamp(v, 0.3, 1); last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "spiderlift",
  means: "A tracked spider lift: as the pointer rises its four outriggers plant, then the boom swings the basket up to that height.",
  rules: [3, 5, 8],
  range: [0.3, 0.7, 1],
  tour: [[200, 260], [200, 160], [200, 60], null],
  mount,
});
