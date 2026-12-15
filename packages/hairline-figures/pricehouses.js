/**
 * House price growth: four gabled houses, each on its own bar, the bars
 * standing as a chart on one base. The bar under the pointer rises with its
 * house and the others settle, less with distance. At rest the bars climb from
 * left to right and the tallest is bright. The slider is how far a bar rises.
 *
 * The pattern: a discrete choice (riffle's tween, staggered from the pointer);
 * the hit is by screen x, against the bars' rest centres, which never move.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, GAP = 30, H = [10, 22, 36, 52], FALL = [1, 0.3, 0.08, 0];
const yOf = (k) => (1.5 - k) * GAP;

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
  const C = Cam(45, 0.5, 2);
  fit(C, [[-19, 64, -4], [19, 64, -4], [19, -64, -4], [-13, -57, 94], [0, -45, 106]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-19, -64, 19, 64, 6, 1.6), -4, 0));
  const up = P(0, 0, 0)[1] - P(0, 0, 1)[1], bars = [];
  for (let k = N - 1; k >= 0; k--) {
    const grp = mk("g", {}, g), [ring, inner] = rings(-14, yOf(k) - 12.5, 14, yOf(k) + 12.5, 2, 1.2);
    const bar = solid(grp), hg = mk("g", {}, grp);
    const a = house(P, hg, front, 0, yOf(k), { hx: 9.5, hy: 8.5, h: 11, rh: 6.6, o: 2, t: 1.4, chimney: k % 2 ? [-4, -3, 1.7, 4] : null });
    a.fx(k % 2 ? 6 : 2, k % 2 ? 1.5 : -2.5, 0, 8);
    if (k % 2) a.fx(-1.5, -6, 4, 8);
    a.fy(-6.5, -1.5, 3.5, 7.5); a.fy(1.5, 6.5, 3.5, 7.5);
    a.roof();
    bars.push({ k, sx: P(0, yOf(k), 0)[0], ring, inner, bar, hg, tw: tween(H[k]), drawn: NaN });
  }

  function draw(b, h) {
    if (Math.abs(h - b.drawn) < 0.01) return;
    b.drawn = h;
    put(b.bar, prism(P, front, b.ring, b.inner, 0, h));
    b.hg.setAttribute("transform", `translate(0 ${(-h * up).toFixed(2)})`);
  }
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const b of bars) { draw(b, tval(b.tw, now)); if (!tdone(b.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const now = performance.now();
    for (const b of bars) {
      const d = over === null ? 0 : Math.abs(b.k - over);
      const h = over === null ? H[b.k] : H[b.k] * 0.55 + 4 + 42 * value * FALL[d];
      tset(b.tw, h, now, d * 50);
      b.bar.sil.classList.toggle("hi", b.k === (over ?? N - 1));
      if (b.k === over) read.textContent = "+" + Math.round(h / 2) + "%";
    }
    if (over === null) read.textContent = "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const near = bars.reduce((a, b) => (Math.abs(b.sx - p[0]) < Math.abs(a.sx - p[0]) ? b : a));
      over = Math.abs(near.sx - p[0]) > GAP * 1.6 ? null : near.k;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { value = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pricehouses",
  means: "Four houses on the bars of a price chart: the bar under the pointer rises with its house, its neighbours less.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 1.4],
  tour: [[140, 200], [185, 180], [270, 140], null],
  mount,
});
