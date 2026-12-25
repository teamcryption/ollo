/**
 * Brand guidelines: a ring binder lying open, a page block on each cover,
 * three rings standing up along the spine, and a deck of swatch cards
 * riveted to the corner of the right-hand page, three swatches on each
 * card. The pointer swings round the rivet: the deck fans open, the card
 * under the pointer slides out of the fan, the others follow it in turn.
 * At rest the deck is nearly closed, one card bright. The slider is the
 * stagger.
 *
 * The pattern: a fan of many, picked by angle on a fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, PX = 10, PY = 34, PZ = 4.5, L0 = -4.5, L1 = 40, W = 4.5, FAN = 15, REST = 5, FAV = 5, OUT = 7;
const rad = (d) => (d * Math.PI) / 180;
function rot(ring, a, du) {
  const dx = Math.cos(a), dy = -Math.sin(a), nx = Math.sin(a), ny = Math.cos(a);
  return ring.map((q) => ({ u: PX + (q.u + du) * dx + q.v * nx, v: PY + (q.u + du) * dy + q.v * ny, nu: q.nu * dx + q.nv * nx, nv: q.nu * dy + q.nv * ny }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-56, 0, 0], [56, 42, 0], [56, 0, 0], [-56, 42, 0], [PX + 12, PY - 52, PZ], [0, 8, 9]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the binder: two covers, a page block on each, rings over the spine
  for (const [x0, x1] of [[-56, -1.5], [1.5, 56]]) {
    const [r, i] = rings(x0, 0, x1, 42, 2.5, 1);
    put(solid(g), prism(P, front, r, i, 0, 1.6));
    const [pr, pi] = rings(x0 + 3, 3, x1 - 3, 39, 1.5, 0.8);
    put(solid(g), prism(P, front, pr, pi, 1.6, PZ));
  }
  let arcs = "";
  for (const y of [9, 21, 33]) {
    const pts = [];
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; pts.push(P(-5.5 * Math.cos(a), y, PZ - 1 + 5.5 * Math.sin(a))); }
    arcs += "M" + pts.map((p) => p.join(",")).join("L");
  }
  mk("path", { class: "nf", d: arcs }, g);

  // the deck: swatch cards pivoting on one rivet, bottom card first
  const body = rrect(L0, -W, L1, W, 2, 3), crease = rrect(L0 + 0.8, -W + 0.8, L1 - 0.8, W - 0.8, 1.2, 3);
  const cards = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g), marks = mk("path", { class: "nf lo" }, s.g);
    cards.push({ k, s, marks, z: PZ + k * 0.8, a: tween(k * REST), u: tween(0), last: "" });
  }
  const rivet = mk("path", { class: "nf", d: poly(ringAt(P, circ(1.4, 12).map((q) => ({ ...q, u: q.u + PX, v: q.v + PY })), PZ + N * 0.8)) }, g);

  function draw(c, deg, du) {
    const key = deg.toFixed(2) + du.toFixed(2);
    if (key === c.last) return;
    c.last = key;
    const a = rad(deg), z1 = c.z + 0.8;
    put(c.s, prism(P, front, rot(body, a, du), rot(crease, a, du), c.z, z1));
    let m = "";
    for (const u0 of [14, 23, 32]) m += poly(ringAt(P, rot(rrect(u0, -2.6, u0 + 6.5, 2.6, 0.8, 2), a, du), z1));
    c.marks.setAttribute("d", m);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cards) { draw(c, tval(c.a, now), tval(c.u, now)); if (!tdone(c.a, now) || !tdone(c.u, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the angle round the rivet on the page plane, in fixed bands of the open fan
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, PZ), d = Math.hypot(x - PX, y - PY);
    const th = (Math.atan2(PY - y, x - PX) * 180) / Math.PI;
    if (d < 6 || d > L1 + 8 || th < -FAN / 2 || th > (N - 0.5) * FAN) return -1;
    return clamp(Math.round(th / FAN), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((c) => {
      const delay = from < 0 ? 0 : Math.abs(c.k - from) * stag;
      tset(c.a, a < 0 ? c.k * REST : c.k * FAN, now, delay);
      tset(c.u, a >= 0 && c.k === a ? OUT : 0, now, delay);
      c.s.sil.classList.toggle("hi", c.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "page " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => { rivet.remove(); svg.replaceChildren(); });
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "brandguidelines",
  means: "An open binder with a swatch deck on a rivet: the deck fans open round it and the card under the pointer slides out.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[259, 198], [261, 179], [259, 160], null],
  mount,
});
