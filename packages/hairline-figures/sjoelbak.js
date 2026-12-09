/**
 * Sjoelbak: a long Dutch shuffleboard with raised rails, a gate bar with four
 * openings at the far end and four compartments behind it, two discs already
 * scored. The pointer picks a gate by where it stands across the board: the
 * waiting disc slides down to that gate's mouth. At rest the disc waits
 * part-way down, bright. The slider is where it waits.
 *
 * The pattern: one of many in a single row (riffle), picked on the board plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, poly, prism, proj, rings, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BL = 170, BW = 44, BZ = 4, GX0 = 30, GX1 = 35, GH = 7, NG = 4, GW = BW / NG, DR = 3.6;
const PTS = [2, 4, 3, 1];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let restX = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-3, -3, 0], [BL, BW + 3, 0], [BL, -3, 0], [-3, BW + 3, 0], [-3, -3, BZ + 8], [-3, BW + 3, BZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s;
  };

  box(-3, -3, BL, BW + 3, 0, BZ, 3, 1.4);
  box(-3, -3, BL, 0, BZ, BZ + 4);
  box(-3, 0, 0, BW, BZ, BZ + 8);
  for (let k = 1; k < NG; k++) box(2, k * GW - 0.6, GX0, k * GW + 0.6, BZ, BZ + 3, 0.5, 0.2);
  // two discs already scored, lying in their compartments
  for (const [x, k] of [[12, 1], [9, 3]]) {
    const s = solid(g); put(s, prism(P, front, disc(x, (k + 0.5) * GW, DR), disc(x, (k + 0.5) * GW, DR - 1), BZ, BZ + 1.8));
  }
  // the gate bar, its four openings on the face toward the thrower
  box(GX0, 0, GX1, BW, BZ, BZ + GH);
  const holes = [];
  for (let k = 0; k < NG; k++) {
    const c = (k + 0.5) * GW, w = 4.4, top = BZ + 3.6;
    const pts = fillet([[c - w, BZ], [c - w, top], [c + w, top], [c + w, BZ]].map(([y, z]) => P(GX1, y, z)), [0.2, 1.4, 1.4, 0.2]);
    holes.push(mk("path", { class: "nf lo", d: poly(pts) }, g));
  }

  const dg = solid(g);
  dg.sil.classList.add("hi");
  box(-3, BW, BL, BW + 3, BZ, BZ + 4);
  const dx = tween(restX), dy = tween(27);
  let last = "";
  function draw(x, y) {
    const key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === last) return;
    last = key;
    put(dg, prism(P, front, disc(x, y, DR), disc(x, y, DR - 1), BZ, BZ + 1.8));
  }

  const B = register(stage, (_dt, now) => {
    draw(tval(dx, now), tval(dy, now));
    return !tdone(dx, now) || !tdone(dy, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, BZ);
    if (wx < -3 || wx > BL || wy < -3 || wy > BW + 3) return -1;
    return clamp(Math.floor(wy / GW), 0, NG - 1);
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    act = a;
    const now = performance.now();
    if (a < 0) { tset(dx, restX, now, 0); tset(dy, 27, now, 0); }
    else { tset(dx, GX1 + DR + 0.6, now, 0); tset(dy, (a + 0.5) * GW, now, 0); }
    read.textContent = a < 0 ? "rest" : PTS[a] + (PTS[a] === 1 ? " pt" : " pts");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { restX = v; if (act < 0) setActive(-1, true); }, destroy: bag.dispose };
}

hairline({
  name: "sjoelbak",
  means: "A Dutch shuffleboard: the waiting disc slides down the board to the gate under the pointer, worth its points.",
  rules: [1, 5, 6, 8],
  range: [70, 110, 150],
  tour: [[226, 175], [272, 230], [130, 108], null],
  mount,
});
