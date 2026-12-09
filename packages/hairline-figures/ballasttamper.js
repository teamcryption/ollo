/**
 * Ballast tamper: a rail maintenance machine on two bogies, standing on a
 * short length of track, sleepers on a ballast bed. Between its bogies hangs
 * the tamping unit, its tines either side of both rails. The pointer picks
 * the sleeper nearest it: the unit slides over that sleeper, then drops, the
 * tines squeezing into the ballast round it. At rest the unit is half down
 * over one sleeper, bright. The slider is how deep the tines go.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, SP = 14, K0 = 2, K1 = 8, FAV = 5, RDROP = 0.4, BZ = 21, HZ = 14, TL = 12;
const sx = (k) => k * SP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-10, -28, -5], [150, 28, -5], [150, -28, -5], [-10, 28, -5], [-6, -10, 44], [146, 10, 54], [122, -10, 54]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const [rr, ii] = rings(x0, y0, x1, y1, r, b), s = solid(parent);
    put(s, prism(P, front, rr, ii, z0, z1));
    return s;
  };

  // back to front: ballast, sleepers, tines and rails interleaved by y, the far bogie, the unit, the near bogie, the body
  box(g, -10, -28, 150, 28, -5, 0, 6, 2);
  const sleepers = [];
  for (let k = 0; k < N; k++) sleepers.push(box(g, sx(k) - 3.5, -21, sx(k) + 3.5, 21, 0, 3, 1, 0.5));
  const tg = [mk("path", { class: "nf" }, g)];
  box(g, -10, -12.5, 150, -9.5, 3, 7, 0.8, 0.4);
  tg.push(mk("path", { class: "nf" }, g));
  box(g, -10, 9.5, 150, 12.5, 3, 7, 0.8, 0.4);
  tg.push(mk("path", { class: "nf" }, g));
  const TY = [[-15], [-7, 7], [15]];
  const bogie = (x0) => {
    for (const x of [x0 + 4, x0 + 12]) {
      const pts = [];
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push(P(x + 3.5 * Math.cos(a), 12, 10.5 + 3.5 * Math.sin(a))); }
      mk("path", { class: "sil", d: poly(pts) }, g);
    }
    box(g, x0 - 1, -14, x0 + 17, 14, 11, 17, 2, 1);
    box(g, x0 + 4, -7, x0 + 12, 7, 17, 30, 1.5, 0.8);
  };
  bogie(0);
  const unit = solid(g);
  bogie(124);
  const body = box(g, -6, -10, 146, 10, 30, 44, 4, 1.4);
  mk("path", { class: "nf lo", d: seg(P(-4, 10, 37), P(118, 10, 37)) }, body.g);
  const cab = box(g, 122, -10, 146, 10, 44, 54, 3, 1.2);
  mk("path", { class: "nf lo", d: poly([P(146, -9, 46), P(146, 9, 46), P(146, 9, 52), P(146, -9, 52)]) }, cab.g);

  const wx = tween(sx(FAV)), drop = tween(RDROP);
  let last = "";
  function draw(x, d) {
    const key = x.toFixed(2) + "," + d.toFixed(3) + "," + depth;
    if (key === last) return;
    last = key;
    const L = d * 10 * (depth / 100), zb = BZ - L, off = 7 - 2.5 * d;
    const [r, i] = rings(x - 8, -18, x + 8, 18, 1.5, 0.8);
    put(unit, prism(P, front, r, i, zb, zb + 6));
    tg.forEach((el, j) => el.setAttribute("d", TY[j].map((y) => [x - off, x + off].map((tx) => seg(P(tx, y, zb), P(tx, y, zb - TL))).join("")).join("")));
  }

  let act = -2, at = FAV;
  const B = register(stage, (_dt, now) => {
    if (tdone(wx, now)) tset(drop, act < 0 ? RDROP : 1, now, 0);
    draw(tval(wx, now), tval(drop, now));
    return !tdone(wx, now) || !tdone(drop, now);
  });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed plane through the unit's resting middle, nearest reachable sleeper
  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, HZ);
    if (x < -20 || x > 160 || Math.abs(y) > 50) return -1;
    return clamp(Math.round(x / SP), K0, K1);
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), k = a < 0 ? FAV : a;
    act = a;
    if (k !== at) { at = k; tset(drop, 0, now, 0); }
    tset(wx, sx(k), now, 0);
    sleepers.forEach((s, j) => s.sil.classList.toggle("hi", j === k));
    read.textContent = a < 0 ? "rest" : "sleeper " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "ballasttamper",
  means: "A ballast tamper: its tamping unit slides over the sleeper nearest the pointer and drops, tines squeezing into the ballast.",
  rules: [1, 5, 6, 8],
  range: [30, 100, 100],
  tour: [[148, 142], [217, 176], [252, 194], null],
  mount,
});
