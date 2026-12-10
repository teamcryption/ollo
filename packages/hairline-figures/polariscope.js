/**
 * Polariscope: a base with a lower filter, a cut gem lying on it, and an
 * upper filter held over it on a post. The upper filter turns to point its
 * axis at the pointer; as it turns the gem goes light and dark, and the
 * bright stroke moves between the lit gem and the filter. At rest the filter
 * stands at 30°, the gem lit. The slider is how quickly the filter follows.
 *
 * The pattern: a continuous aim on an angle (spotlights); the hit is on the ground.
 */
const {
  Cam, circ, rrect, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FR = 24, TZ = 46, REST = Math.PI / 6;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-34, -34, 0], [34, 34, 0], [34, -34, 0], [-34, 34, 0], [-FR - 8, -FR - 8, TZ + 8], [FR + 8, FR + 8, TZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-34, -34, 34, 34, 6, 2);
  put(solid(g), prism(P, front, bo, bi, 0, 10));
  put(solid(g), prism(P, front, disc(0, 0, FR), disc(0, 0, FR - 2.5), 10, 13));
  // the gem: pavilion point, girdle and table, hulled
  const gem = mk("path", { class: "sil" }, g);
  gem.setAttribute("d", poly(hull([P(0, 0, 13.5)].concat(ringAt(P, disc(0, 0, 11, 16), 21), ringAt(P, disc(0, 0, 6.5, 16), 26)))));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, 6.5, 16), 26)) }, g);
  put(solid(g), prism(P, front, disc(-27, -27, 3, 20), disc(-27, -27, 2, 20), 10, TZ + 3));
  mk("path", { class: "nf sil", d: seg(P(-27, -27, TZ + 1.5), P(-FR * 0.68, -FR * 0.68, TZ + 1.5)) }, g);
  const lever = solid(g), top = solid(g);
  const LV = rrect(FR - 6, -3.2, FR + 11, 3.2, 3, 4), LI = rrect(FR - 5, -2.2, FR + 10, 2.2, 2, 4);
  put(top, prism(P, front, disc(0, 0, FR), disc(0, 0, FR - 2.5), TZ, TZ + 3));
  const axis = mk("path", { class: "nf lo" }, g), tab = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const r = FR - 4, z = TZ + 3, c = Math.cos(a), s = Math.sin(a);
    axis.setAttribute("d", seg(P(-r * c, -r * s, z), P(r * c, r * s, z)));
    const rot = (rg) => rg.map((q) => ({ ...q, u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(lever, prism(P, front, rot(LV), rot(LI), TZ + 0.5, TZ + 2.5));
    put(tab, prism(P, front, disc((FR + 7) * c, (FR + 7) * s, 2.4, 16), disc((FR + 7) * c, (FR + 7) * s, 1.4, 16), TZ + 2.5, TZ + 7));
    const lit = Math.abs(Math.sin(2 * a)) > 0.5;
    gem.classList.toggle("hi", lit);
    top.sil.classList.toggle("hi", !lit);
    let deg = Math.round((a * 180) / Math.PI) % 180;
    if (deg < 0) deg += 180;
    if (over) read.textContent = deg + "°";
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    over = t != null;
    const tt = over ? t : REST;
    sp.t = tt + 2 * Math.PI * Math.round((sp.x - tt) / (2 * Math.PI));
    if (!over) read.textContent = "rest";
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.hypot(x, y) > 95 || Math.hypot(x, y) < 3 ? null : Math.atan2(y, x));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "polariscope",
  means: "A gem between two filters: the upper filter turns its axis toward the pointer, and the gem blinks light and dark.",
  rules: [1, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 276], [175, 265], [87, 219], null],
  mount,
});
