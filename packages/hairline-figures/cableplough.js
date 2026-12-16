/**
 * Cable plough: a tracked tractor dragging a deep plough blade behind it,
 * with a cable drum standing on its deck. The cable runs off the drum and
 * down the back of the blade into the cut. The lower the pointer sits over
 * the machine, the deeper the blade digs, on a spring, and the drum turns as
 * it pays the cable out. At rest the blade runs shallow, bright. The slider
 * is how deep the blade can go.
 *
 * The pattern: a part following the pointer (spring); the hit is the
 * pointer's screen height inside the figure's fixed box.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 8, MIN = 3, DY = 18, BW = 2.4, DX = 15, DZ = 32, DR = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.75);
  const pts = [[96, DY, 0], [0, 0, 0], [56, 0, 0], [0, 36, 0], [12, 18, 40], [DX, DY, DZ + DR], [76, DY, -40], [70, DY, -40]];
  fit(C, pts, 200, 158);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  block(0, 0, 56, 9, 6, 1.5, 0, 12);                                         // far track
  block(6, 8, 52, 28, 3, 1.5, 9, 22);                                        // body
  block(0, 27, 56, 36, 6, 1.5, 0, 12);                                       // near track
  const tread = [];
  for (let x = 10; x <= 46; x += 9) tread.push(seg(P(x, 36, 2), P(x, 36, 10)));
  mk("path", { class: "lo nf", d: tread.join("") }, g);
  block(6, 10, 24, 26, 3, 1.5, 22, 40);                                      // cab
  // the drum: a cylinder across the deck, on two cheeks
  mk("path", { class: "nf", d: seg(P(DX, 9, 22), P(DX, 9, DZ)) + seg(P(DX, 27, 22), P(DX, 27, DZ)) }, g);
  const ring = (r, y, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(DX + r * Math.cos(a), y, DZ + r * Math.sin(a)); });
  mk("path", { class: "sil", d: poly(hull(ring(DR, 10).concat(ring(DR, 26)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(DR - 1.2, 26)) + poly(ring(3, 26, 16)) }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf", d: seg(P(50, DY - 3, 16), P(61, DY - 3, 18)) + seg(P(50, DY + 3, 12), P(61, DY + 3, 14)) }, g); // hitch
  mk("path", { class: "dash", d: seg(P(70, DY, 0), P(96, DY, 0)) }, g);    // the cut, closed behind the blade
  const blade = mk("path", { class: "sil hi" }, g), bladeCr = mk("path", { class: "nf lo" }, g);
  const cable = mk("path", { class: "nf lo" }, g);

  const depth = spring(REST);
  let last = NaN;
  function profile(y, D) {
    const pts2 = [[59, 20], [65, 20], [68 + D * 0.18, -D + 2], [63 + D * 0.18, -D]];
    return fillet(pts2, [1.2, 1.2, 1, 1.5], 4).map(([x, z]) => [x, y, z]);
  }
  function draw(D) {
    if (D === last) return;
    last = D;
    const near = profile(DY + BW / 2, D), far = profile(DY - BW / 2, D);
    blade.setAttribute("d", poly(hull(near.concat(far).map((p) => P(...p)))));
    bladeCr.setAttribute("d", open(near.slice(4, 15).map((p) => P(...p))));
    const bx = 67 + D * 0.18;
    cable.setAttribute("d", open([P(DX + DR, DY, DZ), P(65, DY, 21), P(bx, DY, -D + 3), P(bx + 6, DY, -D + 2)]));
    const a0 = D * 0.22;
    let s = "";
    for (let k = 0; k < 3; k++) { const a = a0 + (k * 2 * Math.PI) / 3; s += seg(P(DX + 3 * Math.cos(a), 26, DZ + 3 * Math.sin(a)), P(DX + (DR - 1.6) * Math.cos(a), 26, DZ + (DR - 1.6) * Math.sin(a))); }
    spokes.setAttribute("d", s);
  }

  const B = register(stage, (dt) => { const m = stepS(depth, dt); draw(depth.x); return m; });
  bag.add(B.unregister);

  const sp = pts.map((p) => P(...p));
  const X0 = Math.min(...sp.map((p) => p[0])) - 8, X1 = Math.max(...sp.map((p) => p[0])) + 8;
  const Y0 = Math.min(...sp.map((p) => p[1])) - 8, Y1 = Math.max(...sp.map((p) => p[1])) + 8;
  function aim([sx, sy]) {
    if (sx < X0 || sx > X1 || sy < Y0 || sy > Y1) return leave();
    const t = clamp((sy - Y0) / (Y1 - Y0), 0, 1);
    depth.t = MIN + t * (max - MIN);
    read.textContent = (depth.t / 20).toFixed(1) + " m";
    B.wake();
  }
  function leave() { depth.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (depth.t > REST) depth.t = Math.min(depth.t, max); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "cableplough",
  means: "A tracked cable plough: the lower the pointer, the deeper its blade digs, and the drum on its deck turns to pay the cable out.",
  rules: [1, 3, 5, 8],
  range: [20, 30, 40],
  tour: [[180, 130], [230, 200], [262, 265], null],
  mount,
});
