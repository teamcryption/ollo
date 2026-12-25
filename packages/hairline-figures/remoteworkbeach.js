/**
 * Remote work: a beach with a hammock slung between two palms, and a desk
 * with an open laptop and a stool on the sand by the sea. The pointer's place
 * across swings the hammock about its ropes, and the palms lean with it. At
 * rest the hammock hangs a little to one side, bright. The slider is how far
 * it can swing.
 *
 * The pattern: one hanging part swinging to follow the pointer.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 156, D = 134, X0 = 20, X1 = 126, Y = 30, HZ = 58, SAG = 27, WD = 17, REST = -12;
const LEAF = [-92, -48, -138, -8, -172, 26, 154];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[4, 4, -8], [W - 6, D - 6, -8], [W, 0, -8], [0, D, -8], [X0, Y, 104]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  put(solid(g), prism(P, front, rrect(0, 0, W, D, 26, 12), rrect(2, 2, W - 2, D - 2, 24, 12), -8, 0));
  // the sea takes the near left side; its edge is a slow curve
  const shore = (o, m) => Array.from({ length: 40 }, (_, i) => { const x = lerp(m, W - m, i / 39); return P(x, 108 + o + 3.4 * Math.sin(x / 12), 0); });
  path(open(shore(0, 1)), "nf");
  path(open(shore(4.5, 3)), "nf lo");
  for (const [x, y] of [[32, 124], [64, 119], [88, 127], [122, 121]]) { const [a, b] = P(x, y, 0); path(`M${a - 10} ${b}q5 -4 10 0t10 0`, "nf lo"); }

  /** A palm: a curved trunk and seven leaves; sway moves its crown across the screen. */
  function palm(x, y, h, lean, r) {
    path(poly(ringAt(P, disc(x, y, 7), 0)), "lo");
    const trunk = path("", "sil"), bark = path("", "nf lo"), leaves = LEAF.map(() => path("", "sil")), [bx, by] = P(x, y, 0);
    return (sway) => {
      const tx = bx + lean + sway, ty = by - h + Math.abs(sway) * 0.15, mx = bx + lean * 0.2, my = by - h * 0.5;
      trunk.setAttribute("d", `M${bx - 4} ${by}Q${mx - 3} ${my} ${tx - 2} ${ty}L${tx + 2} ${ty}Q${mx + 3.4} ${my} ${bx + 4} ${by}Z`);
      let d = "";
      for (const t of [0.16, 0.3, 0.44, 0.58, 0.72]) { const u = 1 - t, cx = u * u * bx + 2 * u * t * mx + t * t * tx, cy = u * u * by + 2 * u * t * my + t * t * ty; d += `M${cx - 2.4} ${cy}q2.6 2 5 0`; }
      bark.setAttribute("d", d);
      LEAF.forEach((deg, i) => {
        const a = ((deg + sway * 1.1) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), ex = tx + c * r + sway * 0.3, ey = ty + s * r * 0.62 + r * 0.32, ux = tx + c * r * 0.55, uy = ty + s * r * 0.75 - r * 0.24;
        leaves[i].setAttribute("d", `M${tx} ${ty}Q${ux} ${uy - 4} ${ex} ${ey}Q${ux} ${uy + r * 0.4} ${tx} ${ty}Z`);
      });
    };
  }
  const palms = [palm(X0, Y, 112, -8, 38)];
  const rope = path("", "nf"), ham = path("", "sil hi"), seam = path("", "nf lo"), pil = path("", "");
  palms.push(palm(X1, Y, 118, 14, 34));

  // the desk: four legs and a top, an open laptop, a mug; a stool before it
  const DX = 8, DY = 4, Q = (x, y, z) => P(x + DX, y + DY, z);
  for (const [x, y] of [[60, 60], [106, 60], [60, 80], [106, 80]]) block(x + DX - 1.6, y + DY - 1.6, x + DX + 1.6, y + DY + 1.6, 0, 21, 1, 0.5);
  block(55 + DX, 55 + DY, 111 + DX, 85 + DY, 21, 24.4, 3, 1.3);
  block(70 + DX, 65 + DY, 95 + DX, 80 + DY, 24.4, 25.8, 1.4, 0.9);
  path(poly([Q(70, 65, 25.8), Q(95, 65, 25.8), Q(95, 60, 43), Q(70, 60, 43)]), "sil");
  path(poly([Q(72, 65, 28), Q(93, 65, 28), Q(93, 60.6, 41), Q(72, 60.6, 41)]), "nf lo");
  path([68.5, 71, 73.5].map((y) => seg(Q(73, y, 25.8), Q(92, y, 25.8))).join(""), "nf lo");
  path(poly(hull(ringAt(P, disc(103 + DX, 74 + DY, 3), 24.4).concat(ringAt(P, disc(103 + DX, 74 + DY, 3), 30)))), "");
  path(poly(ringAt(P, disc(103 + DX, 74 + DY, 2.1), 30)), "nf lo");
  path(poly(hull(ringAt(P, disc(88, 99, 5), 0).concat(ringAt(P, disc(88, 99, 8), 11)))), "");
  path(poly(hull(ringAt(P, disc(88, 99, 8.6), 11).concat(ringAt(P, disc(88, 99, 8.6), 14)))), "sil");
  path(open(ringAt(P, disc(88, 99, 7.4), 14)), "nf lo");

  let last = NaN;
  function draw(v) {
    if (Math.abs(v - last) < 0.02) return;
    last = v;
    const r = (v * Math.PI) / 180, at = (x, dy, dz) => P(x, Y + dy * Math.cos(r) - dz * Math.sin(r), HZ + dy * Math.sin(r) + dz * Math.cos(r));
    const A = [], K = [], M = [], a = X0 + 16, b = X1 - 16;
    for (let i = 0; i <= 24; i++) {
      const s = i / 24, x = lerp(a, b, s), dz = -5 - SAG * Math.sin(Math.PI * s), w = 3 + WD * Math.pow(Math.sin(Math.PI * s), 0.7);
      A.push(at(x, w, dz + w * 0.3)); K.push(at(x, -w, dz + w * 0.3)); M.push(at(x, 0, dz));
    }
    rope.setAttribute("d", seg(P(X0 + 2, Y, HZ), A[0]) + seg(P(X0 + 2, Y, HZ), K[0]) + seg(P(X1, Y, HZ), A[24]) + seg(P(X1, Y, HZ), K[24]));
    ham.setAttribute("d", poly(A.concat(K.reverse())));
    seam.setAttribute("d", open(M));
    pil.setAttribute("d", poly([at(50, -7, -19), at(61, -9, -24), at(61, 9, -24), at(50, 7, -19)]));
    const sway = (-v - 18) * 0.4;
    palms[0](sway);
    palms[1](sway);
  }
  const s = spring(REST), B = register(stage, (dt) => { const on = stepS(s, dt); draw(s.x); return on; });
  bag.add(B.unregister);
  const xa = P(X0, Y, 0)[0], xb = P(X1, Y, 0)[0];
  function set(p) {
    const v = p ? lerp(6, -max, clamp((p[0] - xa) / (xb - xa), 0, 1)) : REST;
    s.t = v;
    read.textContent = p ? Math.round(Math.abs(v)) + "°" : "rest";
    B.wake();
  }
  set(null);
  draw(REST);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "remoteworkbeach",
  means: "A desk with a laptop on the beach, and a hammock between two palms: the pointer swings the hammock and leans the palms.",
  rules: [1, 3, 5, 6],
  range: [20, 42, 55],
  tour: [[185, 140], [290, 190], [235, 160], null],
  mount,
});
