/**
 * Island camp: a tiny desert island cut through to the seabed, a leaning
 * palm, a thatched hut and a log raft afloat off its shore. The pointer,
 * along the island, sets the tide: the sea drops to show the beach, or rises
 * up the sand, and the raft rides on it. At rest the tide is in, its
 * waterline bright. The slider is how quickly the tide turns.
 *
 * The pattern: a continuous level (a spring); the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y0 = 0, Y1 = 44, D = 26, LO = -7, HI = 1.5, REST = 0.5;
const PROF = [[0, -15], [26, -14], [38, -8], [46, -2], [53, 3], [62, 5], [72, 4.5], [80, 1], [88, -5], [98, -12], [120, -15]];
const X0 = 0, X1 = 120, VX = 0.61, VZ = 0.5;
const gz = (x) => { for (let i = 0; i < PROF.length - 1; i++) { const [a, az] = PROF[i], [b, bz] = PROF[i + 1]; if (x <= b) return lerp(az, bz, (x - a) / (b - a)); } return PROF[PROF.length - 1][1]; };
function waters(zw) {
  const out = []; let cur = null;
  for (let i = 0; i < PROF.length; i++) {
    const [x, z] = PROF[i], cross = () => { const [px, pz] = PROF[i - 1]; return [px + ((x - px) * (zw - pz)) / (z - pz), zw]; };
    if (z < zw) { if (!cur) cur = [i ? cross() : [x, zw]]; cur.push([x, z]); } else if (cur) { cur.push(cross()); out.push(cur); cur = null; }
  }
  if (cur) { cur.push([X1, zw]); out.push(cur); }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[X0, Y0, HI], [X1, Y1, -D], [X0, Y1, -D], [X1, Y0, HI], [58, 22, 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const q = (x, z, y) => P(x, y, z);
  const g = mk("g", {}, svg);

  function draw(zw) {
    g.replaceChildren();
    mk("path", { class: "nf sil", d: open(PROF.map(([x, z]) => q(x, Math.max(z, zw), Y0))) }, g);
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
    let rp = "";
    for (const [x, y] of [[8, 10], [16, 34], [100, 14], [106, 32], [30, 4]]) rp += seg(q(x, zw, y), q(x + 7, zw, y));
    mk("path", { class: "nf lo", d: rp }, g);
    // the raft, riding on the water
    const [rr, ri] = rings(10, 12, 28, 32, 1.6, 0.8);
    put(solid(g), prism(P, front, rr, ri, zw, zw + 2));
    let lg = "";
    for (let x = 13.6; x < 28; x += 3.6) lg += seg(q(x, zw + 2, 12.8), q(x, zw + 2, 31.2));
    mk("path", { class: "nf lo", d: lg }, g);
    // the hut: a box and a pitched thatch roof
    const hz = 4.2, [hr, hi] = rings(66, 6, 78, 18, 1.2, 0.7);
    put(solid(g), prism(P, front, hr, hi, hz, hz + 8));
    mk("path", { class: "nf lo", d: poly([q(78, hz, 10), q(78, hz + 5.5, 10), q(78, hz + 5.5, 14), q(78, hz, 14)]) }, g);
    const eave = [q(64, hz + 7, 4), q(80, hz + 7, 4), q(80, hz + 7, 20), q(64, hz + 7, 20)], ridge = [q(64, hz + 15, 12), q(80, hz + 15, 12)];
    mk("path", { class: "sil", d: poly(hull(eave.concat(ridge))) }, g);
    let th = seg(ridge[0], ridge[1]);
    for (let x = 67; x < 80; x += 3.5) th += seg(q(x, hz + 14.5, 12.6), q(x, hz + 7.4, 19.4));
    mk("path", { class: "nf lo", d: th }, g);
    // the palm: a leaning trunk and drooping fronds
    const tr = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; tr.push(q(56 - 8 * t * t, 5 + 26 * t, 26)); }
    mk("path", { class: "nf sil", d: open(tr) + open(tr.map(([x, y]) => [x + 2.4, y])) }, g);
    let fr = "";
    for (const [dx, dy] of [[1, 0], [-1, 0.2], [0.3, 1], [-0.4, -1], [0.8, -0.7], [-0.8, 0.8]]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(q(48 + dx * 13 * t, 31 + 4 * t - 11 * t * t, 26 + dy * 13 * t)); }
      fr += open(pts);
    }
    mk("path", { class: "nf sil", d: fr }, g);
    // the section face: sand and seabed layers, the sea in the cut
    mk("path", { class: "sil", d: poly([q(X0, -D, Y1)].concat(PROF.map(([x, z]) => q(x, z, Y1)), [q(X1, -D, Y1)])) }, g);
    let st = "";
    for (const off of [5, 10]) st += open(PROF.map(([x, z]) => q(x, Math.max(z - off, -D + 3), Y1)));
    mk("path", { class: "nf lo", d: st }, g);
    for (const w of W) mk("path", { class: "lo", d: poly(w.map(([x, z]) => q(x, z, Y1))) }, g);
    for (const w of W) mk("path", { class: "nf hi", d: seg(q(w[0][0], zw, Y1), q(w[w.length - 1][0], zw, Y1)) }, g);
    const ze = PROF[PROF.length - 1][1];
    mk("path", { class: "sil", d: poly([q(X1, -D, Y0), q(X1, ze, Y0), q(X1, ze, Y1), q(X1, -D, Y1)]) }, g);
    mk("path", { class: "lo", d: poly([q(X1, ze, Y0), q(X1, zw, Y0), q(X1, zw, Y1), q(X1, ze, Y1)]) }, g);
    mk("path", { class: "nf hi", d: seg(q(X1, zw, Y0), q(X1, zw, Y1)) }, g);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (Math.abs(sp.x - last) > 0.01) { last = sp.x; draw(sp.x); } return m; });
  bag.add(B.unregister);
  const cm = (z) => Math.round((z - LO) * 20) + " cm";
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), on = x > X0 - 10 && x < X1 + 10 && y > Y0 - 12 && y < Y1 + 12;
      sp.t = on ? lerp(HI, LO, clamp((x - X0) / (X1 - X0), 0, 1)) : REST;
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
  name: "islandcamp",
  means: "A tiny desert island with palm, hut and raft, cut to the seabed: the tide follows the pointer, dropping to show the beach.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 95], [247, 165], [200, 150], null],
  mount,
});
