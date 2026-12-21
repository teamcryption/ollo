/**
 * Notary desk: a desk with a drawer pedestal, three documents laid out on
 * its top, and an embossing press, a lever press with a jaw, a neck and an
 * arm. The pointer picks a document: the press slides to it and its arm
 * clamps down to seal it. At rest the press waits over the middle document,
 * arm raised, and that document is bright. The slider is the clamp depth.
 *
 * The pattern: one of many in a single row; the hit is the nearest rest
 * centre by screen x.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, STEP = 32, DZ = 30, X1 = 102, DOCY = 18, FAV = 1;
const cxOf = (k) => 18 + k * STEP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-8, -14, 0], [X1 + 2, 40, 0], [X1 + 2, -14, 0], [-8, 40, 0], [cxOf(0), 0, DZ + 34], [cxOf(2), 0, DZ + 34]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 2, b = 1.2) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(p);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  // the desk: a side panel, a drawer pedestal and the top
  box(g, -6, -10, -2, 36, 0, DZ - 3, 1.2, 0.5);
  const ped = box(g, X1 - 28, -10, X1 - 2, 36, 0, DZ - 3, 2, 1);
  const dr = [];
  for (const z of [9, 18]) dr.push(seg(P(X1 - 26, 36, z), P(X1 - 4, 36, z)));
  for (const z of [4.5, 13.5, 22.5]) dr.push(seg(P(X1 - 18, 36, z), P(X1 - 12, 36, z)));
  mk("path", { class: "nf lo", d: dr.join("") }, ped.g);
  box(g, -8, -12, X1 + 2, 38, DZ - 3, DZ, 3, 1.5);

  // the documents: thin sheets, each with a signature line and a seal ring
  const docs = [];
  for (let k = 0; k < N; k++) {
    const cx = cxOf(k), s = box(g, cx - 11, 2, cx + 11, 32, DZ, DZ + 0.6, 1.2, 0.6);
    const ring = rrect(cx - 3.5, DOCY - 3.5, cx + 3.5, DOCY + 3.5, 3.5, 4);
    mk("path", { class: "nf lo", d: seg(P(cx - 7, 27, DZ + 0.6), P(cx + 5, 27, DZ + 0.6)) + poly(ringAt(P, ring, DZ + 0.6)) }, s.g);
    docs.push({ k, cx, s });
  }

  // the press: jaw, neck, arm, die and lever
  const pg = mk("g", {}, g);
  const jaw = solid(pg), neck = solid(pg), die = solid(pg), arm = solid(pg), lev = mk("path", { class: "nf" }, pg), knob = solid(pg);
  const px = tween(cxOf(FAV)), hz = tween(DZ + 16);
  let lastX = NaN, lastZ = NaN;
  const at = (x0, y0, x1, y1, r, b, z0, z1, s) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
  function draw(x, z) {
    if (x === lastX && z === lastZ) return;
    lastX = x; lastZ = z;
    at(x - 5, -10, x + 5, 22, 3, 1.2, DZ + 0.6, DZ + 3.4, jaw);
    at(x - 4, -9, x + 4, -1, 2.5, 1, DZ + 3.4, z + 6, neck);
    at(x - 4.5, -10, x + 4.5, 22, 3, 1.2, z, z + 6, arm);
    at(x - 3.5, DOCY - 3.5, x + 3.5, DOCY + 3.5, 3.5, 1, Math.max(DZ + 3.6, z - 3), z, die);
    lev.setAttribute("d", seg(P(x, -8, z + 6), P(x, -18, z + 22)));
    at(x - 2.5, -20.5, x + 2.5, -15.5, 2.5, 0.8, z + 20, z + 24, knob);
  }

  const B = register(stage, (_dt, now) => {
    draw(tval(px, now), tval(hz, now));
    return !tdone(px, now) || !tdone(hz, now);
  });
  bag.add(B.unregister);

  const mids = docs.map((d) => P(d.cx, 17, DZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 34 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const k = a < 0 ? FAV : a;
    tset(px, cxOf(k), now, 0);
    tset(hz, a < 0 ? DZ + 16 : DZ + 16 - clamp(depth, 0, 1) * 9, now, a < 0 ? 0 : 250);
    docs.forEach((d) => d.s.sil.classList.toggle("hi", d.k === k));
    read.textContent = a < 0 ? "rest" : "seal " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; if (act >= 0) { const a = act; act = -2; setActive(a); } }, destroy: bag.dispose };
}

hairline({
  name: "notarydesk",
  means: "A notary's desk with three documents: the embossing press slides to the one under the pointer and clamps down to seal it.",
  rules: [1, 5, 6, 8],
  range: [0.3, 0.8, 1],
  tour: [[151, 140], [197, 163], [243, 186], null],
  mount,
});
