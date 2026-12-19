/**
 * Moving truck: a removals truck seen from behind, its box reaching forward
 * over the cab, with a roll-up door and a loading ramp hinged at the deck.
 * The pointer drops the ramp: the farther back along the truck it goes, the
 * lower the ramp swings, until it lies on the road, and the door rolls up
 * with it over the packed boxes. At rest the ramp hangs half shut, bright.
 * The slider is the ramp's length.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 4, XB = 29, X1 = 104, Y = 42, DECK = 14, TOP = 66, PEAK = 47, REST = 24;
const OY0 = 4, OY1 = 38, OZ = 60;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let len = value;
  const C = Cam(45, 0.5, 1.88);
  fit(C, [[-8, -8, -3], [162, -8, 0], [-8, Y + 10, -3], [162, Y + 10, -3], [X0, 0, TOP]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => poly(fillet(pts, pts.map(() => r), 4));

  { const [r, i] = rings(-8, -8, 162, Y + 10, 6, 1.6); put(solid(g), prism(P, front, r, i, -3, 0)); }
  // the cab, under the peak: a raked front, a side window and a door
  const CAB = fillet([[1, 10], [0, 26], [8, 45], [32, 45], [32, 10]], [3, 3, 4, 0, 0], 4);
  const cab = solid(g), side = (yy) => ([x, z]) => P(x, yy, z);
  put(cab, { sil: poly(hull(CAB.map(side(Y - 2)).concat(CAB.map(side(3))))), crease: open([[2, 24], [9, 43], [28, 43]].map(side(Y - 2))) });
  mk("path", {
    class: "nf lo",
    d: soft([[7, 27], [12, 40], [23, 40], [23, 27]].map(side(Y - 2)), 2) + open([[25, 41], [25, 12], [17, 12]].map(side(Y - 2))) + seg(...[[20, 23], [23.5, 23]].map(side(Y - 2))),
  }, cab.g);
  // the box: one outline round its side, roof and back, the peak included
  const box = solid(g);
  put(box, {
    sil: soft([P(XB, Y, DECK - 4), P(XB, Y, PEAK), P(X0, Y, PEAK), P(X0, Y, TOP), P(X0, 0, TOP), P(X1, 0, TOP), P(X1, 0, DECK - 4), P(X1, Y, DECK - 4)], 3),
    crease: open([P(X0 + 2, Y - 1, TOP - 0.6), P(X1 - 1.5, Y - 1, TOP - 0.6), P(X1 - 1.5, 2, TOP - 0.6)]),
  });
  // on its side: the skirt rail, and a house for what it moves
  const s = side(Y);
  mk("path", {
    class: "nf lo",
    d: seg(s([XB + 2, DECK + 2]), s([X1 - 2, DECK + 2])) + open([[56, 43], [56, 28], [76, 28], [76, 43]].map(s)) + poly([[52, 43], [66, 55], [80, 43]].map(s))
      + open([[63, 28], [63, 37], [69, 37], [69, 28]].map(s)),
  }, box.g);
  // the wheels
  const disc = (x, y, r) => { const c = []; for (let i = 0; i < 32; i++) { const t = (i / 32) * Math.PI * 2; c.push(P(x + r * Math.cos(t), y, 9.5 + r * Math.sin(t))); } return c; };
  for (const x of [16, 84]) {
    const w = solid(g);
    put(w, { sil: poly(hull(disc(x, Y + 2, 9.5).concat(disc(x, Y - 3, 9.5)))), crease: poly(disc(x, Y + 2, 8.2)) });
    mk("path", { class: "nf lo", d: poly(disc(x, Y + 2, 3.6)) }, w.g);
  }
  // the load behind the opening
  const back = mk("g", {}, g), O = (y, z) => P(X1, y, z);
  mk("path", { d: poly([O(OY0, DECK), O(OY1, DECK), O(OY1, OZ), O(OY0, OZ)]) }, back);
  mk("path", { class: "nf lo", d: seg(O(OY0, DECK), P(X1 - (OY1 - OY0), OY0, DECK)) }, back);
  const crate = (x0, y0, x1, y1, z0, z1) => {
    const [r, i] = rings(x0, y0, x1, y1, 0.8, 0.7), b = solid(back), m = (y0 + y1) / 2;
    put(b, prism(P, front, r, i, z0, z1));
    mk("path", { class: "nf lo", d: open([P(x0 + 0.5, m, z1), P(x1, m, z1), P(x1, m, z1 - 4)]) }, b.g);
  };
  crate(87, 6, 102, 20, DECK, DECK + 15);
  crate(90, 7.5, 101, 17.5, DECK + 15, DECK + 25);
  crate(96, 21, 102, 27.5, DECK, DECK + 11);

  const door = mk("path", { class: "sil" }, g), slats = mk("path", { class: "nf lo" }, g), ramp = solid(g), treads = mk("path", { class: "nf lo" }, ramp.g);
  let last = "";
  function draw(deg) {
    const key = deg.toFixed(2) + "," + len;
    if (key === last) return;
    last = key;
    const flat = 90 + (Math.asin((DECK - 2) / len) * 180) / Math.PI, a = rad(90 - Math.min(deg, flat)), t = clamp((deg - 12) / (flat - 24), 0, 1);
    const z = lerp(DECK + 4, OZ - 6, t), d = [];
    door.setAttribute("d", poly([O(OY0, z), O(OY1, z), O(OY1, OZ), O(OY0, OZ)]));
    for (let q = z + 2; q < OZ - 1; q += 7) d.push(seg(O(OY0 + 1, q), O(OY1 - 1, q)));
    slats.setAttribute("d", d.join(""));
    // the ramp, hinged at the deck's edge: r out along it, h across its thickness
    const at = (r, y, h) => P(X1 + 1 + r * Math.cos(a) - h * Math.sin(a), y, DECK - 1 + r * Math.sin(a) + h * Math.cos(a));
    const pts = [];
    for (const h of [0, 2.4]) for (const c of fillet([[0, 6], [len, 6], [len, 36], [0, 36]], [0.5, 2, 2, 0.5], 4)) pts.push(at(c[0], c[1], h));
    const seen = Math.cos(a) * 0.866 - Math.sin(a) * 0.612 > 0 ? 2.4 : 0;
    put(ramp, { sil: poly(hull(pts)), crease: poly([at(1.5, 8, seen), at(len - 1.5, 8, seen), at(len - 1.5, 34, seen), at(1.5, 34, seen)]) });
    const tr = [];
    for (let r = 7; r < len - 4; r += 6) tr.push(seg(at(r, 11, seen), at(r, 31, seen)));
    treads.setAttribute("d", tr.join(""));
  }

  const ang = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = -1;
    if (p) { const [x, y] = unproj(C, p[0], p[1], DECK); if (x > -90 && x < 170 && y > -90 && y < Y + 24) t = clamp((x - 10) / 110, 0, 1); }
    ang.t = t < 0 ? REST : lerp(52, 90 + (Math.asin((DECK - 2) / len) * 180) / Math.PI, t);
    read.textContent = t < 0 ? "rest" : Math.round(ang.t) + "°";
    B.wake();
  }
  ramp.sil.classList.add("hi");
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { len = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "movingtruck",
  means: "A removals truck from behind: the pointer drops its ramp to the road, and the door rolls up over the packed boxes.",
  rules: [1, 3, 5, 6],
  range: [38, 46, 52],
  tour: [[140, 170], [215, 200], [273, 245], null],
  mount,
});
