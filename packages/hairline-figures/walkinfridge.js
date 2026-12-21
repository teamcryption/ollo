/**
 * Walk-in fridge: an insulated cold room with its cooling unit on the roof,
 * a low threshold and a heavy door hinged on the front wall; through the
 * doorway, shelves of crates. The pointer swings the door: the further along
 * the wall it goes, the wider the door opens, on its own spring, and the
 * read-out warms. At rest the door stands ajar, bright. The slider is how far
 * the door can swing.
 *
 * The pattern: a continuous answer (a spring on one angle); the hit is on a
 * fixed plane at the door's mid height.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 0, X1 = 70, Y1 = 50, H = 56, DA = 12, DB = 40, DH = 46, W = DB - DA, T = 3, REST = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[X0, 0, 0], [X1, 0, 0], [X1, Y1, 0], [X0, Y1, 0], [40, 8, 68], [4, 80, DH], [4, 80, 0], [X0, 0, H]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const face = (pts, r) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));

  // the room, its panel seams, and the cooling unit on the roof with its fan
  const room = box(g, X0, 0, X1, Y1, 0, H, 3, 1.4);
  let seams = "";
  for (const x of [48, 60]) seams += seg(P(x, Y1, 2), P(x, Y1, H - 2));
  for (const y of [16, 33]) seams += seg(P(X1, y, 2), P(X1, y, H - 2));
  mk("path", { class: "nf lo", d: seams }, room.g);
  const unit = box(g, 34, 6, 62, 30, H, H + 12, 2.5, 1);
  const fan = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; fan.push(P(62, 18 + 7 * Math.cos(a), H + 6 + 4.5 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(fan) + seg(P(62, 11, H + 6), P(62, 25, H + 6)) }, unit.g);
  box(g, 26, 16, 30, 20, H, H + 6, 1, 0.4);
  // the doorway: its frame, the shelving and the crates seen through it
  mk("path", { class: "nf", d: face([[DA, Y1, 0.5], [DB, Y1, 0.5], [DB, Y1, DH], [DA, Y1, DH]], 1.5) }, g);
  let sh = "";
  for (const z of [3, 15, 27, 39]) sh += seg(P(DA + 1, Y1, z), P(DB - 1, Y1, z));
  sh += seg(P(DA + 2, Y1, 1), P(DA + 2, Y1, DH - 1)) + seg(P(DB - 2, Y1, 1), P(DB - 2, Y1, DH - 1));
  mk("path", { class: "nf lo", d: sh }, g);
  for (const [z, xs] of [[3, [[15, 24], [26, 36]]], [15, [[14, 22], [24, 31]]], [27, [[16, 27]]], [39, [[25, 34]]]]) {
    for (const [a, b] of xs) {
      const c = box(g, a, Y1 - 4, b, Y1 - 0.2, z, z + 7, 1, 0.4);
      mk("path", { class: "nf lo", d: seg(P(a + 1, Y1 - 0.2, z + 4.5), P(b - 1, Y1 - 0.2, z + 4.5)) }, c.g);
    }
  }
  box(g, DA - 3, Y1, DB + 3, Y1 + 8, 0, 1.2, 1.5, 0.6);

  // the door: a thick plate turning about its hinge, with its handle
  const door = mk("g", {}, g), dsil = mk("path", { class: "sil" }, door), dcr = mk("path", { class: "nf lo" }, door), dh = mk("path", { class: "nf sil" }, door);
  const sp = spring(rad(REST));
  let last = NaN;
  function draw(a) {
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const c = Math.cos(a), s = Math.sin(a), nx = -s * T, ny = c * T;
    const at = (u, z, o = 0) => [DA + u * c + (nx * o) / T, Y1 + u * s + (ny * o) / T, z];
    const pts = [];
    for (const u of [0, W]) for (const z of [1, DH - 0.5]) for (const o of [0, T]) pts.push(P(...at(u, z, o)));
    const h = hull(pts);
    dsil.setAttribute("d", poly(fillet(h, h.map(() => 1.4))));
    dcr.setAttribute("d", open([P(...at(1.5, DH - 2, T)), P(...at(W - 1.5, DH - 2, T)), P(...at(W - 1.5, 3, T))]));
    dh.setAttribute("d", seg(P(...at(W - 4, 16, T + 1.6)), P(...at(W - 4, 30, T + 1.6))) + seg(P(...at(W - 4, 16, T)), P(...at(W - 4, 16, T + 1.6))) + seg(P(...at(W - 4, 30, T)), P(...at(W - 4, 30, T + 1.6))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DH / 2);
    if (x < X0 - 6 || x > X1 + 6 || y < -6 || y > 90) return leave();
    const t = clamp((x - X0) / (X1 - X0), 0, 1);
    sp.t = rad(lerp(REST + 8, REST + 8 + (40 + 60 * reach), t));
    dsil.classList.add("hi");
    read.textContent = Math.round(lerp(2, 8, t)) + "°C";
    B.wake();
  }
  function leave() {
    sp.t = rad(REST);
    dsil.classList.add("hi");
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "walkinfridge",
  means: "A walk-in cold room: the pointer swings its heavy door open on a spring, showing the crated shelves, and the read-out warms.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[150, 179], [200, 198], [245, 215], null],
  mount,
});
