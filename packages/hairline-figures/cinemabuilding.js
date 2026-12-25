/**
 * Cinema building: a streamlined picture house with rounded wings, a fluted
 * tower, a tall fin standing on its marquee, and a round ticket booth between
 * two sets of doors. The pointer along the front swings the doors open, the
 * pair under it widest, and the marquee's bulbs and the
 * fin's bands run with it. At rest the
 * doors stand barely ajar and the fin is bright. The slider is how wide they
 * swing.
 *
 * The pattern: a falloff along a fixed line, one spring per pair of doors; the
 * hit is the pointer's screen x along the resting front.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 100, F = 50, LEAF = 7.4, DH = 30, PAIRS = [12, 28, 57.2, 73.2], MZ = 35, REST = [10, 18, 14, 8];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[-7, -5, 0], [107, -5, 0], [107, 84, -4], [-7, 84, -4], [50, 46, 108]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), o = rrect(x0, y0, x1, y1, r, 12), i = rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(r - b, 0.2), 12);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (par, pts, cls = "sil", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, par);
  const lines = (par, list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);

  box(g, -7, -5, 107, 84, -4, 0, 7, 1.8);
  // the auditorium behind, then the streamlined front with its bands
  box(g, 8, 0, 92, 34, 0, 56, 2, 1.6);
  const r0 = rrect(0, 18, W, F, 13, 14);
  put(solid(g), prism(P, front, r0, rrect(1.6, 19.6, W - 1.6, F - 1.6, 11.4, 14), 0, 48));
  for (const z of [40, 43]) mk("path", { class: "nf lo", d: open(ringAt(P, run(r0, front), z)) }, g);
  // the stepped tower, fluted
  box(g, 26, 14, 74, 53, 30, 60, 3, 1.4);
  box(g, 33, 18, 67, 53, 60, 68, 3, 1.4);
  lines(g, [30, 34, 38, 42, 58, 62, 66, 70].map((x) => [[x, 53, 34], [x, 53, 57]]));

  // the lobby behind the doors: a dark opening with a stair going up
  for (const x of [11, 56.2]) {
    const x1 = x + 32.8;
    face(g, [[x, F, 0], [x1, F, 0], [x1, F, DH + 1], [x, F, DH + 1]], "", 0.6);
    lines(g, [4, 8, 12, 16, 20].map((z) => [[x + 3, F, z], [x1 - 1, F, z]]));
  }
  const pairs = PAIRS.map((x, k) => {
    const par = mk("g", {}, g);
    return { k, x, l: mk("path", { class: "" }, par), r: mk("path", { class: "" }, par), d: mk("path", { class: "nf lo" }, par), sp: spring(REST[k]), last: NaN };
  });
  function draw(o) {
    const a = o.sp.x * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const leaf = (hx, dir) => (t, z) => P(hx + dir * LEAF * t * c, F + 0.4 + LEAF * t * s, z);
    const q = [leaf(o.x, 1), leaf(o.x + 2 * LEAF, -1)];
    const quad = (f, t0, t1, z0, z1, r) => poly(fillet([f(t0, z0), f(t1, z0), f(t1, z1), f(t0, z1)], [r, r, r, r]));
    o.l.setAttribute("d", quad(q[0], 0, 1, 0.3, DH, 0.8));
    o.r.setAttribute("d", quad(q[1], 0, 1, 0.3, DH, 0.8));
    o.d.setAttribute("d", q.map((f) => poly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => f(0.5 + 0.3 * Math.cos(i * Math.PI / 8), 14 + 2.6 * Math.sin(i * Math.PI / 8)))) + seg(f(0.85, 6), f(0.85, 10))).join(""));
  }

  // the ticket booth, round, with a counter and glass
  const disc = (r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + 50, v: q.v + 62 }));
  const drum = (r, z0, z1) => put(solid(g), prism(P, front, disc(r), disc(r - 1), z0, z1));
  drum(7, 0, 11); drum(8, 11, 12.6);
  drum(6, 12.6, 24); drum(7.4, 24, 27.5);
  lines(g, [[-2, 5.6], [2, 5.6], [5.2, 3], [5.6, -2]].map(([a, b]) => [[50 + a, 62 + b, 13], [50 + a, 62 + b, 24]]));

  // the marquee over it all, its edge strung with bulbs, and the fin on top
  const mr = rrect(6, 49, 94, 72, 9, 14);
  const marquee = solid(g);
  put(marquee, prism(P, front, mr, rrect(7.6, 50.6, 92.4, 70.4, 7.4, 14), MZ, MZ + 8));
  const bulbs = [];
  for (let x = 14.8; x < 86; x += 4.2) bulbs.push([x, 72]);
  bulbs.push([90.4, 70.6], [93.4, 66.6]);
  for (let y = 62.4; y > 51; y -= 4.2) bulbs.push([94, y]);
  const dots = bulbs.map(([x, y]) => { const e = mk("circle", { class: "dot off", r: 1.7 }, g); place(e, P(x, y, MZ + 4)); return e; });
  const fin = solid(g), fr = rrect(47.5, 40, 52.5, 69, 2, 10);
  put(fin, prism(P, front, fr, rrect(48.5, 41, 51.5, 68, 1.2, 10), MZ + 8, 102));
  const neon = mk("path", { class: "nf" }, g);
  put(solid(g), prism(P, front, rrect(47.5, 46, 52.5, 63, 2, 10), rrect(48.5, 47, 51.5, 62, 1.2, 10), 102, 108));

  const chase = spring(2);
  let lastPhase = NaN, lastGlow = NaN, on = false;
  const B = register(stage, (dt) => {
    let m = false;
    for (const o of pairs) {
      if (stepS(o.sp, dt)) m = true;
      if (o.sp.x !== o.last) { o.last = o.sp.x; draw(o); }
    }
    if (stepS(chase, dt)) m = true;
    if (chase.x !== lastGlow) {
      lastGlow = chase.x;
      neon.setAttribute("d", Array.from({ length: 13 }, (_, i) => {
        const h = 4.5 + 6.5 * Math.abs(Math.cos((i - chase.x) * 0.42)), z = MZ + 12.5 + i * 4.2;
        return seg(P(52.5, 54.5 - h, z), P(52.5, 54.5 + h, z));
      }).join(""));
    }
    const ph = Math.round(chase.x);
    if (ph !== lastPhase) { lastPhase = ph; dots.forEach((e, i) => e.setAttribute("class", (((i - ph) % 3) + 3) % 3 === 0 ? "dot m" : "dot off")); }
    return m;
  });
  bag.add(B.unregister);
  const a = P(6, F, 12)[0], b = P(94, F, 12)[0];
  function aim(p) {
    on = !!p && p[0] > a - 30 && p[0] < b + 60 && p[1] > 16 && p[1] < 306;
    const x = on ? 6 + 88 * clamp((p[0] - a) / (b - a), 0, 1) : 0;
    let pick = -1, best = 1e9;
    pairs.forEach((o) => {
      const d = Math.abs(o.x + LEAF - x);
      if (on && d < best) { best = d; pick = o.k; }
      o.sp.t = on ? reach * (34 + 66 * Math.exp(-d * d / 700)) : REST[o.k];
    });
    for (const o of pairs) { o.l.classList.toggle("hi", o.k === pick); o.r.classList.toggle("hi", o.k === pick); }
    fin.sil.classList.toggle("hi", !on);
    chase.t = on ? 5 + x / 6 : 2;
    read.textContent = on ? Math.round(pairs[pick].sp.t) + "°" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "cinemabuilding",
  means: "An art deco cinema with a tall fin: the pointer swings its doors open, the nearest pair widest, as the marquee's bulbs run along.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.1],
  tour: [[143, 178], [225, 218], [245, 235], null],
  mount,
});
