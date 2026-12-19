/**
 * Logging truck: a cab and hood on a long chassis, three bunks across its
 * bed, each with a stake standing at either end, and five logs stacked
 * between them. The pointer is the release: the stakes nearest it fold down
 * outward the farthest, the others less, spreading out from the pointer. At
 * rest every stake stands, leaning a touch, the middle pair bright.
 *
 * The pattern: a discrete choice (which bunk, by screen x of its rest
 * centre) with a stagger by distance; each bunk's fold is a tween.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, seg, unproj, tween, tset, tval, tdone, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = [-46, -14, 18], BZ = 15, SY = 14, SL = 22, REST = 6, FOLD = [82, 58, 36], STEP = 45, FAV = 1;
const LOGS = [[-9, 0], [0, 0], [-4.5, 1], [9, 0], [4.5, 1]], LR = 4.6, L0 = -60, L1 = 40;

function wheel(P, x, y, r) {
  const face = (o, rr) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x + Math.cos(t) * rr, y + o, r + Math.sin(t) * rr); });
  const s = y > 0 ? 1 : -1;
  return { sil: poly(hull(face(s * 1.5, r).concat(face(-s * 1.5, r)))), crease: poly(face(s * 1.5, r * 0.4)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const reach = SY + SL * Math.sin(rad(FOLD[0]));
  fit(C, [[L0 - 4, -reach, 0], [90, reach, 0], [L0 - 4, reach, 0], [90, -reach, 0], [54, 0, 42], [L0, 0, BZ + SL]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const AXL = [-50, -38, 76];
  for (const x of AXL) put(solid(g), wheel(P, x, -12, 7));
  put(solid(g), prism(P, front, ...rings(-62, -10, 88, 10, 2, 0.9), 9, 13));
  for (const x of BX) put(solid(g), prism(P, front, ...rings(x - 2.5, -SY - 1, x + 2.5, SY + 1, 1.2, 0.6), 13, BZ));
  const farStakes = mk("path", { class: "nf sil" }, g);
  for (const [y, row] of LOGS) {
    const z = BZ + LR + row * LR * 1.7;
    const end = (x, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
    mk("path", { class: "sil", d: poly(hull(end(L0, LR).concat(end(L1, LR)))) }, g);
    mk("path", { class: "nf lo", d: poly(end(L1, LR - 0.8)) + poly(end(L1, LR * 0.4)) }, g);
  }
  const bunks = BX.map((x, i) => ({ i, x, tw: tween(REST), drawn: NaN, near: mk("path", { class: "nf sil" }, g), sx: P(x, 0, BZ)[0] }));
  put(solid(g), prism(P, front, ...rings(52, -13, 72, 13, 3, 1.2), 13, 42));
  mk("path", { class: "nf lo", d: poly([P(72, -10, 28), P(72, 10, 28), P(72, 10, 38), P(72, -10, 38)]) + poly([P(57, 13, 28), P(68, 13, 28), P(68, 13, 38), P(57, 13, 38)]) }, g);
  put(solid(g), prism(P, front, ...rings(72, -11, 88, 11, 3, 1.2), 13, 28));
  for (const x of AXL) put(solid(g), wheel(P, x, 12, 7));

  const stake = (x, s, a) => seg(P(x, s * SY, BZ), P(x, s * (SY + SL * Math.sin(a)), BZ + SL * Math.cos(a)));
  function draw(now) {
    let changed = false;
    for (const b of bunks) {
      const a = tval(b.tw, now);
      if (Math.abs(a - b.drawn) < 1e-3) continue;
      b.drawn = a; changed = true;
      b.near.setAttribute("d", stake(b.x, 1, rad(a)));
    }
    if (changed) farStakes.setAttribute("d", bunks.map((b) => stake(b.x, -1, rad(b.drawn))).join(""));
  }
  const B = register(stage, (dt, now) => { draw(now); return bunks.some((b) => !tdone(b.tw, now)); });
  bag.add(B.unregister);

  let pick = -1;
  function retarget() {
    const now = performance.now();
    for (const b of bunks) {
      const t = pick < 0 ? REST : FOLD[Math.abs(b.i - pick)] * value;
      tset(b.tw, Math.min(t, 88), now, pick < 0 ? 0 : Math.abs(b.i - pick) * STEP);
      b.near.classList.toggle("hi", pick < 0 ? b.i === FAV : b.i === pick);
    }
    read.textContent = pick < 0 ? "rest" : Math.round(Math.min(FOLD[0] * value, 88)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      let k = -1;
      if (Math.hypot(x, y) < 130) { let bd = Infinity; for (const b of bunks) { const d = Math.abs(b.sx - p[0]); if (d < bd) { bd = d; k = b.i; } } }
      if (k !== pick) { pick = k; retarget(); }
    },
    leave: () => { pick = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw(performance.now());
  return {
    set: (v) => { value = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "loggingtruck",
  means: "A logging truck with logs between its bunk stakes: the stakes nearest the pointer fold down to release the load.",
  rules: [1, 2, 3, 5, 8],
  range: [0.5, 1, 1.07],
  tour: [[141, 122], [200, 170], [260, 200], null],
  mount,
});
