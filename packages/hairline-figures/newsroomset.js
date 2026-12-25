/**
 * Weather studio: a curved weather screen on a studio floor, a sun and a
 * cloud on it, the presenter beside it and a camera on its tripod in front.
 * The pointer slides the cloud along the screen; over the sun it covers it
 * and the read-out drops. At rest the cloud sits half off the sun, the sun
 * bright.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, seg, poly, fillet, clamp, lerp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 44, ZB = 3, ZT = 46, SUN = 16, CREST = -24;
const yc = (x) => -30 - 7 * (1 - (x / W) ** 2);
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const arc = (cx, cz, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
const CLOUD = [...arc(-9, 3, 6, 200, 80), ...arc(0, 6, 8, 150, 25), ...arc(9, 2, 6, 100, -30), [11, -4], [-11, -4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-W - 4, -40, 0], [W + 4, -40, 0], [W + 4, 36, 0], [-W - 4, 36, 0], [-W, -34, ZT], [W, -34, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const on = (x, z, dy = 1.6) => P(x, yc(x) + dy, z);

  const [fo, fi] = rings(-W - 4, -42, W + 4, 36, 8, 1.6);
  put(solid(g), prism(P, front, fo, fi, 0, ZB));
  // the screen: six panels round the curve, a foot under it
  for (let k = 0; k < 6; k++) {
    const x0 = -W + k * (2 * W / 6), x1 = x0 + 2 * W / 6, xm = (x0 + x1) / 2, a = Math.atan2(yc(x1) - yc(x0), x1 - x0), hw = (x1 - x0) / 2 / Math.cos(a) + 0.3;
    const [o, i] = rings(-hw, -1.2, hw, 1.2, 0.8, 0.4);
    put(solid(g), prism(P, front, turn(o, a, xm, yc(xm)), turn(i, a, xm, yc(xm)), ZB + 2, ZT));
  }
  // the sun: a disc with short rays, on the screen's face
  const sun = mk("g", {}, g), sunSil = mk("path", { class: "sil" }, sun);
  const disc = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; disc.push(on(SUN + 8 * Math.cos(a), 31 + 8 * Math.sin(a))); }
  sunSil.setAttribute("d", poly(disc));
  let rays = "";
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; rays += seg(on(SUN + 10.5 * Math.cos(a), 31 + 10.5 * Math.sin(a)), on(SUN + 13.5 * Math.cos(a), 31 + 13.5 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: rays }, sun);
  const cloud = mk("path", { class: "sil" }, g), smooth = fillet(CLOUD, CLOUD.map(() => 1.2), 3);
  // the presenter, standing to the screen's left, one arm out to it
  const px = -22, py = -12;
  put(solid(g), prism(P, front, circ(3, 16).map((q) => ({ ...q, u: q.u + px, v: q.v + py })), null, ZB, ZB + 14));
  const [to, ti] = rings(px - 4, py - 4, px + 4, py + 4, 3, 0.8);
  put(solid(g), prism(P, front, to, ti, ZB + 14, ZB + 26));
  put(solid(g), prism(P, front, circ(3.2, 18).map((q) => ({ ...q, u: q.u + px, v: q.v + py })), null, ZB + 27, ZB + 33));
  mk("path", { class: "nf sil", d: seg(P(px + 3, py - 2, ZB + 24), P(px + 9, py - 8, ZB + 30)) }, g);
  // the camera on its tripod, aimed at the screen
  const cx = 26, cy = 20, cz = 26;
  mk("path", { class: "nf sil", d: [[-7, 4], [5, 6], [3, -7]].map(([dx, dy]) => seg(P(cx, cy, cz - 2), P(cx + dx, cy + dy, ZB))).join("") }, g);
  const [lo, li] = rings(cx - 11, cy - 11, cx - 5, cy - 5, 2.6, 0.8);
  put(solid(g), prism(P, front, lo, li, cz + 2, cz + 8));
  put(solid(g), prism(P, front, turn(rings(-9, -5, 9, 5, 2.5, 1)[0], Math.PI / 4, cx, cy), turn(rings(-9, -5, 9, 5, 2.5, 1)[1], Math.PI / 4, cx, cy), cz, cz + 10));

  const X = spring(CREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(X.x - drawn) < 0.01) return;
    drawn = X.x;
    cloud.setAttribute("d", poly(smooth.map(([u, v]) => on(X.x + u * 1.5, 26 + v * 1.5, 3.2))));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(X, dt); draw(); return m; });
  bag.add(B.unregister);

  const sxA = on(-W + 18, 27)[0], sxB = on(W - 18, 27)[0], top = P(-W, -34, ZT)[1], bot = P(W, 36, 0)[1];
  function set(active, x) {
    X.t = x;
    cloud.classList.toggle("hi", active);
    sunSil.classList.toggle("hi", !active);
    read.textContent = active ? Math.round(14 + clamp(Math.abs(x - SUN) / 2.4, 0, 12)) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      if (p[1] < top - 10 || p[1] > bot + 10) return set(false, CREST);
      set(true, lerp(-W + 18, W - 18, clamp((p[0] - sxA) / (sxB - sxA), 0, 1)));
    },
    leave: () => set(false, CREST),
  }));
  bag.add(() => svg.replaceChildren());
  set(false, CREST);
  return { set: (v) => { X.k = 100 * v; X.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "newsroomset",
  means: "A weather studio with a curved screen, presenter and camera: the cloud slides along the screen to the pointer, over the sun.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[205, 118], [240, 130], [273, 143], null],
  mount,
});
