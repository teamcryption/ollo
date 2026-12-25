/**
 * Medical drone: the top floor of a building, windows round its two near
 * faces, a parapet, a rooftop plant unit, and a round landing pad with a
 * heart marked on it. A four-rotor drone carries a medical case, a capsule
 * on its side, under its body. The pointer's distance from the pad is the
 * drone's height: over the pad it settles onto its skids, further out it
 * climbs, on a spring. At rest it hovers, the case bright.
 * The slider is how high it climbs.
 *
 * The pattern: one continuous value from the pointer on the roof plane (spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 76, BY = 64, BZ = 34, PC = [38, 32], PR = 17, PADZ = BZ + 1.4, LAND = PADZ + 11, REST = 0.55;
const CAM = [0.6124, 0.6124, 0.5];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
function plate(P, o, U, W, w, h, r, t, Nv, b = 0.5) {
  const at = (q) => add(add(o, U, q.u), W, q.v);
  const top = rrect(0, 0, w, h, r, 3).map(at), bot = top.map((p) => add(p, Nv, -t));
  let ins = rrect(b, b, w - b, h - b, Math.max(0.2, r - b), 3).map(at);
  if (Nv[0] * CAM[0] + Nv[1] * CAM[1] + Nv[2] * CAM[2] < 0) ins = ins.map((p) => add(p, Nv, -t));
  return { sil: poly(hull(top.concat(bot).map((p) => P(...p)))), crease: poly(ins.map((p) => P(...p))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let climb = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, 0], [BX, 0, 0], [0, BY, 0], [BX, BY, 0], [PC[0] - 20, PC[1] - 20, LAND + 38 + 7], [PC[0] + 20, PC[1] + 20, LAND + 38]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts) => poly(pts.map((p) => P(...p)));

  // the building's top floor: windows on both near faces, the parapet's inner edge, a plant unit
  const bld = box(0, 0, BX, BY, 0, BZ, 3, 1.2);
  let wins = "";
  for (let k = 0; k < 4; k++) wins += face(rrect(6 + k * 18, 10, 18 + k * 18, 24, 1.5, 2).map((q) => [q.u, BY + 0.1, q.v]));
  for (let k = 0; k < 3; k++) wins += face(rrect(6 + k * 20, 10, 18 + k * 20, 24, 1.5, 2).map((q) => [BX + 0.1, q.u, q.v]));
  wins += face(rrect(4, 4, BX - 4, BY - 4, 2, 3).map((q) => [q.u, q.v, BZ]));
  mk("path", { class: "nf lo", d: wins }, bld.g);
  box(6, 6, 20, 20, BZ, BZ + 7, 2, 0.8);

  // the pad with its heart
  const pad = solid(g);
  put(pad, prism(P, front, disc(PC[0], PC[1], PR, 40), disc(PC[0], PC[1], PR - 1.2, 40), BZ, PADZ));
  const hu = [0.7071, -0.7071, 0], hv = [-0.7071, -0.7071, 0], heart = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2, u = 16 * Math.sin(t) ** 3, v = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    heart.push(P(...add(add([PC[0], PC[1], PADZ], hu, u * 0.42), hv, v * 0.42)));
  }
  mk("path", { class: "nf lo", d: poly(heart) + face(ringPts(PR - 4)) }, pad.g);
  function ringPts(r) { return circ(r, 40).map((q) => [PC[0] + q.u, PC[1] + q.v, PADZ]); }

  // the drone: far skid, legs, the case, near skid, arms, rotors, body
  const names = ["skidA", "legs", "case", "skidB", "arms", "r0", "r1", "r2", "r3", "body"];
  const D = {};
  names.forEach((n) => { D[n] = n === "legs" || n === "arms" ? mk("g", {}, g) : solid(g); });
  const legs = [0, 1, 2, 3].map(() => solid(D.legs)), arms = [0, 1, 2, 3].map(() => solid(D.arms));
  const capsule = mk("path", { class: "nf lo" }, D.case.g);
  const tips = [[-17, 0], [0, -17], [0, 17], [17, 0]];

  const alt = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const z = LAND + v * 38 * climb, [cx, cy] = PC;
    [[D.skidA, cy - 9], [D.skidB, cy + 9]].forEach(([s, y]) => put(s, prism(P, front, ...rings(cx - 10, y - 1, cx + 10, y + 1, 1, 0.4), z - 11, z - 9.6)));
    [[-6, -9], [6, -9], [-6, 9], [6, 9]].forEach(([dx, dy], i) => put(legs[i], prism(P, front, ...rings(cx + dx - 0.8, cy + dy - 0.8, cx + dx + 0.8, cy + dy + 0.8, 0.5, 0.2), z - 10, z)));
    put(D.case, prism(P, front, ...rings(cx - 7, cy - 6.5, cx + 7, cy + 6.5, 1.8, 0.7), z - 10, z - 0.6));
    capsule.setAttribute("d", face(rrect(cx - 4.4, z - 7, cx + 4.4, z - 3.6, 1.7, 3).map((q) => [q.u, cy + 6.55, q.v])));
    tips.forEach(([dx, dy], i) => {
      const L = Math.hypot(dx, dy), U = [dx / L, dy / L, 0], W = [-dy / L, dx / L, 0];
      put(arms[i], plate(P, add([cx, cy, z + 3.6], W, -1), U, W, L, 2, 1, 1.6, [0, 0, 1]));
      put(D["r" + i], prism(P, front, disc(cx + dx, cy + dy, 7.5, 28), disc(cx + dx, cy + dy, 6.6, 28), z + 4, z + 4.8));
    });
    put(D.body, prism(P, front, ...rings(cx - 6.5, cy - 6.5, cx + 6.5, cy + 6.5, 4, 1.3), z, z + 5.5));
  }
  D.case.sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(alt, dt); draw(alt.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the roof plane, its distance from the pad's centre
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BZ), d = Math.hypot(x - PC[0], y - PC[1]);
    const on = x > -12 && x < BX + 12 && y > -12 && y < BY + 12;
    alt.t = on ? clamp((d - 5) / 32, 0, 1) : REST;
    read.textContent = on ? Math.round(alt.t * 30 * climb) + " m" : "rest";
    B.wake();
  }
  function leave() { alt.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { climb = v; last = NaN; draw(alt.x); }, destroy: bag.dispose };
}

hairline({
  name: "medicaldrone",
  means: "A drone with a medical case over a rooftop pad: near the pad it lands on its skids, further out it climbs.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[300, 190], [200, 174], [120, 205], null],
  mount,
});
