/**
 * Houseboat: a flat pontoon hull with a pointed bow, a cabin with a gable
 * roof and a row of windows, and a gangplank hinged at the fore deck's edge.
 * The pointer is where the bank is: the further out toward it, the lower the
 * gangplank swings, on a spring. At rest the plank stands half raised, bright.
 * The slider is how quickly the plank follows.
 *
 * The pattern: one continuous angle (spotlights' spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DZ = 12, YS = 22, L = 36, PX0 = 33, PX1 = 49, UP = 82, DOWN = -14, REST = 52;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sarea = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-62, -YS, 0], [66, 0, 0], [-62, YS, 0], [40, YS + L, DZ - 9], [-44, 0, 47], [40, YS + 6, DZ + L]], 200, 170);
  const P = proj(C), front = facing(C);
  const ref = Math.sign(sarea(rrect(0, 0, 10, 10, 2).map((q) => P(q.u, q.v, 0))));
  const g = mk("g", {}, svg);

  // the hull: a pointed deck over a smaller keel footprint
  const deck = fillet([[-62, -YS], [36, -YS], [66, 0], [36, YS], [-62, YS]], [8, 18, 10, 18, 8]);
  const deckIn = fillet([[-60, -YS + 2], [35, -YS + 2], [62, 0], [35, YS - 2], [-60, YS - 2]], [6, 16, 8, 16, 6]);
  const keel = fillet([[-56, -YS + 5], [32, -YS + 5], [56, 0], [32, YS - 5], [-56, YS - 5]], [6, 14, 8, 14, 6]);
  put(solid(g), {
    sil: poly(hull(keel.map(([x, y]) => P(x, y, 0)).concat(deck.map(([x, y]) => P(x, y, DZ))))),
    crease: poly(deckIn.map(([x, y]) => P(x, y, DZ))),
  });
  // the cabin, its windows on the near side, and the gable roof
  const [cr, ci] = rings(-46, -16, 26, 16, 2, 1);
  put(solid(g), prism(P, front, cr, ci, DZ, DZ + 21));
  const win = mk("path", { class: "nf lo" }, g);
  win.setAttribute("d", [-38, -22, -6, 10].map((x) => poly(rrect(x, DZ + 8, x + 10, DZ + 16, 1.5).map((q) => P(q.u, 16, q.v)))).join(""));
  const eaves = rrect(-50, -20, 30, 20, 2).map((q) => P(q.u, q.v, DZ + 21));
  put(solid(g), { sil: poly(hull(eaves.concat([P(-46, 0, DZ + 34), P(26, 0, DZ + 34)]))), crease: open([P(-45, 0, DZ + 33.4), P(25, 0, DZ + 33.4)]) });

  // the gangplank, hinged along x at the deck's near edge
  const plank = solid(g), cleats = mk("path", { class: "nf lo" }, g);
  plank.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = sp.x;
    if (a === last) return;
    last = a;
    const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180);
    const V = [0, ca, sa], W = cross([1, 0, 0], V);
    const at = (u, v, w) => P(u + W[0] * w, YS + V[1] * v + W[1] * w, DZ + V[2] * v + W[2] * w);
    const ring = rrect(PX0, 0, PX1, L, 2), A = ring.map((q) => at(q.u, q.v, 0)), Bt = ring.map((q) => at(q.u, q.v, 2));
    const vis = Math.sign(sarea(Bt)) === ref ? 2 : 0;
    put(plank, { sil: poly(hull(A.concat(Bt))), crease: poly(rrect(PX0 + 1, 1, PX1 - 1, L - 1, 1).map((q) => at(q.u, q.v, vis))) });
    cleats.setAttribute("d", [8, 15, 22, 29].map((v) => seg(at(PX0 + 2.5, v, vis), at(PX1 - 2.5, v, vis))).join(""));
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -75 && x < 80 && y > -40 && y < YS + L + 20;
      if (over) sp.t = lerp(UP, DOWN, clamp(y / (YS + L), 0, 1));
    }
    if (!over) sp.t = REST;
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "houseboat",
  means: "A houseboat with a cabin and gable roof: the gangplank lowers toward the bank as the pointer moves out to it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[225, 198], [205, 240], [186, 275], null],
  mount,
});
