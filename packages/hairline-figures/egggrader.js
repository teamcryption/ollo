/**
 * Egg grader: a roller conveyor on four legs, a chute down from it into each
 * of four grading pads, small to extra large, and an egg of that size riding
 * the rollers above each chute. The pointer picks a lane by where it is
 * along the grader: that egg rolls down its chute onto the pad, and the eggs
 * beside it jostle on the rollers, staggered from it. At rest one egg is
 * half way down its chute, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the lane
 * whose resting pad is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, hull, lerp, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, CX = [10, 31, 53, 76], ER = [3.4, 3.9, 4.4, 4.9], PW = [6, 7, 8, 9];
const TOP = 30, CY = 6, PY0 = 20, PY1 = 36, PZ = 3, FAV = 2, GRADE = ["S", "M", "L", "XL"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-6, -2, 0], [88, 14, 0], [88, PY1, 0], [-6, PY1, 0], [-6, 0, TOP + 12], [88, 0, TOP + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // legs, the conveyor frame with its rollers, the chutes, then the pads nearest
  for (const [x, y] of [[0, 0.5], [78, 0.5], [0, 8.5], [78, 8.5]]) {
    const [r, i] = rings(x, y, x + 3, y + 3, 1.2, 0.5);
    put(solid(g), prism(P, front, r, i, 0, TOP - 4));
  }
  const [fr, fi] = rings(-5, 0, 86, 12, 2.5, 1.2);
  put(solid(g), prism(P, front, fr, fi, TOP - 4, TOP));
  let rol = "";
  for (let x = -1; x <= 82; x += 4.5) rol += seg(P(x, 1.4, TOP), P(x, 10.6, TOP));
  mk("path", { class: "nf lo", d: rol }, g);
  let ch = "";
  CX.forEach((cx, k) => { for (const o of [-ER[k] - 1, ER[k] + 1]) ch += seg(P(cx + o, 12, TOP - 2), P(cx + o, PY0 + 2, PZ)); });
  mk("path", { class: "nf lo", d: ch }, g);
  CX.forEach((cx, k) => { const [r, i] = rings(cx - PW[k], PY0, cx + PW[k], PY1, 3, 1.2); put(solid(g), prism(P, front, r, i, 0, PZ)); });

  // an egg: an ellipsoid lying along x, a touch fuller at one end, drawn as its hull
  const eggs = CX.map((cx, k) => ({ k, cx, r: ER[k], sil: mk("path", { class: "sil" }, g), t: tween(k === FAV ? 0.5 : 0), j: tween(0), last: "" }));
  function draw(e, t, j) {
    const key = t.toFixed(3) + "," + j.toFixed(3);
    if (key === e.last) return;
    e.last = key;
    const r = e.r, y = lerp(CY, (PY0 + PY1) / 2, t), z = lerp(TOP + r * 0.8, PZ + r * 0.8, t) + j;
    const pts = [];
    for (let u = 0; u <= 12; u++) {
      const s = -1 + (2 * u) / 12, w = r * Math.sqrt(Math.max(0, 1 - s * s)) * (1 + 0.12 * s);
      for (let v = 0; v < 12; v++) { const a = (v / 12) * Math.PI * 2; pts.push(P(e.cx + s * r * 1.3, y + w * Math.cos(a), z + w * 0.8 * Math.sin(a))); }
    }
    e.sil.setAttribute("d", poly(hull(pts)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const e of eggs) { draw(e, tval(e.t, now), tval(e.j, now)); if (!tdone(e.t, now) || !tdone(e.j, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The lane whose resting pad is nearest the pointer's x on screen; -1 off the grader. */
  const mids = CX.map((cx) => P(cx, (PY0 + PY1) / 2, PZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && sy > mids[best][1] - 110 && sy < mids[best][1] + 30 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    eggs.forEach((e, k) => {
      const d = Math.abs(k - a), delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(e.t, a < 0 ? (k === FAV ? 0.5 : 0) : d === 0 ? 1 : 0, now, delay);
      tset(e.j, a < 0 || d === 0 ? 0 : d === 1 ? 5 : 2.5, now, delay);
      e.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "grade " + GRADE[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "egggrader",
  means: "An egg grader: the egg above the lane under the pointer rolls down onto its size pad, and the others jostle on the rollers.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[119, 189], [204, 231], [249, 254], null],
  mount,
});
