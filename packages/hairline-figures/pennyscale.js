/**
 * Penny scale: an old public weighing machine, a broad step plate with a
 * tall column at its back carrying a round dial head and a finial on top.
 * The pointer's place across the scale is the weight: the needle swings round
 * the dial. At rest the needle points a little past the start, bright. The
 * slider is the spring's stiffness.
 *
 * The pattern: one continuous value (spotlights' spring, on an angle), hit on fixed screen bands.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = -14, HZ = 118, R = 22, REST = 0.3;
const at = (c) => circ(4.5, 24).map((q) => ({ ...q, u: q.u + c, v: q.v + c }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  const pts = [[-28, -28, 0], [28, 28, 0], [28, -28, 0], [-28, 28, 0], [CX, CX, HZ + R + 9], [CX + R * 0.71, CX - R * 0.71, HZ], [CX - R * 0.71, CX + R * 0.71, HZ]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const e = Math.SQRT1_2;
  const dc = (r, off, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, s = r * Math.cos(t); return P(CX + off * e + s * e, CX + off * e - s * e, HZ + r * Math.sin(t)); });
  const onFace = (r, th, off = 3.2) => { const s = r * Math.sin(th); return P(CX + off * e + s * e, CX + off * e - s * e, HZ + r * Math.cos(th)); };

  box(g, -28, -28, 28, 28, 0, 4, 9, 2.2);
  box(g, -22, -22, 26, 26, 4, 7, 7, 1.6);
  box(g, CX - 9, CX - 9, CX + 9, CX + 9, 7, 14, 4, 1.4);
  box(g, CX - 6, CX - 6, CX + 6, CX + 6, 14, HZ - R + 4, 4, 1.4);
  put(solid(g), prism(P, front, at(CX), at(CX).map((q) => ({ ...q, u: q.u * 0.75 + CX * 0.25, v: q.v * 0.75 + CX * 0.25 })), HZ + R - 2, HZ + R + 4));
  const fin = []; for (let i = 0; i <= 6; i++) { const t = (i / 6) * Math.PI; fin.push(...circ(3.6 * Math.sin(t) + 0.4, 16).map((q) => P(CX + q.u, CX + q.v, HZ + R + 7.6 - 3.6 * Math.cos(t)))); }
  mk("path", { d: poly(hull(fin)) }, g);
  mk("path", { d: poly(hull(dc(R, -3).concat(dc(R, 3)))), class: "sil" }, g);
  mk("path", { d: poly(dc(R - 2.5, 3)), class: "nf lo" }, g);
  let ticks = "";
  for (let k = 0; k <= 12; k++) { const th = rad(-135 + k * 22.5); ticks += seg(onFace(R - 5, th, 3), onFace(R - (k % 3 ? 7 : 9), th, 3)); }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const needle = mk("path", { class: "nf sil hi" }, g);
  mk("path", { d: poly(dc(2, 3.4, 16)), class: "" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = sp.x;
    if (v === last) return;
    last = v;
    const th = rad(-135 + 270 * v);
    needle.setAttribute("d", poly([onFace(R - 6, th, 3.3), onFace(1.4, th + Math.PI / 2, 3.3), onFace(4, th + Math.PI, 3.3), onFace(1.4, th - Math.PI / 2, 3.3)]));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = pts.map((p) => P(...p)), X0 = Math.min(...sc.map((q) => q[0])), X1 = Math.max(...sc.map((q) => q[0]));
  const Y0 = Math.min(...sc.map((q) => q[1])), Y1 = Math.max(...sc.map((q) => q[1]));
  function aim(p) {
    const on = p && p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
    const t = on ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : REST;
    sp.t = t;
    read.textContent = on ? Math.round(t * 120) + " kg" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  aim(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pennyscale",
  means: "A penny weighing machine: the needle swings round the dial on its tall column as the pointer moves across the scale.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[131, 270], [200, 74], [269, 270], null],
  mount,
});
