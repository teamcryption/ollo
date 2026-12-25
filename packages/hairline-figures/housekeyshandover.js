/**
 * House keys: a front door in its gabled porch, a step and a doormat before
 * it, and an outsize key in the lock with a house-shaped fob on its ring. The
 * nearer the pointer comes to the lock the further the key turns, on a
 * spring; the ring and the fob swing with it and the door comes ajar. At rest
 * the key has only started to turn, its fob bright. The slider is how far the
 * key may turn.
 *
 * The pattern: a continuous lift (terrain's spring, on one angle); the hit is
 * the pointer's distance on screen from the lock's rest place.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const G = 5, HW = 46, DW = 25, DH = 92, EV = 84, RZ = 128, REST = 14, LU = 15, LZ = 58;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.56);
  fit(C, [[-HW - 8, -14, 0], [HW + 8, -14, 0], [HW + 8, 72, 0], [-HW - 8, 72, 0], [0, 0, G + RZ + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf", to = g) => mk("path", { class: cls, d }, to);
  const round = (pts, r) => { const h = hull(pts); return poly(fillet(h, h.map(() => r), 3)); };
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1.2) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const f = (pts, y) => pts.map(([x, z]) => P(x, y, G + z));

  box(-HW - 8, -14, HW + 8, 72, 0, G, 8, 2);
  // the gable wall, its roof's edge, a round window
  const wall = [[-HW, 0], [HW, 0], [HW, EV], [0, RZ - 4], [-HW, EV]];
  line(round([...f(wall, -8), ...f(wall, 0)], 1.4), "sil");
  line(open(f([[HW - 0.2, 0], [HW - 0.2, EV - 2]], 0)), "nf lo");
  const k = (RZ - 4 - EV) / HW, o = 7, roof = [[-HW - o, EV - o * k], [0, RZ - 4], [HW + o, EV - o * k]];
  const up = roof.map(([x, z]) => [x, z + 6]);
  line(poly(fillet([...f(up.slice(1), -12), ...f(up.slice(1), 6).reverse()], [1, 1, 1, 1], 3)), "sil");
  line(poly(fillet([...f(up, 6), ...f(roof, 6).reverse()], [1, 1, 1, 1, 1, 1], 3)), "sil");
  const rim = (r) => poly(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return P(r * Math.cos(a), 0, G + 106 + r * Math.sin(a)); }));
  line(rim(7), ""); line(rim(5), "nf lo");
  // the doorway: a frame on the wall, the dark gap, then the door hung on its left side
  const rect = (x0, x1, z0, z1, y) => poly(f([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y));
  line(round([...f([[-DW - 5, 0], [DW + 5, 0], [DW + 5, DH + 3], [-DW - 5, DH + 3]], 0), ...f([[-DW - 5, 0], [DW + 5, 0], [DW + 5, DH + 3], [-DW - 5, DH + 3]], 2)], 1.2), "sil");
  line(rect(-DW, DW, 3, DH, 2), "");
  const leaf = line("", "sil"), panels = line("", "nf lo");
  box(-DW - 9, 2, DW + 9, 16, G, G + 4, 1.5, 1.2);
  box(-27, 26, 27, 58, G, G + 1.8, 3, 2.4);
  line([-18, -9, 0, 9, 18].map((x) => seg(P(x, 32, G + 1.8), P(x, 52, G + 1.8))).join(""), "nf lo");
  // a potted bush beside the door
  const [bx, by] = P(38, 14, G), q = C.S, bush = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [bx + Math.cos(a) * 10 * q, by - (23 + Math.sin(a) * 12) * q]; });
  box(32, 8, 44, 20, G, G + 12, 3, 1.4);
  line(poly(bush), "sil");
  line(open(bush.slice(2, 8).map(([x, y]) => [bx + (x - bx) * 0.7, by - 23 * q + (y - by + 23 * q) * 0.7])), "nf lo");

  // the key: the lock's plate, shaft and bow, then its ring and the fob
  const plate = line("", ""), shaft = line("", "sil"), bowT = line("", "sil"), bowF = line("", ""), eye = line("", "");
  const ringB = line("", "nf"), ringF = line("", "nf sil");
  const fobS = line("", "sil"), fobF = line("", "nf"), fobM = line("", "nf lo");

  function draw(t) {
    const a = (t * Math.PI) / 180, th = (t / 90) * 0.2, c = Math.cos(th), s = Math.sin(th);
    // a point on the door: u from the hinge side, d out from its face
    const D = (u, d, z) => { const w = u + DW; return P(-DW + w * c + d * s, 2 - w * s + d * c, G + z); };
    const R = (u0, u1, z0, z1, d = 0) => [D(u0, d, z0), D(u1, d, z0), D(u1, d, z1), D(u0, d, z1)];
    leaf.setAttribute("d", poly(R(-DW, DW, 3, DH)));
    panels.setAttribute("d", [[-19, -3, 62, 84], [3, 19, 72, 84], [-19, -3, 12, 52], [3, 19, 12, 40]].map(([u0, u1, z0, z1]) => poly(fillet(R(u0, u1, z0, z1), [2, 2, 2, 2], 3))).join(""));
    plate.setAttribute("d", poly(fillet(R(LU - 5.5, LU + 5.5, LZ - 11, LZ + 9), [4, 4, 4, 4], 4)));
    // on the key: e along the shaft, r across the bow's plate, n through it
    const ca = Math.cos(a), sa = Math.sin(a), K = (e, r, n) => D(LU + r * sa + n * ca, e, LZ + r * ca - n * sa);
    const tube = [];
    for (const e of [0, 20]) for (let i = 0; i < 12; i++) { const b = (i / 12) * Math.PI * 2; tube.push(K(e, 2.6 * Math.cos(b), 2.6 * Math.sin(b))); }
    shaft.setAttribute("d", poly(hull(tube)));
    const disc = (r, n, m = 44) => Array.from({ length: m }, (_, i) => { const b = (i / m) * Math.PI * 2; return K(32 + r * Math.cos(b), r * 1.12 * Math.sin(b), n); });
    bowT.setAttribute("d", poly(hull([...disc(14, -2), ...disc(14, 2)])));
    bowF.setAttribute("d", poly(disc(12.4, 2)));
    eye.setAttribute("d", poly(disc(6.5, 2)));
    // the ring hangs from the bow's outer edge, the fob from the ring; both lean as the key turns
    const lean = Math.sin(a * 2) * 0.16 + (t / 90) * 0.1, h = K(41.5, 0, 0);
    const hang = (x, y) => [h[0] + x * Math.cos(lean) - y * Math.sin(lean), h[1] + x * Math.sin(lean) + y * Math.cos(lean)];
    const loop = (i0, i1) => Array.from({ length: i1 - i0 + 1 }, (_, i) => { const b = ((i + i0) / 40) * Math.PI * 2; return hang(Math.sin(b) * 9, 13 - Math.cos(b) * 15); });
    ringB.setAttribute("d", open(loop(0, 20)));
    ringF.setAttribute("d", open(loop(0, 40)));
    // the fob: a thick little house, seen on the same slant as the door
    const H = [[0, 24], [17, 40], [13.5, 41], [13.5, 66], [-13.5, 66], [-13.5, 41], [-17, 40]];
    const pt = (n) => H.map(([x, y]) => hang(x + n, y + x * 0.5 - n * 0.5));
    const A = pt(0), Z = pt(6);
    fobS.setAttribute("d", poly(fillet(hull([...A, ...Z]), hull([...A, ...Z]).map(() => 1.6), 3)));
    fobF.setAttribute("d", poly(fillet(A, A.map(() => 1.6), 3)));
    const w = (x0, x1, y0, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => hang(x, y + x * 0.5)));
    fobM.setAttribute("d", w(-8, -1, 51, 66) + w(3, 10, 49, 57) + poly(Array.from({ length: 16 }, (_, i) => { const b = (i / 16) * Math.PI * 2; return hang(2.4 * Math.cos(b), 32 + 2.4 * Math.sin(b)); })));
  }

  const sp = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (!(Math.abs(sp.x - last) <= 0.02)) { last = sp.x; draw(sp.x); }
    return m;
  });
  bag.add(B.unregister);

  const lock = P(LU, 24, G + LZ);
  let over = null;
  function retarget() {
    sp.t = over ? max * clamp(1.15 - Math.hypot(over[0] - lock[0], over[1] - lock[1]) / 150, 0.1, 1) : REST;
    for (const el of [shaft, bowT]) el.classList.toggle("hi", !!over);
    for (const el of [fobS, ringF]) el.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = p; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "housekeyshandover",
  means: "A key with a house fob in a front door: the nearer the pointer comes to the lock, the further the key turns and the door opens.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 90],
  tour: [[120, 250], [180, 190], [250, 200], null],
  mount,
});
