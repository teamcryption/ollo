/**
 * Sampan: a flat-bottomed boat on a strip of water, an arched woven canopy
 * amidships and a long sculling oar over the stern. The pointer is the
 * boatman's push: where it stands across the boat sets the oar's swing, on a
 * spring, side to side. At rest the oar trails a little off the centreline
 * and the canopy is bright. The slider is how far the oar swings.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle), picked on the water plane.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = (c, A, B, N, u, v, w) => [0, 1, 2].map((j) => c[j] + A[j] * u + B[j] * v + N[j] * w);
function slab(P, c, A, B, N, ha, hb, ht, r, e) {
  const o = rrect(-ha, -hb, ha, hb, r, 4), i = rrect(-ha + e, -hb + e, ha - e, hb - e, Math.max(0.3, r - e), 4), pts = [];
  for (const s of [-ht, ht]) for (const q of o) pts.push(P(...V(c, A, B, N, q.u, q.v, s)));
  return { sil: poly(hull(pts)), crease: poly(i.map((q) => P(...V(c, A, B, N, q.u, q.v, ht)))) };
}
const LX = 52, LY = 15, HZ = 10, PIV = [-46, 0, HZ + 4], OAR = 50, REST = 14, MAX = 34;
const outline = (sx, sy, z, lift) => Array.from({ length: 48 }, (_, i) => {
  const t = (i / 48) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
  return [LX * sx * c, LY * sy * Math.sign(s) * Math.pow(Math.abs(s), 0.6), z + lift * Math.pow(Math.abs(c), 6)];
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-92, -40, -4], [70, 40, -4], [70, -40, -4], [-92, 40, -4], [0, 0, HZ + 28], [-60, 0, HZ + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [wo, wi] = rings(-92, -40, 70, 40, 10, 2);
  put(solid(g), prism(P, front, wo, wi, -4, 0));
  for (const [x0, x1, y] of [[-20, 10, 30], [20, 50, -28], [-80, -60, 22]]) mk("path", { d: "M" + P(x0, y, 0) + "L" + P(x1, y, 0), class: "nf lo" }, g);
  const boat = solid(g);
  const bottom = outline(0.82, 0.6, 0, 0), top = outline(1, 1, HZ, 5);
  put(boat, { sil: poly(hull(bottom.concat(top).map((q) => P(...q)))), crease: poly(outline(0.9, 0.78, HZ, 4.5).map((q) => P(...q))) });
  const blade = solid(g), shaft = solid(g);
  const can = solid(g), arch = (x) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return P(x, 13 * Math.cos(a), HZ + 13 * Math.sin(a)); });
  put(can, { sil: poly(hull(arch(-14).concat(arch(16)))), crease: open(arch(13)) });
  const ang = spring(REST);
  let last = NaN;

  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    const a = rad(ang.x), p = rad(-14), h = [-Math.cos(a), Math.sin(a), 0];
    const A = [h[0] * Math.cos(p), h[1] * Math.cos(p), Math.sin(p)], B = [-h[1], h[0], 0];
    const N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
    const at = (d) => V(PIV, A, B, N, d, 0, 0);
    put(shaft, slab(P, at(OAR / 2 - 12), A, B, N, OAR / 2 + 2, 1.1, 0.8, 1, 0.4));
    put(blade, slab(P, at(OAR - 12), A, B, N, 9, 3.6, 0.8, 2.5, 0.8));
  }

  const L = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(L.unregister);

  function swing(w) {
    ang.t = w ? clamp(amp * w[1] * 0.9, -MAX * 1.3, MAX * 1.3) : REST;
    read.textContent = w ? Math.round(ang.t) + "°" : "rest";
    can.sil.classList.toggle("hi", !w);
    shaft.sil.classList.toggle("hi", !!w);
    blade.sil.classList.toggle("hi", !!w);
    L.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], 0); swing(w[0] > -100 && w[0] < 80 && Math.abs(w[1]) < 50 ? w : null); },
    leave: () => swing(null),
  }));
  bag.add(() => svg.replaceChildren());
  swing(null);
  draw();
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "sampan",
  means: "A sampan with a woven canopy: its stern oar sculls side to side, following where the pointer stands across the boat.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[121, 160], [54, 140], [161, 86], null],
  mount,
});
