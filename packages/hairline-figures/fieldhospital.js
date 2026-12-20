/**
 * Field hospital: a long ridge tent on its groundsheet, its near side open on
 * a ward of three beds with drip stands, crates stacked by the door. The
 * canvas side is a blind: the pointer rolls it up toward the eave or lets it
 * down, and the roll thickens as it climbs. At rest it is most of the way up,
 * the roll bright. The slider is how far down it may come.
 *
 * The pattern: a continuous height (a spring); the hit is the pointer's
 * height on the tent side's own fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The kit: boxes, drums, flat panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxd = (s, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const box = (to, ...q) => boxd(solid(to), ...q);
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const path = (pts) => open(pts.map((q) => P(...q)));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: path(pts) }, to);
  const face = (to, pts, r = 1, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r * S), 4)) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 18).map((q) => [a + q.u, b + q.v]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const pad = (to, pts, r, cls = "sil") => mk("path", { class: cls, d: bar(pts, r) }, to);
  return { P, front, at, boxd, box, drum, onX, onY, path, line, face, bar, pad };
}
const S = 1.66, L = 62, D = 32, E = 58, R = 79, REST = 0.97;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-L - 6, 52, -4], [L + 28, 52, -4], [L + 28, -D - 8, -4], [-L, -D, E], [-L, 0, R], [L, 0, R]], 200, 164);
  const { P, box, drum, onX, line, face, pad } = kit(C, S);
  const g = mk("g", {}, svg);
  let down = value;
  box(g, -L - 6, -D - 8, L + 28, 52, -4, 0, 4);

  // inside: the far canvas with its poles, and the left end with its doorway
  face(g, [[-L, -D, 0], [L, -D, 0], [L, -D, E], [-L, -D, E]], 0.5);
  for (const x of [-24, 14, 52]) line(g, [[x, -D, 0], [x, -D, E]]);
  face(g, [[-L, -D, 0], [-L, D, 0], [-L, D, E], [-L, 0, R], [-L, -D, E]], 0.5);
  line(g, [[-L, -14, 0], [-L, -14, 34], [-L, 12, 34], [-L, 12, 0]]);

  // three beds along the open side, each with its headboard and drip stand
  const by = 4;
  for (const bx of [-56, -15, 26]) {
    box(g, bx - 3, by, bx, by + 20, 4, 27, 1.5);
    for (const [x, y] of [[2, 17], [30, 17], [30, 3]]) box(g, bx + x - 1, by + y - 1, bx + x + 1, by + y + 1, 0, 9, 0.4);
    box(g, bx, by, bx + 33, by + 20, 8, 11, 1.5);
    box(g, bx, by + 1, bx + 32, by + 19, 11, 15, 2.5);
    pad(g, [[bx + 4, by + 5, 17], [bx + 4, by + 15, 17]], 2.8);
    pad(g, [[bx + 12, by + 2.5, 16.5], [bx + 30, by + 2.5, 16.5], [bx + 12, by + 17.5, 16.5], [bx + 30, by + 17.5, 16.5]], 2.2);
    line(g, [[bx + 17, by + 2, 18.6], [bx + 17, by + 18, 18.6], [bx + 17, by + 19.6, 15.5]]);
    drum(g, bx + 1, 28, 3.4, 0, 1.6);
    line(g, [[bx + 1, 28, 1.6], [bx + 1, 28, 35], [bx + 7, 28, 35]], "nf sil");
    pad(g, [[bx + 6, 28, 31], [bx + 6, 28, 26]], 2.6);
  }

  // the near posts, then the canvas side and its roll
  for (const x of [-L + 1, 0, L - 1]) pad(g, [[x, D, 0], [x, D, E]], 1.1);
  const sheet = mk("path", {}, g), folds = mk("path", { class: "nf lo" }, g), roll = mk("path", { class: "sil hi" }, g), end = mk("path", { class: "nf" }, g);

  // the near end: canvas with its tied-back door and two panes, then the roof
  face(g, [[L, -D, 0], [L, D, 0], [L, D, E], [L, 0, R], [L, -D, E]], 0.5, "sil");
  face(g, [[L, -13, 0], [L, 13, 0], [L, 13, 38], [L, 9, 42], [L, -9, 42], [L, -13, 38]], 1.5);
  face(g, [[L, 13, 0], [L, 13, 38], [L, 9, 42], [L, 0, 42], [L, 9, 20], [L, 8, 0]], 1);
  face(g, [[L, -13, 0], [L, -13, 38], [L, -9, 42], [L, 0, 42], [L, -9, 20], [L, -8, 0]], 1);
  onX(g, L, -27, 18, -18, 32, 1.5); onX(g, L, 18, 18, 27, 32, 1.5);
  face(g, [[-L - 2, -D - 3, E - 2], [L + 2, -D - 3, E - 2], [L + 2, 0, R + 1], [-L - 2, 0, R + 1]], 1, "sil");
  face(g, [[-L - 2, D + 3, E - 2], [L + 2, D + 3, E - 2], [L + 2, 0, R + 1], [-L - 2, 0, R + 1]], 1, "sil");
  for (const x of [-31, 0, 31]) line(g, [[x, D + 3, E - 2], [x, 0, R + 1]]);
  // the scalloped valance along the eave
  const val = [], n = 12, q = (L * 2 + 4) / n;
  for (let i = 0; i < n; i++) for (let k = 0; k <= 6; k++) val.push([-L - 2 + (i + k / 6) * q, D + 3, E - 4 - 3 * Math.sin((k / 6) * Math.PI)]);
  mk("path", { d: poly([[-L - 2, D + 3, E - 2], ...val, [L + 2, D + 3, E - 2]].map((p) => P(...p))) }, g);

  // guy ropes to their pegs
  for (const x of [-L, 0, L]) { line(g, [[x, D + 3, E - 3], [x, 48, 2]], "nf"); pad(g, [[x, 48, 0], [x, 48, 2.5]], 0.9); }
  // the crates, beside the door
  const crate = (x0, y0, x1, y1, z0, z1) => {
    box(g, x0, y0, x1, y1, z0, z1, 1);
    const m = (z0 + z1) / 2, c = (x0 + x1) / 2;
    line(g, [[x0 + 1, y1, m], [x1 - 1, y1, m]]); line(g, [[x1, y1 - 1, m], [x1, y0 + 1, m]]);
    line(g, [[c - 3, y1, z1 - 3], [c + 3, y1, z1 - 3]], "nf");
  };
  crate(L + 8, 12, L + 24, 30, 0, 13); crate(L + 9, 14, L + 23, 29, 13, 24);

  const t = spring(REST);
  let last = NaN;
  function draw() {
    if (t.x === last) return;
    last = t.x;
    const z = lerp(3, E - 14.5, t.x), r = lerp(1.6, 4.2, t.x), y = D + 1.5;
    sheet.setAttribute("d", poly([[-L, y, E], [L, y, E], [L, y, z], [-L, y, z]].map((p) => P(...p))));
    let d = "";
    for (let x = -L + 15.5; x < L; x += 15.5) d += open([P(x, y, E), P(x, y, z)]);
    folds.setAttribute("d", d);
    const c = (x, k = 1) => circ(r * k, 24).map((p) => P(x, y + p.u, z + p.v));
    roll.setAttribute("d", poly(hull(c(-L - 1).concat(c(L + 1)))));
    end.setAttribute("d", poly(c(L + 1)) + poly(c(L + 1, 0.45)));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  const o = P(0, D, 0), ex = P(1, D, 0), ez = P(0, D, 1);
  let over = null;
  function aim() {
    t.t = over === null ? REST : lerp(1 - down, 1, over);
    read.textContent = over === null ? "rest" : Math.round(t.t * 100) + "%";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: (p) => {
      const x = (p[0] - o[0]) / (ex[0] - o[0]);
      over = clamp(((p[1] - o[1] - x * (ex[1] - o[1])) / (ez[1] - o[1]) - 4) / (E - 18), 0, 1);
      aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { down = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "fieldhospital",
  means: "A field hospital tent: its canvas side rolls up to the pointer's height and shows the ward of beds and drip stands.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.9, 1],
  tour: [[110, 190], [150, 170], [120, 215], null],
  mount,
});
