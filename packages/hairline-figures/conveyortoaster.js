/**
 * Conveyor toaster: a long oven tunnel with a chain belt running through it,
 * the belt jutting out at both ends, a dial on the side and an arched mouth
 * on the out-feed end. One slice of bread stands on the belt. The pointer is
 * where the slice should be: the belt carries it along, on a spring, into the
 * tunnel and out again, and the chain's rungs roll with it. At rest the slice
 * waits on the in-feed, bright. The slider is how far the belt may carry it.
 *
 * The pattern: a continuous position (terrain's spring, along one axis); the
 * hit is on a fixed plane over the belt, and the slice's paint order follows
 * which side of the tunnel it is on.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX0 = -46, BX1 = 106, BY0 = 2, BY1 = 24, BZ = 10, TX0 = 16, TX1 = 64, TY0 = -5, TY1 = 31, TH = 40;
const REST = -28, SW = 3.2, PITCH = 7, XMIN = BX0 + 6, XMAX = BX1 - 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[BX0, BY0, BZ - 3], [BX1, BY1, BZ - 3], [BX0, BY1, BZ - 3], [BX1, BY0, BZ - 3], [TX0, TY0, TH], [TX1, TY1, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the in-feed belt, far of the tunnel; its rungs; then the tunnel; then the out-feed belt
  const belt = (x0, x1) => { const [r, i] = rings(x0, BY0, x1, BY1, 3, 1); const s = solid(g); put(s, prism(P, front, r, i, BZ - 3, BZ)); return s; };
  const beltL = belt(BX0, TX0 + 10);
  const rungsL = mk("path", { class: "nf lo" }, beltL.g);
  const sliceFar = mk("g", {}, g);
  const tunnel = solid(g);
  { const [r, i] = rings(TX0, TY0, TX1, TY1, 7, 1.6); put(tunnel, prism(P, front, r, i, 0, TH)); }
  // the mouth on the out-feed end, and the browning dial on the side facing us
  const mouth = fillet([[BY0 - 1, BZ], [BY0 - 1, BZ + 22], [BY1 + 1, BZ + 22], [BY1 + 1, BZ]], [0.5, 5, 5, 0.5], 4).map(([y, z]) => [TX1, y, z]);
  const dial = circ(4.5, 24).map((s) => P(TX1 - 12 + s.u, TY1, 22 + s.v));
  mk("path", { class: "nf lo", d: open(mouth.map((p) => P(...p))) + poly(dial) + seg(P(TX1 - 12, TY1, 22), P(TX1 - 12, TY1, 26.5)) }, tunnel.g);
  const beltR = belt(TX1, BX1);
  const rungsR = mk("path", { class: "nf lo" }, beltR.g);
  const sliceNear = mk("g", {}, g);

  // the slice: a bread profile in the y–z plane, rounded crown, given a thickness along x
  const slice = { sil: mk("path", { class: "sil hi" }, sliceFar), cr: mk("path", { class: "nf lo" }, sliceFar) };
  function profile(x) {
    const z0 = BZ, zt = BZ + 18, zs = BZ + 11;
    const pts = [[5, z0], [21, z0], [21, zs - 2], [22.5, zs], [20, zt], [6, zt], [3.5, zs], [5, zs - 2]];
    return fillet(pts, [0.5, 0.5, 2, 3, 4.5, 4.5, 3, 2], 4).map(([y, z]) => [x, y, z]);
  }
  const sx = spring(REST);
  let last = NaN, side = "";
  function draw() {
    const x = sx.x;
    if (x === last) return;
    last = x;
    const near = profile(x + SW / 2), far = profile(x - SW / 2);
    slice.sil.setAttribute("d", poly(hull(near.concat(far).map((p) => P(...p)))));
    slice.cr.setAttribute("d", open(near.filter((p) => p[2] > BZ + 0.5).map((p) => P(...p))));
    const s = x > TX1 ? "near" : "far";
    if (s !== side) { side = s; (s === "near" ? sliceNear : sliceFar).append(slice.sil, slice.cr); }
    // inside the tunnel the slice is hidden, so the tunnel takes the bright
    const inside = x > TX0 + SW && x < TX1;
    slice.sil.classList.toggle("hi", !inside);
    tunnel.sil.classList.toggle("hi", inside);
    // the chain rolls with the slice
    const ph = ((x % PITCH) + PITCH) % PITCH, l = [], r = [];
    for (let k = Math.floor(BX0 / PITCH) - 1; k * PITCH < BX1; k++) {
      const rx = k * PITCH + ph;
      if (rx < BX0 + 3 || rx > BX1 - 3) continue;
      const d = seg(P(rx, BY0 + 1.5, BZ), P(rx, BY1 - 1.5, BZ));
      if (rx < TX0 + 1) l.push(d); else if (rx > TX1 + 1) r.push(d);
    }
    rungsL.setAttribute("d", l.join(""));
    rungsR.setAttribute("d", r.join(""));
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(sx, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed plane over the belt, read along x
  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, BZ + 9);
    if (x < BX0 - 6 || x > BX1 + 6 || y < TY0 - 12 || y > TY1 + 12) return null;
    return clamp(x, Math.max(XMIN, REST - reach), Math.min(XMAX, REST + reach));
  }
  let act = undefined;
  function setTarget(t) {
    if (t === act) return;
    act = t;
    sx.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : Math.round(clamp((t - TX0) / (TX1 - TX0), 0, 1) * 60) + "s";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(hit(p)), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "conveyortoaster",
  means: "A conveyor toaster: the chain belt carries the slice through the oven tunnel toward the pointer, and out the other end.",
  rules: [1, 3, 6, 8],
  range: [40, 100, 140],
  tour: [[120, 112], [215, 144], [284, 179], null],
  mount,
});
