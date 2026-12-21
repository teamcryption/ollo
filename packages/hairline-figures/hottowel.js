/**
 * Hot towel cabinet: a warming cabinet on short feet, rolled towels stacked
 * end-on behind a front door hinged along its foot. The nearer the pointer
 * comes to the front, the further the door drops open on its hinge, the
 * rolls show and steam rises higher from the opening, and the heat reads
 * lower. At rest the door is dropped a little, bright. The slider is how far
 * the door may drop.
 *
 * The pattern: one part on one spring; the hit is read on the ground plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 64, D = 38, H = 46, FT = 3, ZB = 9, DH = 33, REST = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D + DH + 2, 0], [0, D + DH, ZB], [W, 0, H], [0, 0, H + 22], [W, D, H + 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const [x, y] of [[4, 4], [W - 8, 4], [4, D - 8], [W - 8, D - 8]]) { const [r, i] = rings(x, y, x + 4, y + 4, 1.5, 0.6); put(solid(g), prism(P, front, r, i, 0, FT)); }
  const [br, bi] = rings(0, 0, W, D, 5, 1.8);
  put(solid(g), prism(P, front, br, bi, FT, H));
  const face = (pts, y) => pts.map(([x, z]) => P(x, y, z));
  // the opening in the front, and the rolls inside it, end-on
  mk("path", { class: "nf lo", d: poly(face(fillet([[6, ZB + 1], [W - 6, ZB + 1], [W - 6, ZB + DH - 1], [6, ZB + DH - 1]], [3, 3, 3, 3]), D)) }, g);
  const ring = (cx, cz, r, n = 20) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } return o; };
  for (let row = 1; row >= 0; row--) for (let k = 0; k < 4; k++) {
    const cx = 14 + k * 12 + (row ? 6 : 0) - (row ? 3 : 0), cz = ZB + 8 + row * 13;
    if (row && k === 3) continue;
    mk("path", { d: poly(face(ring(cx, cz, 6), D - 2)) }, g);
    mk("path", { class: "nf lo", d: poly(face(ring(cx + 0.6, cz + 0.4, 2.6, 12), D - 2)) }, g);
  }
  const edge = mk("path", {}, g), door = mk("path", { class: "sil" }, g), grip = mk("path", { class: "nf lo" }, g);
  const steam = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const at = (x, u, off = 0) => P(x, D + 0.6 + u * s + off * c, ZB + u * c - off * s);
    const plate = (off) => fillet([at(4, 0, off), at(W - 4, 0, off), at(W - 4, DH, off), at(4, DH, off)], [1, 1, 3, 3]);
    edge.setAttribute("d", poly(plate(2)));
    door.setAttribute("d", poly(plate(0)));
    grip.setAttribute("d", open([at(18, DH - 4, -1.5), at(W - 18, DH - 4, -1.5)]));
    const f = clamp(a / 90, 0, 1), hgt = 6 + 20 * f;
    let d = "";
    for (const x of [18, 32, 46]) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(P(x + 2.5 * Math.sin(u * 6 + x), D + 3, ZB + DH + 2 + u * hgt)); }
      d += open(pts);
    }
    steam.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let on = null;
  function aim(p) {
    let a = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -12 && x < W + 12 && y > -12 && y < D + DH + 14) a = clamp((y - 10) / (D + DH - 14), 0, 1) * max;
    }
    const act = a >= 0;
    sp.t = act ? a : REST;
    if (act !== on) { on = act; door.classList.add("hi"); }
    read.textContent = act ? Math.round(72 - (a / 90) * 22) + "°C" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "hottowel",
  means: "A hot towel cabinet: the nearer the pointer, the further its door drops open on rolled towels and the higher the steam rises.",
  rules: [1, 3, 5, 8],
  range: [45, 80, 90],
  tour: [[200, 200], [170, 240], [143, 278], null],
  mount,
});
