/**
 * Humanoid: a humanoid robot standing on an oval test track, facing a row of
 * four crates of rising size. The pointer picks a crate along the row: it
 * swings up into the robot's hands, the one it held goes back to its mark,
 * and the neighbours nudge after it. At rest the robot holds the third crate
 * at its chest, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by the crates'
 * rest centres along screen x.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-33, -12, 10, 33], WS = [8, 10, 12, 14], KG = [5, 10, 15, 20], RY = 16, HOLD = [0, 0, 26], REST = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-62, -34, -4], [62, 34, -4], [62, -34, -4], [-62, 34, -4], [0, -10, 64], [0, 0, 46]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(p); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  function tube(el, a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, n = d.map((x) => x / L);
    let u = Math.abs(n[2]) < 0.95 ? [-n[1], n[0], 0] : [1, 0, 0];
    const ul = Math.hypot(...u); u = u.map((x) => x / ul);
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], pts = [];
    for (const c of [a, b]) for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push(P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])))); }
    el.setAttribute("d", poly(hull(pts)));
  }

  // the track: an oval slab with its lane lines
  const tr = solid(g);
  put(tr, prism(P, front, rrect(-62, -34, 62, 34, 30, 12), rrect(-60, -32, 60, 32, 28, 12), -4, 0));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-52, -25, 52, 25, 22, 12), 0)) }, g);
  XS.forEach((x) => mk("path", { class: "nf lo", d: seg(P(x - 9, RY + 9, 0), P(x + 9, RY + 9, 0)) }, g));
  // the robot, facing the crates: feet, legs, hips, torso, neck, head with its visor
  const rg = mk("g", {}, g);
  [-6, 6].forEach((x) => { box(rg, x - 3.5, -14, x + 3.5, -4, 0, 3, 2, 0.8); tube(mk("path", { class: "sil" }, rg), [x, -10, 3], [x * 0.8, -10, 25], 3); });
  box(rg, -8, -14, 8, -6, 22, 28, 3, 1);
  const torso = solid(rg);
  put(torso, prism(P, front, ...rings(-11, -16, 11, -4, 5, 1.4), 28, 48));
  mk("path", { class: "nf lo", d: poly(rrect(-5, 33, 5, 43, 2.5, 4).map((q) => P(q.u, -4, q.v))) }, torso.g);
  tube(mk("path", { class: "sil" }, rg), [0, -10, 48], [0, -10, 52], 2.5);
  const head = box(rg, -6, -15, 6, -4, 52, 63, 4.5, 1.2);
  mk("path", { class: "nf lo", d: open([P(-4, -4, 58), P(4, -4, 58)]) }, head.g);
  const arms = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  const crates = XS.map((x, k) => ({ k, s: solid(g), h: tween(k === REST ? 1 : 0), last: "", pos: null }));
  const cg = mk("g", {}, g);
  crates.forEach((c) => cg.append(c.s.g));

  function pos(c, h) {
    const w = WS[c.k], lift = Math.sin(Math.PI * h) * 8;
    return [XS[c.k] + (HOLD[0] - XS[c.k]) * h, RY + (HOLD[1] - RY) * h, HOLD[2] * h + lift, w];
  }
  function drawCrate(c, h) {
    const [x, y, z, w] = pos(c, h), key = [x, y, z].map((v) => v.toFixed(2)).join();
    c.pos = [x, y, z, w];
    if (key === c.last) return false;
    c.last = key;
    const s = w / 2, hh = w * 0.8;
    put(c.s, prism(P, front, ...rings(x - s, y - s, x + s, y + s, 1.6, 0.8), z, z + hh));
    return true;
  }
  let held = REST, armKey = "";
  function drawArms() {
    const [x, y, z, w] = crates[held].pos, key = [x, y, z].map((v) => v.toFixed(2)).join();
    if (key === armKey) return;
    armKey = key;
    [-1, 1].forEach((sd, i) => tube(arms[i], [sd * 12, -10, 46], [x + sd * (w / 2 + 1.5), y, z + w * 0.5], 2.6));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false, changed = false;
    crates.forEach((c) => { if (drawCrate(c, tval(c.h, now))) changed = true; if (!tdone(c.h, now)) moving = true; });
    drawArms();
    if (changed) crates.slice().sort((a, b) => a.pos[1] - b.pos[1] || a.pos[0] - b.pos[0]).forEach((c) => cg.append(c.s.g));
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const y0 = P(0, RY, 0)[1];
    if (sy < y0 - 90 || sy > y0 + 40) return -1;
    let best = -1, bd = 22;
    crates.forEach((c) => { const d = Math.abs(P(XS[c.k], RY, 5)[0] - sx); if (d < bd) { bd = d; best = c.k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    held = a < 0 ? REST : a;
    crates.forEach((c, k) => {
      const h = k === held ? 1 : a < 0 ? 0 : Math.max(0, 0.12 - 0.05 * Math.abs(k - a));
      tset(c.h, h, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.s.sil.classList.toggle("hi", k === held);
    });
    read.textContent = a < 0 ? "rest" : "kg " + KG[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "humanoid",
  means: "A humanoid robot on a test track: the crate under the pointer swings up into its hands, the neighbours nudge after it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[160, 179], [195, 193], [224, 207], null],
  mount,
});
