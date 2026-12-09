/**
 * Phin filter: a Vietnamese drip filter sitting on a glass, its wide brim
 * plate across the rim, the round chamber on top and the press disc with its
 * little post. The pointer's place, high to low over the glass, settles the
 * press: the disc sinks onto the grounds, drops fall from the plate and the
 * coffee line climbs the glass. At rest the press sits high and is bright.
 * The slider is the glass's fill.
 *
 * The pattern: one object answering the pointer with one continuous gesture.
 */
const {
  Cam, clamp, fit, hull, mk, open, poly, proj, spring, stepS, unproj,
  disposer, place, pointer, register, solid,
} = HL;

const ring = (cx, cy, r, z, n = 32, a0 = 0, a1 = Math.PI * 2) => {
  const o = [], full = a1 - a0 > 6.28;
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (full ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); }
  return o;
};
const lathe = (prof, z0 = 0) => prof.flatMap(([r, z]) => ring(0, 0, r, z + z0));
const half = (r, z) => ring(0, 0, r, z, 18, -Math.PI / 4, (3 * Math.PI) / 4);
const GT = 26, REST = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fill = value;
  const C = Cam(45, 0.5, 5.4);
  fit(C, lathe([[16, 0], [16, GT + 22]]), 200, 162);
  const P = proj(C), pp = (pts) => pts.map((p) => P(...p));
  const g = mk("g", {}, svg);
  const glass = solid(g);
  glass.sil.setAttribute("d", poly(hull(pp(lathe([[8, 0], [9, 1], [10.5, GT]])))));
  glass.cr.setAttribute("d", open(pp(half(8.4, 1.5))));
  const level = mk("path", { class: "nf lo" }, g);
  const drops = [0, 1, 2].map(() => mk("circle", { class: "dot off", r: 1.2 }, g));
  const plate = solid(g), cham = solid(g), press = solid(g), post = solid(g);
  plate.sil.setAttribute("d", poly(hull(pp(lathe([[15, 0], [15, 1.4]], GT)))));
  plate.cr.setAttribute("d", open(pp(half(14, GT + 1.4))));
  cham.sil.setAttribute("d", poly(hull(pp(lathe([[8.5, 0], [8.8, 13]], GT + 1.4)))));
  cham.cr.setAttribute("d", poly(pp(ring(0, 0, 7.6, GT + 14.4))));
  const sp = spring(REST);
  let last = NaN;

  function draw(p) {
    if (p === last) return;
    last = p;
    const t = p / 100, zp = GT + 19 - 4.4 * t;
    press.sil.setAttribute("d", poly(hull(pp(lathe([[6.8, 0], [6.8, 1.1]], zp)))));
    post.sil.setAttribute("d", poly(hull(pp(lathe([[1.1, 1.1], [1.1, 5], [2, 5.6], [0.6, 6.8]], zp)))));
    const lz = 2 + t * (fill / 100) * (GT - 7);
    level.setAttribute("d", open(pp(half(8.1 + (2.4 * lz) / GT, lz))));
    drops.forEach((d, i) => {
      const z = GT - 3 - ((i * 7 + t * 20) % (GT - 4 - lz));
      place(d, P(0, 0, z));
      d.setAttribute("r", t > 0.2 && z > lz + 1 ? 1.2 : 0);
    });
  }

  const R = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(R.unregister);

  let act = null;
  function aim(pt) {
    let t = null;
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], GT);
      if (Math.abs(x - y) < 36 && x + y > -60 && x + y < 50) t = clamp((x + y + 40) / 70, 0, 1) * 100;
    }
    sp.t = t === null ? REST : t;
    const a = t !== null;
    if (a !== act) { act = a; press.sil.classList.toggle("hi", !a); level.setAttribute("class", a ? "nf hi" : "nf lo"); }
    read.textContent = a ? Math.round((t / 100) * (fill / 100) * 180) + " ml" : "rest";
    R.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fill = v; last = NaN; R.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "phinfilter",
  means: "A phin drip filter on a glass: the pointer settles the press disc, drops fall and the coffee line climbs the glass.",
  rules: [1, 3, 5, 8],
  range: [40, 80, 100],
  tour: [[200, 107], [200, 164], [200, 198], null],
  mount,
});
