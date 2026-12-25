/**
 * Garage with workshop: a two-storey gabled house with its front door,
 * windows and steps, and beside it a lower garage with its own gable, an
 * up-and-over door, a car nosed up to the door inside and a workbench seen
 * through the side window. The pointer's height lifts the door: it swings
 * out and up on its pivots into a canopy, uncovering the car. At rest it is
 * a third open, bright. The slider is how far the door may lift.
 *
 * The pattern: one continuous value (where), on a spring; the pointer is
 * read against fixed screen heights taken from the rest pose.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, rad, stepS, spring,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DY = 24.3, PZ = 15, SB = -15, ST = 4, DX0 = 6.5, DX1 = 33.5, REST = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-52, -26, -3], [50, 50, -3], [50, -26, -3], [-52, 50, -3], [-48, 0, 52], [20, 43, 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const flat = (pts, cls, r = 1.4) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, g);
  const pane = (x0, x1, z0, z1, y) => flat([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], "lo");
  function roof(x0, y0, x1, y1, ze, zr, alongX, o = 2.5) {
    const e = [[x0 - o, y0 - o, ze], [x1 + o, y0 - o, ze], [x1 + o, y1 + o, ze], [x0 - o, y1 + o, ze]];
    const r = alongX ? [[x0 - o, (y0 + y1) / 2, zr], [x1 + o, (y0 + y1) / 2, zr]] : [[(x0 + x1) / 2, y0 - o, zr], [(x0 + x1) / 2, y1 + o, zr]];
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(e.concat(r).map((p) => P(...p)))));
    const near = alongX ? [e[1], r[1], e[2]] : [e[3], r[1], e[2]];
    s.cr.setAttribute("d", seg(P(...r[0]), P(...r[1])) + open(near.map((p) => P(...p))));
    return s;
  }

  // the plot and the drive
  const plot = box(-54, -28, 52, 52, -3, 0, 6, 2);
  mk("path", { class: "nf lo", d: seg(P(DX0, 27, 0), P(DX0, 48, 0)) + seg(P(DX1, 27, 0), P(DX1, 48, 0)) }, plot.g);

  // the house: walls, gable roof, chimney, windows, front door and steps
  box(-46, -20, -4, 20, 0, 38);
  box(-36, -12, -30, -6, 40, 54, 1, 0.5);
  roof(-46, -20, -4, 20, 38, 52, true);
  pane(-41, -31, 24, 32, 20); pane(-23, -13, 24, 32, 20); pane(-41, -31, 8, 17, 20);
  mk("path", { class: "nf lo", d: seg(P(-36, 20, 24), P(-36, 20, 32)) + seg(P(-18, 20, 24), P(-18, 20, 32)) + seg(P(-36, 20, 8), P(-36, 20, 17)) }, g);
  flat([[-24, 20, 3.8], [-14, 20, 3.8], [-14, 20, 17], [-24, 20, 17]], "");
  box(-26, 20, -12, 27, 0, 2, 1, 0.5); box(-26, 20, -12, 23.5, 2, 3.8, 1, 0.5);

  // the garage: walls, its own gable over the door, the side window with the bench behind it
  box(-2, -20, 42, 24, 0, 24);
  roof(-2, -20, 42, 24, 24, 35, false);
  flat([[42, -12, 9], [42, 8, 9], [42, 8, 18], [42, -12, 18]], "lo");
  mk("path", { class: "nf lo", d: seg(P(42, -12, 12), P(42, 8, 12)) + seg(P(42, -6, 12), P(42, -6, 15)) + seg(P(42, 2, 12), P(42, 2, 16)) }, g);

  // the opening, and the car inside it, nose to the door
  flat([[DX0 - 0.5, 24, 0], [DX1 + 0.5, 24, 0], [DX1 + 0.5, 24, 19.5], [DX0 - 0.5, 24, 19.5]], "lo", 1);
  const cy = 23.8, L = (pts) => open(pts.map(([x, z]) => P(x, cy, z)));
  const lamp = (x) => { const p = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.push(P(x + 1.8 * Math.cos(a), cy, 6.5 + 1.4 * Math.sin(a))); } return poly(p); };
  mk("path", { class: "nf", d: poly(fillet([[9, 1.5], [31, 1.5], [31, 9], [9, 9]].map(([x, z]) => P(x, cy, z)), [1.5, 1.5, 2.5, 2.5], 3)) + L([[11.5, 9], [13.5, 14.5], [26.5, 14.5], [28.5, 9]]) }, g);
  mk("path", { class: "nf lo", d: lamp(12.5) + lamp(27.5) + L([[16, 4], [24, 4]]) + L([[10, 0.2], [10, 1.5]]) + L([[30, 0.2], [30, 1.5]]) + L([[7, 8], [8.4, 8]]) + L([[32.6, 8], [33, 8]]) }, g);

  // the door: a panel on pivots at PZ, its foot swinging out and up
  const door = mk("path", { class: "sil hi" }, g), ribs = mk("path", { class: "nf lo" }, g);
  const pt = (x, s, th) => P(x, DY - s * Math.sin(th), PZ + s * Math.cos(th));
  const arms = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const th = rad(a);
    door.setAttribute("d", poly(fillet([pt(DX0, SB, th), pt(DX1, SB, th), pt(DX1, ST, th), pt(DX0, ST, th)], [1.5, 1.5, 1.5, 1.5], 3)));
    ribs.setAttribute("d", [-11, -7, -3].map((s) => seg(pt(DX0 + 1.5, s, th), pt(DX1 - 1.5, s, th))).join(""));
    arms.setAttribute("d", seg(pt(DX0 + 0.5, -3, th), P(DX0 + 0.5, DY, 9)) + seg(pt(DX1 - 0.5, -3, th), P(DX1 - 0.5, DY, 9)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height on screen between the door's foot and the house's ridge, at rest
  const yb = P(20, DY, 0)[1], yt = P(20, DY, 44)[1], xl = P(-54, 52, 0)[0], xr = P(52, -28, 0)[0];
  function aim(a, live) {
    sp.t = a;
    read.textContent = live ? Math.round(a) + "°" : "rest";
    B.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { if (sx < xl || sx > xr) return aim(REST, false); aim(clamp((yb - sy) / (yb - yt), 0, 1) * max, true); },
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "cargaragehome",
  means: "A house with its garage: the pointer's height lifts the up-and-over door out into a canopy, uncovering the car inside.",
  rules: [1, 3, 5, 8],
  range: [30, 90, 90],
  tour: [[214, 225], [214, 190], [214, 150], null],
  mount,
});
