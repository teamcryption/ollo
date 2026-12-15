/**
 * City park: a square of lawn with a long pond, an arched footbridge over it,
 * a domed bandstand on the far side and a dozen trees round the edges. The
 * trees near the pointer grow from saplings to full crowns, the nearest one
 * tallest and bright, the others less the further off they stand. At rest one
 * grove is grown and the rest are young. The slider is how far it spreads.
 *
 * The pattern: a falloff on a spring per part (terrain); the hit is on the
 * lawn's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.9, W = 114, FAV = 8;
// x, y, rest growth, and whether it is a fir
const TREES = [[60, 10, 0.1, 1], [80, 12, 0.25, 0], [101, 12, 0.45, 1], [8, 47, 0.3, 0], [100, 36, 0.1, 0], [12, 80, 0.1, 1], [31, 78, 0, 0], [103, 75, 0.15, 1], [15, 101, 1, 0], [36, 98, 0.55, 1], [103, 97, 0, 0], [84, 101, 0.3, 0]];
/** The few solids this figure is built from, on one projection. */
function kit(P, front, S) {
  const sh = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (...pts) => open(pts.map((p) => P(...p)));
  const shape = (...pts) => poly(pts.map((p) => P(...p)));
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  /** A round solid from radius a at z0 to radius b at z1. */
  const cone = (x, y, a, b, z0, z1) => ({
    sil: poly(hull(ringAt(P, sh(circ(a, 28), x, y), z0).concat(ringAt(P, sh(circ(b, 28), x, y), z1)))),
    crease: b > 1 ? open(ringAt(P, run(sh(circ(b - 0.6, 28), x, y), front), z1)) : "",
  });
  /** A ball: its outline, and an arc of it (a0 to a1, degrees) drawn at k of its radius. */
  const ball = (x, y, z, r, k = 1, a0 = 0, a1 = 360) => {
    const c = P(x, y, z), pts = [];
    for (let i = 0; i <= 28; i++) { const a = rad(a0 + (a1 - a0) * i / 28); pts.push([c[0] + r * S * k * Math.cos(a), c[1] + r * S * k * Math.sin(a)]); }
    return a1 - a0 === 360 ? poly(pts) : open(pts);
  };
  return { line, shape, path, box, cone, ball };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -6], [W, W, -6], [W, 0, -6], [0, W, -6], [28, 28, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, cone, ball } = kit(P, front, S);
  box(g, 0, 0, W, W, -6, 0, 5, 1.2);

  // the path, then the pond over it: a bank and the water's edge inside it
  path(g, "nf lo", line([0.6, 55, 0], [41, 55, 0]) + line([0.6, 65, 0], [41, 65, 0]) + line([91, 55, 0], [W - 0.6, 55, 0]) + line([91, 65, 0], [W - 0.6, 65, 0]));
  const bank = [[58, 24], [78, 20], [86, 36], [79, 58], [86, 84], [72, 98], [52, 92], [46, 76], [54, 56], [48, 36]];
  const pond = (k) => fillet(bank.map(([x, y]) => [67 + (x - 67) * k, 59 + (y - 59) * (1 - (1 - k) * 0.5)]), bank.map(() => 12), 6).map(([x, y]) => P(x, y, 0));
  path(g, "sil", poly(pond(1)));
  path(g, "nf lo", poly(pond(0.86)) + [[66, 34], [70, 44], [62, 80], [70, 87]].map(([x, y]) => line([x - 4, y, 0], [x - 2, y + 1, 0], [x, y, 0], [x + 2, y - 1, 0], [x + 4, y, 0])).join(""));

  const items = [];
  const item = (d) => { const el = mk("g", {}, g); items.push({ d, el }); return el; };
  // the bandstand: a round plinth, a step, columns, a wide roof and its finial
  {
    const b = item(50), x = 27, y = 27, posts = [];
    put(solid(b), cone(x, y, 18, 18, 0, 5));
    for (let k = 0; k < 8; k++) { const a = rad(k * 45 + 22.5); posts.push([x + 14 * Math.cos(a), y + 14 * Math.sin(a)]); }
    posts.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
    for (const [u, v] of posts) put(solid(b), cone(u, v, 1.1, 1.1, 5, 24));
    path(b, "sil", poly(hull([...circ(18, 40).flatMap((q) => [P(x + q.u, y + q.v, 24), P(x + q.u, y + q.v, 26)]), ...circ(3, 20).map((q) => P(x + q.u, y + q.v, 37))])));
    const rib = (a) => line([x + 17.4 * Math.cos(rad(a)), y + 17.4 * Math.sin(rad(a)), 26], [x + 3 * Math.cos(rad(a)), y + 3 * Math.sin(rad(a)), 37]);
    path(b, "nf lo", [-20, 20, 70, 110].map(rib).join("") + line(...Array.from({ length: 21 }, (_, i) => { const a = rad(-45 + i * 9); return [x + 17.4 * Math.cos(a), y + 17.4 * Math.sin(a), 26]; })));
    put(solid(b), cone(x, y, 3, 2.4, 36.5, 40)); path(b, "sil", ball(x, y, 42.2, 2));
  }
  // the footbridge: an arched deck across the pond, a railing on either side
  {
    const b = item(124), xs = Array.from({ length: 21 }, (_, i) => i / 20), up = (f) => 13 * Math.sin(Math.PI * f);
    const at = (y, h) => xs.map((f) => [lerp(40, 92, f), y, up(f) + h]);
    const rail = (y) => { path(b, "nf sil", line(...at(y, 8)) ); path(b, "nf", [0, 3, 6, 10, 14, 17, 20].map((i) => line(at(y, 0)[i], at(y, 8)[i])).join("")); };
    rail(55);
    path(b, "sil", shape(...at(55, 0), ...at(65, 0).reverse()));
    path(b, "nf lo", xs.filter((_, i) => i % 2 === 1).map((f) => line([lerp(40, 92, f), 55.8, up(f)], [lerp(40, 92, f), 64.2, up(f)])).join(""));
    path(b, "sil", shape(...at(65, 0), ...xs.map((f) => [lerp(88, 44, f), 65, Math.max(0, 13 * Math.sin(Math.PI * f) - 3.5)])));
    rail(65);
  }
  const trees = TREES.map(([x, y, r, fir], k) => {
    const el = item(x + y);
    return { k, x, y, fir, r, trunk: path(el, "sil"), low: path(el, "sil"), top: path(el, "sil"), cr: path(el, "nf lo"), s: spring(r), last: NaN };
  });
  items.sort((a, b) => a.d - b.d).forEach((i) => g.appendChild(i.el));

  function draw(t, s) {
    if (Math.abs(s - t.last) < 0.002) return;
    t.last = s;
    const { x, y } = t, m = lerp(0.42, 1.12, s);
    t.trunk.setAttribute("d", cone(x, y, 1.6 * m, 1.3 * m, 0, 12 * m).sil);
    if (t.fir) {
      t.low.setAttribute("d", cone(x, y, 9 * m, 1, 8 * m, 26 * m).sil);
      t.top.setAttribute("d", cone(x, y, 7 * m, 0.4, 18 * m, 38 * m).sil);
      t.cr.setAttribute("d", "");
    } else {
      t.low.setAttribute("d", ball(x, y, 20 * m, 10 * m));
      t.top.setAttribute("d", "");
      t.cr.setAttribute("d", ball(x, y, 20 * m, 10 * m, 0.68, 190, 275) + ball(x, y, 20 * m, 10 * m, 0.72, 20, 75));
    }
  }
  const B = register(stage, (dt) => { let m = false; for (const t of trees) { if (stepS(t.s, dt)) m = true; draw(t, clamp(t.s.x, 0, 1.05)); } return m; });
  bag.add(B.unregister);

  function aim() {
    let near = FAV, bd = Infinity, n = 0;
    for (const t of trees) {
      const d = over ? Math.hypot(t.x - over[0], t.y - over[1]) : 0;
      if (over && d < bd) { bd = d; near = t.k; }
      t.d = d;
    }
    for (const t of trees) {
      t.s.t = over ? clamp(1 - (t.d - bd) / reach, 0, 1) : t.r;
      if (t.s.t > 0.4) n++;
      for (const e of [t.trunk, t.low, t.top]) e.classList.toggle("hi", t.k === near);
    }
    read.textContent = over ? n + (n === 1 ? " tree" : " trees") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < -22 || y < -22 || x > W + 14 || y > W + 14 ? null : [x, y]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "citypark",
  means: "A city park with a pond, a footbridge and a bandstand: the trees near the pointer grow from saplings to full crowns.",
  rules: [1, 3, 5, 6],
  range: [40, 85, 130],
  tour: [[120, 190], [270, 120], [240, 240], null],
  mount,
});
