/**
 * Teardrop trailer: a small camper shell, tall rounded nose sloping to the
 * tail, a side door with a round window, a fendered wheel and an A-frame
 * hitch. The rear galley hatch is hinged at the roof: the nearer the pointer
 * comes to the tail, the higher it lifts, showing the galley shelves. At rest
 * the hatch is just ajar and its handle is the bright mark. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous lift (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, rad, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 20, TH = 64, REST = 12, MAXA = 100;
const RND = (pts, r) => fillet(pts, pts.map(() => r), 3);
const box = (x0, z0, x1, z1, r) => RND([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], r);
const ring = (cx, cz, R, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cx + R * Math.cos(t), cz + R * Math.sin(t)]; });
const inset = (pr, b) => {
  const xs = pr.map((p) => p[0]), zs = pr.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const fx = Math.max(0, 1 - (2 * b) / (x1 - x0)), fz = Math.max(0, 1 - (2 * b) / (z1 - z0));
  return pr.map(([x, z]) => [cx + (x - cx) * fx, cz + (z - cz) * fz]);
};
const slab = (T, pr, y0, y1, b = 1.2) => ({
  sil: poly(hull(pr.map(([x, z]) => T(x, y0, z)).concat(pr.map(([x, z]) => T(x, y1, z))))),
  crease: poly(inset(pr, b).map(([x, z]) => T(x, y1, z))),
});
// the shell's side outline: a round nose and a quarter ellipse falling to the tail
const ell = (deg) => [-22 + 62 * Math.cos(rad(deg)), 10 + 40 * Math.sin(rad(deg))];
const NOSE = Array.from({ length: 13 }, (_, i) => { const a = rad(90 + i * 15); return [-22 + 20 * Math.cos(a), 30 + 20 * Math.sin(a)]; });
const TAIL = [36, 10], H = ell(TH);
const arc = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => ell(a0 + ((a1 - a0) * i) / n));
const BODY = NOSE.concat([TAIL], arc(TH, 90, 6).slice(0, -1));
const HATCH = [TAIL].concat(arc(9, TH, 10));
const turn = (pr, a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return pr.map(([x, z]) => [H[0] + (x - H[0]) * c - (z - H[1]) * s, H[1] + (x - H[0]) * s + (z - H[1]) * c]); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const ext = [[-72, 0, 0], [-22, -W, 50], [-22, W, 50], [36, W, 0], [0, 25, 0]];
  for (const a of [0, MAXA]) for (const [x, z] of turn(HATCH, a)) ext.push([x, -W, z], [x, W, z]);
  fit(C, ext, 200, 170);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // hitch and jockey wheel, then the far wheel, all behind the shell
  mk("path", { class: "nf sil", d: seg(P(-36, -14, 10), P(-66, 0, 9)) + seg(P(-36, 14, 10), P(-66, 0, 9)) + seg(P(-56, 0, 9), P(-56, 0, 4)) }, g);
  put(solid(g), slab(P, box(-71, 7, -63, 11, 1.5), -2, 2));
  put(solid(g), slab(P, ring(-56, 3, 3, 16), -1.2, 1.2, 0.8));
  put(solid(g), slab(P, ring(0, 9, 9), -24, -21, 2.2));
  // the shell, its galley face and the side door
  put(solid(g), slab(P, BODY, -W, W, 1.6));
  const gal = [0.35, 0.65].map((t) => [TAIL[0] + (H[0] - TAIL[0]) * t, TAIL[1] + (H[1] - TAIL[1]) * t]);
  mk("path", { class: "nf lo", d: gal.map(([x, z]) => seg(P(x, -W + 2, z), P(x, W - 2, z))).join("") + seg(P(gal[0][0], 0, gal[0][1]), P(TAIL[0], 0, TAIL[1])) }, g);
  mk("path", { class: "nf lo", d: poly(box(-36, 14, -16, 40, 4).map(([x, z]) => P(x, W, z))) + poly(ring(-26, 32, 4, 16).map(([x, z]) => P(x, W, z))) }, g);
  // the near wheel under its fender
  put(solid(g), slab(P, ring(0, 9, 9), 21, 24, 2.2));
  const fender = Array.from({ length: 11 }, (_, i) => { const a = rad(i * 18); return [12 * Math.cos(a), 10 + 11 * Math.sin(a)]; });
  put(solid(g), slab(P, fender, 19, 25, 1.4));
  // the hatch, hinged at the roof
  const hs = solid(g), lip = mk("path", { class: "nf lo" }, g);
  const dot = mk("circle", { r: 2.4, class: "dot" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-3) return;
    drawn = a;
    const pr = turn(HATCH, a);
    const T = (x, y, z) => P(x, y, z);
    hs.sil.setAttribute("d", poly(hull(pr.map(([x, z]) => T(x, -W, z)).concat(pr.map(([x, z]) => T(x, W, z))))));
    hs.cr.setAttribute("d", open(inset(pr, 1.4).slice(1).map(([x, z]) => T(x, W - 1, z))));
    lip.setAttribute("d", seg(T(pr[0][0], -W, pr[0][1]), T(pr[0][0], W, pr[0][1])));
    const [hx, hz] = turn([[33, 13]], a)[0];
    place(dot, T(hx, 0, hz));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const t = over ? clamp((over[0] + 24) * 1.5, 0, MAXA) : REST;
    sp.t = t;
    hs.sil.classList.toggle("hi", !!over);
    dot.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round(t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -80 || x > 90 || Math.abs(y) > 60 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "teardrop",
  means: "A teardrop trailer: the rear galley hatch lifts on its roof hinge as the pointer nears the tail; the read-out gives its angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 190], [240, 250], [279, 265], null],
  mount,
});
