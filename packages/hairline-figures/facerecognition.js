/**
 * Face recognition gate: a speed gate on its floor plate, two cabinets with
 * a pair of glass leaves between them, and a scanner post whose screen holds
 * a face inside a scan frame. The pointer walks up the lane: the nearer it
 * stands to the glass, the wider the leaves swing and the lower the scan
 * line sweeps. At rest the leaves stand just ajar and the scan frame is
 * bright. The slider is how wide the gate will go.
 *
 * The pattern: a continuous position (terrain's spring); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rad, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 54, CAB = 10, LEAF = 16.4, GY = 24, TOPZ = 50, REST = 14, SY = 49, SX = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-10, 64, 0], [W + 8, -8, 0], [W + 8, 64, 0], [-10, -8, 0], [10, 0, TOPZ], [-8, SY, 70]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => {
    const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  box(g, -10, -8, W + 8, 64, -4, 0, 8, 2);
  // the lane: two edges and the stop line painted on the floor
  mk("path", { class: "nf lo", d: seg(P(CAB + 4, 0, 0), P(CAB + 4, 60, 0)) + seg(P(W - CAB - 4, 0, 0), P(W - CAB - 4, 60, 0)) + seg(P(CAB + 4, 52, 0), P(W - CAB - 4, 52, 0)) }, g);
  box(g, 0, 0, CAB, 56, 0, 22, 4, 1.6);

  const leaves = [0, 1].map((k) => {
    const grp = mk("g", {}, g);
    return { k, hx: k ? W - CAB - 0.6 : CAB + 0.6, dir: k ? -1 : 1, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) };
  });
  box(g, W - CAB, 0, W, 56, 0, 22, 4, 1.6);
  // the reader pad on the near cabinet
  mk("path", { class: "nf lo", d: poly(fillet([P(W - 8, 42, 22), P(W - 2, 42, 22), P(W - 2, 51, 22), P(W - 8, 51, 22)], [3, 3, 3, 3])) }, g);

  // the scanner: a neck on the far cabinet, a screen facing the walker
  box(g, SX - 2, SY - 3, SX + 2, SY, 22, 34, 1.5, 0.6);
  const face = (pts, r) => fillet(pts.map(([u, z]) => P(SX + u, SY + 1.5, z)), pts.map(() => r), 6);
  const slab = (y) => fillet([[-13, 33], [13, 33], [13, 70], [-13, 70]].map(([u, z]) => P(SX + u, y, z)), [9, 9, 9, 9], 6);
  mk("path", { class: "sil", d: poly(hull(slab(SY - 3).concat(slab(SY + 1.5)))) }, g);
  mk("path", { class: "nf lo", d: poly(face([[-11.8, 34.2], [11.8, 34.2], [11.8, 68.8], [-11.8, 68.8]], 8)) }, g);
  const onFace = (u, z) => P(SX + u, SY + 1.5, z);
  const head = [], sh = [];
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; head.push(onFace(5 * Math.cos(a), 55.5 + 6.6 * Math.sin(a))); }
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; sh.push(onFace(8 * Math.cos(a), 40.5 + 6.4 * Math.sin(a))); }
  mk("path", { class: "nf", d: open(sh) }, g);
  mk("path", { d: poly(head) }, g);
  mk("path", { class: "nf", d: open([[-1.8, 52.4], [0, 51.7], [1.8, 52.4]].map(([u, z]) => onFace(u, z))) }, g);
  for (const u of [-2, 2]) place(mk("circle", { class: "dot m", r: 1.5 }, g), onFace(u, 57));
  const br = [];
  for (const [u, z, a, b] of [[-9.4, 38, 1, 1], [9.4, 38, -1, 1], [9.4, 65.4, -1, -1], [-9.4, 65.4, 1, -1]]) br.push(open([onFace(u + 5 * a, z), onFace(u, z), onFace(u, z + 6 * b)]));
  const frame = mk("path", { class: "nf sil", d: br.join("") }, g);
  const scan = mk("path", { class: "nf" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    for (const l of leaves) {
      // a leaf swings away from the walker about its post
      const c = Math.cos(rad(a)), s = Math.sin(rad(a)), at = (u, z) => P(l.hx + l.dir * u * c, GY - u * s, z);
      const pl = (d, e) => fillet([at(e, 4 + e), at(LEAF - e, 4 + e), at(LEAF - e, TOPZ - e), at(e, TOPZ - e)].map(([x, y]) => [x + d[0], y + d[1]]), [2, 5, 8, 2], 5);
      const o = P(0, 0, 0), t = P(1.3 * s * l.dir, 1.3 * c, 0), th = [t[0] - o[0], t[1] - o[1]];
      l.sil.setAttribute("d", poly(hull(pl([0, 0], 0).concat(pl(th, 0)))));
      l.cr.setAttribute("d", poly(pl(th, 1.4)) + seg(at(4, 26), at(9, 36)) + seg(at(7, 24), at(12, 34)));
    }
    const z = lerp(64, 41, clamp(a / 90, 0, 1));
    scan.setAttribute("d", seg(onFace(-11, z), onFace(11, z)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      on = x > -50 && x < W + 14 && y > -44 && y < 70;
      sp.t = on ? Math.round(lerp(max, 8, clamp(Math.abs(y - GY) / 46, 0, 1))) : REST;
    } else sp.t = REST;
    frame.classList.toggle("hi", !on);
    for (const l of leaves) l.sil.classList.toggle("hi", on);
    read.textContent = on ? sp.t + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "facerecognition",
  means: "A face recognition gate: as the pointer walks up the lane the scan line sweeps the face and the glass leaves swing open.",
  rules: [1, 3, 5, 8],
  range: [60, 84, 90],
  tour: [[142, 247], [198, 218], [209, 213], null],
  mount,
});
