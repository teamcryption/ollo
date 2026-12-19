/**
 * Hop picker: a long picking machine with an intake slot along its top, an
 * overhead hook rail on two posts above it, and five hop bines hanging from
 * the rail on hooks, leafy and widest two thirds down, banded with cones. The
 * pointer picks a bine by where it is along the rail: its hook lowers and the
 * machine draws it in through the slot, and the bines beside it sink a
 * little, staggered from it. At rest one bine is part way in, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bine
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [18, 32, 46, 60, 74], HZ = 82, ZT = 26, L = 44, FAV = 2, IN = 24;
const REST = [2, 0, 12, 1, 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-3, -13, 0], [95, 13, 0], [95, -13, 0], [-3, 13, 0], [-3, 0, HZ + 3], [95, 0, HZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x) => { const [r, i] = rings(x - 2, -2, x + 2, 2, 1.4, 0.6); put(solid(g), prism(P, front, r, i, 0, HZ)); };

  // far post, the machine with its intake slot, the bines, then the near post and the rail over them
  post(0);
  const [mr, mi] = rings(8, -13, 84, 13, 5, 1.6);
  const mach = solid(g);
  put(mach, prism(P, front, mr, mi, 0, ZT));
  const [sr] = rings(13, -3.5, 79, 3.5, 3, 1);
  mk("path", { class: "nf lo", d: poly(sr.map((s) => P(s.u, s.v, ZT))) + seg(P(84, 13, 8), P(8, 13, 8)) }, mach.g);

  const bines = XS.map((x, k) => ({ k, x, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g), d: tween(REST[k]), last: NaN }));
  post(92);
  const [rr, ri] = rings(-3, -1.6, 95, 1.6, 1.2, 0.5);
  const rail = solid(g);
  put(rail, prism(P, front, rr, ri, HZ, HZ + 3));
  const hooks = mk("path", { class: "nf lo" }, g);

  const arc = (x, r, z) => { const pts = []; for (let i = 0; i <= 8; i++) { const a = (-45 + (i / 8) * 180) * Math.PI / 180; pts.push(P(x + r * Math.cos(a), r * Math.sin(a), z)); } return pts; };
  const ring = (x, r, z) => { const pts = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push(P(x + r * Math.cos(a), r * Math.sin(a), Math.max(ZT, z))); } return pts; };
  function draw(b, d) {
    if (d === b.last) return false;
    b.last = d;
    const zt = HZ - 4 - d, zm = zt - L * 0.62, zb = zt - L;
    b.sil.setAttribute("d", poly(hull(ring(b.x, 1.4, zt).concat(ring(b.x, 5.2, zm), ring(b.x, 3, zb)))));
    let bands = "";
    for (let z = zt - 9; z > zb + 3; z -= 6) {
      if (z <= ZT + 1) break;
      const f = (zt - z) / (zt - zm), r = (z > zm ? 1.4 + 3.8 * f : 5.2 - 2.2 * (zm - z) / (zm - zb)) - 0.8;
      bands += open(arc(b.x, r, z));
    }
    b.cr.setAttribute("d", bands);
    return true;
  }
  function drawHooks(now) { hooks.setAttribute("d", bines.map((b) => seg(P(b.x, 0, HZ), P(b.x, 0, HZ - 4 - tval(b.d, now)))).join("")); }

  const B = register(stage, (_dt, now) => {
    let moving = false, changed = false;
    for (const b of bines) { if (draw(b, tval(b.d, now))) changed = true; if (!tdone(b.d, now)) moving = true; }
    if (changed) drawHooks(now);
    return moving;
  });
  bag.add(B.unregister);

  /** The bine whose resting middle is nearest the pointer's x on screen; -1 off the rail. */
  const mids = XS.map((x) => P(x, 0, HZ - 4 - L / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 90 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bines.forEach((b, k) => {
      const dd = Math.abs(k - a);
      tset(b.d, a < 0 ? REST[k] : dd === 0 ? IN : dd === 1 ? 7 : dd === 2 ? 3 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bine " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hoppicker",
  means: "A hop picker: the bine under the pointer is lowered on its hook into the machine, and its neighbours sink a little after it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[155, 112], [200, 135], [245, 157], null],
  mount,
});
