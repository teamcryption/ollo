/**
 * Home insurance: a gabled house in the middle of a round base, and a tall
 * curved shield that stands on its point in a track round the house. The
 * shield swings round to stand between the house and the pointer. At rest it
 * guards the front corner on the right. The slider is how quickly it follows
 * (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the base's plane, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 60, RS = 50, REST = rad(-8), HALF = 0.52, ZT = 52;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
// the shield's outline, as [share of the half width, height]: a dipped top, straight shoulders, sides closing on a point
const side = [[1, 0.97], [1.01, 0.8], ...Array.from({ length: 14 }, (_, i) => { const s = 1 - i / 14; return [(1 - (1 - s) ** 1.9) ** 0.85, 0.64 * s]; })];
const OUT = [[0, 1.05], [0.3, 1.01], [0.65, 0.975], ...side, [0, 0], ...side.slice().reverse().map(([u, z]) => [-u, z]), [-0.65, 0.975], [-0.3, 1.01]];

/** A gabled house: ridge along x, its door in the gable that faces +x. hx, hy half sizes; h wall, rh roof, o eaves. */
function house(P, parent, front, cx, cy, { hx, hy, h, rh, o, t, chimney }) {
  const p = (x, y, z) => P(cx + x, cy + y, z), path = (cls, d) => mk("path", { class: cls, d }, parent);
  const pent = (x) => [[x, -hy, 0], [x, hy, 0], [x, hy, h], [x, 0, h + rh], [x, -hy, h]].map((q) => p(...q));
  path("sil", poly(hull(pent(-hx).concat(pent(hx)))));
  const pane = (pts, r, cls) => path(cls, poly(fillet(pts, pts.map(() => r))));
  const fx = (y0, y1, z0, z1, cls = "") => pane([p(hx, y0, z0), p(hx, y1, z0), p(hx, y1, z1), p(hx, y0, z1)], 1, cls);
  const fy = (x0, x1, z0, z1, cls = "") => pane([p(x0, hy, z0), p(x1, hy, z0), p(x1, hy, z1), p(x0, hy, z1)], 1, cls);
  const ze = h - (o * rh) / hy, zr = h + rh, x0 = -hx - o, x1 = hx + o;
  const slope = (s) => {
    const q = (x, e, z) => p(x, e ? s * (hy + o) : 0, (e ? ze : zr) + z), c = [];
    for (const z of [0, t]) c.push(q(x0, 0, z), q(x1, 0, z), q(x1, 1, z), q(x0, 1, z));
    path("sil", poly(hull(c)));
    path("nf lo", open(s > 0 ? [q(x0, 1, t), q(x1, 1, t), q(x1, 0, t)] : [q(x1, 1, t), q(x1, 0, t)]));
  };
  const roof = () => {
    slope(-1);
    if (chimney) {
      const [a, b, w, top] = chimney, [r, i] = rings(cx + a - w, cy + b - w, cx + a + w, cy + b + w, 0.8, 0.6);
      put(solid(parent), prism(P, front, r, i, zr - (Math.abs(b) * rh) / hy, zr + top));
    }
    slope(1);
  };
  return { fx, fy, roof, p, path };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-43, 43, -5], [43, -43, -5], [43, 43, -5], [-36, -36, ZT + 4], [0, 0, 54]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB, 80), circ(RB - 2, 80), -5, 0));
  for (const r of [RS + 3.5, RS - 3.5]) mk("path", { class: "nf lo", d: poly(circ(r, 80).map((q) => P(q.u, q.v, 0))) }, g);
  const hg = mk("g", {}, g);
  put(solid(hg), prism(P, front, ...rings(-27, -23, 30, 23, 4, 1.2), 0, 1.6));
  const a = house(P, hg, front, 0, 0, { hx: 22, hy: 18, h: 25, rh: 14, o: 3.5, t: 2.4, chimney: [-10, -6, 3, 8] });
  a.fx(4, -4, 1.6, 17); a.fx(13.5, 7.5, 9, 17); a.fx(-7.5, -13.5, 9, 17); a.fx(2.6, -2.6, 23, 29);
  for (const x of [-11, 10]) { a.fy(x - 5.5, x + 5.5, 8, 18); a.path("nf lo", open([a.p(x, 18, 8), a.p(x, 18, 18)])); }
  a.roof();

  const sg = mk("g", {}, g), faces = [mk("path", { class: "sil" }, sg), mk("path", { class: "sil" }, sg)];
  const inset = mk("path", { class: "nf lo" }, sg), spine = mk("path", { class: "nf lo" }, sg);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, near = null, over = false;

  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const f = Math.cos(t) + Math.sin(t) > 0;
    const at = (R, u, z) => P(R * Math.cos(t + u * HALF), R * Math.sin(t + u * HALF), z * ZT);
    const sheet = (R, k) => poly(OUT.map(([u, z]) => at(R, u * k, 0.54 + (z - 0.54) * k)));
    const Rn = f ? RS + 2 : RS - 2, Rf = f ? RS - 2 : RS + 2;
    faces[0].setAttribute("d", sheet(Rf, 1));
    faces[1].setAttribute("d", sheet(Rn, 1));
    inset.setAttribute("d", sheet(Rn, 0.84));
    spine.setAttribute("d", f ? open([at(Rn, 0, 0.97), at(Rn, 0, 0.1)]) : "");
    if (f !== near) { near = f; if (f) hg.after(sg); else hg.before(sg); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(t) {
    sp.t = sp.t + wrap(t - sp.t);
    read.textContent = over ? ((Math.round(t * 180 / Math.PI) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = true;
      aim(Math.hypot(x, y) < 4 ? sp.t : Math.atan2(y, x));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  faces[1].classList.add("hi");
  draw();
  aim(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "houseshield",
  means: "A house with a curved shield on a track round it: the shield swings round to stand between the house and the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 230], [290, 130], [290, 230], null],
  mount,
});
