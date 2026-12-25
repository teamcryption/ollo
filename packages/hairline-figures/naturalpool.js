/**
 * Natural pool: a swimming pond let into the lawn, cut through so its depth
 * shows on the section face. A timber deck on posts over the near bank, a
 * shelf of reeds in the shallows, a row of stepping stones across the deep
 * part. The pointer, along the pond, sets the water level: the surface rises
 * up the banks and over the reed shelf. At rest the pond is nearly full, its
 * waterline bright. The slider is how quickly it fills.
 *
 * The pattern: a continuous level (a spring); the hit is on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y0 = 0, Y1 = 44, D = 28, LO = -16, HI = -1, REST = -3.5, BED = -20;
const PROF = [[0, 0], [24, 0], [30, -4], [44, -5], [54, -18], [80, -20], [90, -11], [98, -3], [106, 0], [120, 0]];
const X0 = 0, X1 = 120, VX = 0.61, VZ = 0.5;
const gz = (x) => { for (let i = 0; i < PROF.length - 1; i++) { const [a, az] = PROF[i], [b, bz] = PROF[i + 1]; if (x <= b) return lerp(az, bz, (x - a) / (b - a)); } return 0; };
function waters(zw) {
  const out = []; let cur = null;
  for (let i = 0; i < PROF.length; i++) {
    const [x, z] = PROF[i], cross = () => { const [px, pz] = PROF[i - 1]; return [px + ((x - px) * (zw - pz)) / (z - pz), zw]; };
    if (z < zw) { if (!cur) cur = [cross()]; cur.push([x, z]); } else if (cur) { cur.push(cross()); out.push(cur); cur = null; }
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0, Y0, 0], [X1, Y1, -D], [X0, Y1, -D], [X1, Y0, 0], [X0, Y0, 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const q = (x, z, y) => P(x, y, z);
  const g = mk("g", {}, svg);
  const disc = (x, y, r) => circ(r, 20).map((k) => ({ ...k, u: k.u + x, v: k.v + y }));

  function draw(zw) {
    g.replaceChildren();
    mk("path", { class: "nf sil", d: open(PROF.map(([x, z]) => q(x, z, Y0))) }, g);
    const items = [];
    for (let i = 0; i < PROF.length - 1; i++) {
      const [ax, az] = PROF[i], [bx, bz] = PROF[i + 1];
      if (-(bz - az) * VX + (bx - ax) * VZ <= 0) continue;
      items.push([(ax + bx) / 2, poly([q(ax, az, Y0), q(bx, bz, Y0), q(bx, bz, Y1), q(ax, az, Y1)]), "lo"]);
    }
    const W = waters(zw);
    for (const w of W) { const a = w[0][0], b = w[w.length - 1][0]; items.push([b - 0.01, poly([q(a, zw, Y0), q(b, zw, Y0), q(b, zw, Y1), q(a, zw, Y1)]), "sil hi"]); }
    items.sort((u, v) => u[0] - v[0]);
    for (const [, d, c] of items) mk("path", { d, class: c }, g);
    // ripples on the open water
    let rp = "";
    for (const [x, y] of [[62, 10], [72, 30], [86, 16], [58, 36]]) rp += seg(q(x, zw, y), q(x + 7, zw, y));
    mk("path", { class: "nf lo", d: rp }, g);
    // reeds on the shelf, standing out of the water
    let rd = "";
    for (const [x, y] of [[33, 8], [36, 12], [39, 7], [35, 30], [38, 34], [41, 29], [42, 18]]) {
      const b = Math.max(gz(x), zw);
      rd += open([q(x, b, y), q(x - 0.6, 6, y)]) + open([q(x + 1.5, b, y), q(x + 3, 4, y)]) + open([q(x - 1.5, b, y), q(x - 3.2, 3, y)]);
    }
    mk("path", { class: "nf", d: rd }, g);
    // stepping stones across the deep part
    for (const x of [56, 66, 76, 86]) {
      const r = x === 66 ? 4.6 : 4;
      put(solid(g), prism(P, front, disc(x, 22, r), disc(x, 22, r - 1.2), Math.max(zw, gz(x)), 0.8));
    }
    // the deck: boards on posts over the near bank
    let po = "";
    for (const [x, y] of [[29, 10], [29, 34]]) po += seg(q(x, Math.max(gz(x), zw), y), q(x, 1.5, y));
    mk("path", { class: "nf sil", d: po }, g);
    const [dr, di] = rings(6, 6, 31, 38, 1.5, 0.8);
    put(solid(g), prism(P, front, dr, di, 1.5, 3.3));
    let jb = "";
    for (let x = 11; x < 31; x += 5) jb += seg(q(x, 3.3, 6.8), q(x, 3.3, 37.2));
    mk("path", { class: "nf lo", d: jb }, g);
    // the section face: earth with its layers, water in the cut
    mk("path", { class: "sil", d: poly([q(X0, -D, Y1)].concat(PROF.map(([x, z]) => q(x, z, Y1)), [q(X1, -D, Y1)])) }, g);
    let st = "";
    for (const off of [6, 13]) st += open(PROF.map(([x, z]) => q(x, Math.max(z - off, -D + 3), Y1)));
    mk("path", { class: "nf lo", d: st }, g);
    for (const w of W) mk("path", { class: "lo", d: poly(w.map(([x, z]) => q(x, z, Y1))) }, g);
    for (const w of W) mk("path", { class: "nf hi", d: seg(q(w[0][0], zw, Y1), q(w[w.length - 1][0], zw, Y1)) }, g);
    mk("path", { class: "sil", d: poly([q(X1, -D, Y0), q(X1, 0, Y0), q(X1, 0, Y1), q(X1, -D, Y1)]) }, g);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (Math.abs(sp.x - last) > 0.01) { last = sp.x; draw(sp.x); } return m; });
  bag.add(B.unregister);
  const cm = (z) => Math.round((z - BED) * 10) + " cm";
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), on = x > X0 - 10 && x < X1 + 10 && y > Y0 - 12 && y < Y1 + 12;
      sp.t = on ? lerp(LO, HI, clamp((x - X0) / (X1 - X0), 0, 1)) : REST;
      read.textContent = on ? cm(sp.t) : "rest";
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw(REST); last = REST;
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "naturalpool",
  means: "A natural swimming pond cut through to show its depth, with deck, reeds and stepping stones: the water level follows the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 115], [210, 164], [252, 205], null],
  mount,
});
