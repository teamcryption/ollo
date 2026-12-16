/**
 * Project timeline: a planning board with five bars stepping down it, each
 * starting as the one before it ends, under a rail of week tabs, with
 * milestone flags on three of them. The bar in the pointer's row stretches or
 * shrinks to the pointer and the rows around it slip along, less with distance.
 * At rest the middle bar is bright. The slider is how far the slip carries.
 *
 * The pattern: a continuous reach with a falloff (a spring per bar); the hit is
 * on the board's fixed plane.
 */
const {
  Cam, clamp, facing, fillet, fit, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const S = 1.82, XL = 75, Y0 = -54, Y1 = 42, BH = 8, RW = 16, Z = 5;
const ROWS = [[-67, -24], [-46, 4], [-18, 26], [4, 52], [34, 70]].map(([a, b], i) => ({ a, b, y: -34 + i * RW }));
const FLAG = [1, 0, 1, 0, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-XL, Y1, 0], [XL, Y0, 0], [XL, Y1, 0], [-XL, Y0, 16], [-30, -34, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pr = (x0, y0, x1, y1, z0, z1, r, b = 1.2) => prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1);
  put(solid(g), pr(-XL, Y0, XL, Y1, 0, Z, 4, 1.8));
  // week columns, row lines' ends, and the rail of tabs along the far edge
  const cols = Array.from({ length: 7 }, (_, i) => -71 + i * 20.3);
  mk("path", { class: "nf lo", d: cols.slice(1).map((x) => seg(P(x - 0.7, -43, Z), P(x - 0.7, 39, Z))).join("") }, g);
  cols.forEach((x, i) => {
    put(solid(g), pr(x, -51.5, x + 18.9, -45, Z, Z + 5, 1.2, 1));
    for (let k = 0; k <= i % 3; k++) place(flatDot(g, C, 0.9, "dot off"), P(x + 4.5 + k * 4.5, -48.2, Z + 5));
  });
  const today = mk("path", { class: "nf dash" }, g);

  const bars = ROWS.map((r, i) => {
    const link = mk("path", { class: "nf" }, g), bar = solid(g), done = mk("path", { class: "nf lo" }, g);
    const f = FLAG[i] ? { pole: solid(g), cloth: mk("path", { class: "sil" }, g) } : null;
    const gem = f ? null : flatDot(g, C, 2.2, "dot m");
    return { ...r, link, bar, done, f, gem, sp: spring(r.b), last: NaN };
  });

  function draw() {
    bars.forEach((b, i) => {
      const e = b.sp.x;
      if (Math.abs(e - b.last) < 1e-3) return;
      b.last = e;
      const y0 = b.y - 5, y1 = b.y + 5, t = Z + BH;
      put(b.bar, pr(b.a, y0, e, y1, Z, t, 3, 1.3));
      b.done.setAttribute("d", open([P(b.a + 4, y1, Z + BH / 2), P(Math.max(b.a + 5, b.a + (e - b.a) * 0.6), y1, Z + BH / 2)]));
      const x = e - 5;
      if (b.f) {
        put(b.f.pole, prism(P, front, rings(x - 0.9, b.y - 0.9, x + 0.9, b.y + 0.9, 0.9, 0.3)[0], null, t, t + 27));
        b.f.cloth.setAttribute("d", poly(fillet([[x + 1, t + 26.5], [x + 17, t + 20.5], [x + 1, t + 13]].map(([u, z]) => P(u, b.y, z)), [1, 2, 1])));
      } else place(b.gem, P(x - 1, b.y, t));
    });
  }
  const B = register(stage, (dt) => { let m = false; for (const b of bars) m = stepS(b.sp, dt) || m; draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const k = over ? clamp(Math.round((over[1] - ROWS[0].y) / RW), 0, 4) : -1;
    const end = over ? clamp(over[0], ROWS[k].a + 14, 71) : 0, slip = over ? end - ROWS[k].b : 0;
    bars.forEach((b, i) => {
      const d = Math.abs(i - k);
      b.sp.t = over ? (d ? clamp(b.b + slip * value * [1, 0.6, 0.3, 0.12, 0][d], b.a + 14, 71) : end) : b.b;
      b.bar.sil.classList.toggle("hi", over ? i === k : i === 2);
    });
    today.setAttribute("d", over ? seg(P(end, -44, Z), P(end, 40, Z)) : "");
    read.textContent = over ? Math.round((end - ROWS[k].a) / 2) + " days" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], Z + BH); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { value = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "timeplanner",
  means: "A project timeline: the bar in the pointer's row stretches to it and the bars around it slip along, less with distance.",
  rules: [1, 3, 4, 8],
  range: [0.4, 1, 1.5],
  tour: [[290, 189], [326, 186], [241, 226], null],
  mount,
});
