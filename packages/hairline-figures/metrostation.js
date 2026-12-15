/**
 * Metro station: a street corner cut away above its platform tunnel. On top a
 * stair goes down behind its railing, with a round sign, a lamp and a tree;
 * below, a train comes out of the tunnel mouth. The pointer says where along
 * the platform the train's front stands. At rest it is just arriving, bright.
 * The slider is how eagerly it follows.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -12, X1 = 98, Y0 = -26, Y1 = 54, TOP = 42, TY0 = 9, TY1 = 25, IN = 8, OUT = 95, REST = 27;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let eager = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0, Y0, -5], [X1, Y0, -5], [X0, Y1, -5], [X1, Y1, -5], [0, -14, 72]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const V = (pts) => pts.map((q) => P(...q));
  const face = (pts, cls, r = 2) => path(poly(fillet(V(pts), pts.map(() => r), 4)), cls);
  box(g, X0, Y0, X1, Y1, -5, 0, 3, 1.4);

  // the ground under the street: an L of earth, its top the pavement
  face([[X0, Y0, TOP], [X1, Y0, TOP], [X1, Y0, 0], [X1, 4, 0], [0, 4, 0], [0, Y1, 0], [X0, Y1, 0], [X0, Y1, TOP]], "sil", 3);
  const edge = (z) => open(V([[X1, Y0 + 1, z], [X1, 4, z], [0, 4, z], [0, Y1, z], [X0 + 1, Y1, z]]));
  path(edge(TOP) + edge(TOP - 5), "nf");
  path(open(V([[X1 - 2, Y0 + 3, TOP], [X1 - 2, 0, TOP], [-4, 0, TOP], [-4, Y1 - 2, TOP]])) + seg(P(1, 4, 27), P(X1, 4, 27)) + seg(P(1, 4, 23), P(X1, 4, 23)) + seg(P(0, 5, 0), P(0, 5, 36)), "nf lo");
  let tiles = "";
  for (let x = 14; x < X1; x += 14) tiles += seg(P(x, 4, 23), P(x, 4, 27));
  path(tiles, "nf lo");

  // on the street: a tree, the stairwell with its railing and sign, a lamp
  path(seg(P(86, -14, TOP), P(86, -14, TOP + 9)), "nf");
  path(poly(hull([[8, 12], [5, 20], [8.5, 15]].flatMap(([r, z]) => circ(r, 22).map((q) => P(86 + q.u, -14 + q.v, TOP + z))))), "");
  face([[26, -19, TOP], [60, -19, TOP], [60, -6, TOP], [26, -6, TOP]], "", 1);
  let st = "";
  for (let i = 1; i < 8; i++) { const x = 60 - i * 4, z = TOP - i * 1.5; st += open(V([[x + 4, -19, z + 1.5], [x, -19, z + 1.5], [x, -19, z], [x, -6 - i * 1.3, z]])); }
  path(st, "nf lo");
  const rail = [[60, -19], [26, -19], [26, -6], [60, -6]];
  path(open(V(rail.map(([x, y]) => [x, y, TOP + 9]))) + [[60, -19], [43, -19], [26, -19], [26, -6], [37, -6], [49, -6], [60, -6]].map(([x, y]) => seg(P(x, y, TOP), P(x, y, TOP + 9))).join(""), "nf");
  path(seg(P(64, -6, TOP), P(64, -6, TOP + 18)), "nf");
  path(poly(hull(circ(6, 28).flatMap((q) => [P(63.2, -6 + q.u, TOP + 22 + q.v), P(64.8, -6 + q.u, TOP + 22 + q.v)]))), "");
  path(poly(circ(3.6, 24).map((q) => P(64.8, -6 + q.u, TOP + 22 + q.v))), "nf lo");
  path(open(V([[-7, 40, TOP], [-7, 40, TOP + 22], [-3, 40, TOP + 24], [1, 40, TOP + 22]])), "nf");
  path(poly(hull(circ(2.6, 14).map((q) => P(1 + q.u, 40 + q.v, TOP + 20)).concat(circ(1, 10).map((q) => P(1 + q.u, 40 + q.v, TOP + 22.5))))), "");

  // the tunnel mouth in the end wall, the track, the train
  const mouth = (k) => { const a = [P(0, 28 - k, 0)]; for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI; a.push(P(0, 17 + (11 - k) * Math.cos(t), 18 + (11 - k) * Math.sin(t))); } return a.concat([P(0, 6 + k, 0)]); };
  path(poly(mouth(-1.6)), ""); path(poly(mouth(0)), "nf");
  path(seg(P(0, 13, 0), P(X1 - 1, 13, 0)) + seg(P(0, 21, 0), P(X1 - 1, 21, 0)), "nf lo");
  const body = path("", "sil hi"), marks = path("", "nf lo"), nose = path("", "nf");
  const sec = (x, k) => rrect(TY0 + k, 2, TY1 - k, 23 - k, 4, 4).map((q) => P(x, q.u, q.v));
  function drawTrain(h) {
    body.setAttribute("d", poly(hull([...sec(0, 0), ...sec(h - 3, 0), ...sec(h, 1.2)])));
    let d = open(sec(h - 3, 0).slice(4, 11)) + seg(P(0, TY1, 8.5), P(h - 3, TY1, 8.5));
    const pane = (a, b, z0, z1) => { const x0 = Math.max(h - a, 1), x1 = h - b; if (x1 - x0 > 1.5) d += poly([P(x0, TY1, z0), P(x1, TY1, z0), P(x1, TY1, z1), P(x0, TY1, z1)]); };
    for (let o = 0; o < 90; o += 29) { pane(14 + o, 6 + o, 12, 18); pane(21 + o, 17 + o, 3, 18.5); pane(25.4 + o, 21.4 + o, 3, 18.5); pane(33.5 + o, 28 + o, 12, 18); }
    marks.setAttribute("d", d);
    const F = (y0, y1, z0, z1, r) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(h, q.u, q.v)));
    nose.setAttribute("d", F(11.8, 22.2, 11.5, 19, 1.6) + F(12, 14.4, 5, 7.4, 1.1) + F(19.6, 22, 5, 7.4, 1.1) + seg(P(h, 17, 11.5), P(h, 17, 19)));
  }

  // the platform, nearest: its edge strip, a bench, two posts
  box(g, 1, 30, X1 - 1, Y1 - 1, 0, 7, 1, 0.8);
  path(seg(P(3, 33.5, 7), P(X1 - 3, 33.5, 7)), "nf dash");
  for (const x of [20, 60]) { box(g, x, 44, x + 20, 49, 10, 11.6, 1, 0.6); path([x + 3, x + 17].map((u) => seg(P(u, 49, 7), P(u, 49, 10))).join(""), "nf"); }

  const head = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(head, dt);
    if (head.x !== last) { last = head.x; drawTrain(last); }
    return moving;
  });
  bag.add(B.unregister);
  function aim(p) {
    if (p) { const w = unproj(C, p[0], p[1], 7)[0]; head.t = clamp(REST + (w - REST) * eager, IN, OUT); read.textContent = Math.round(head.t) + " m"; }
    else { head.t = REST; read.textContent = "rest"; }
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { eager = v; }, destroy: bag.dispose };
}

hairline({
  name: "metrostation",
  means: "A street cut away above its platform: the metro train runs out of the tunnel to stand where the pointer is.",
  rules: [3, 5, 6, 8],
  range: [0.4, 1.4, 2],
  tour: [[300, 230], [130, 190], [220, 210], null],
  mount,
});
