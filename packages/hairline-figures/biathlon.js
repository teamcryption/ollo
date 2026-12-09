/**
 * Biathlon target: a long target plate on two legs with flat feet, five
 * discs in a row along its face, each a dark ringed disc until it is hit,
 * when it flips over to its plain white side. The pointer picks a disc by
 * where it stands: every disc up to it flips to white, spreading out from
 * the pointer, the rest flip back dark. At rest two are hit, the second
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the disc
 * whose resting centre is nearest the pointer's x on screen.
 */
const {
  Cam, fit, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, XL = 104, YF = 8, Z0 = 30, Z1 = 50, ZC = 40, R = 6.6, X0 = 16, STEP = 18, FAV = 1;
const REST = [1, 1, 0, 0, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[0, -8, 0], [XL, 16, 0], [XL, -8, 0], [0, 16, 0], [0, 0, Z1], [XL, YF, Z1]], 200, 166);
  const P = proj(C);
  const front = HL.facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the stand: a foot and a leg at each end, then the plate across them
  for (const x of [14, 86]) { box(x - 8, -8, x + 8, 16, 0, 3, 2, 0.8); box(x - 3, 1, x + 3, 7, 3, Z0, 1.6, 0.7); }
  box(0, 0, XL, YF, Z0, Z1, 3, 1.2);

  const discs = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    discs.push({ k, x: X0 + k * STEP, rim: mk("path", { class: "sil" }, grp), rg: mk("path", { class: "nf lo" }, grp), f: tween(REST[k]), last: NaN });
  }

  function circle(cx, f, s) {
    const ph = f * Math.PI, o = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, c = Math.cos(a) * R * s; o.push(P(cx + c * Math.cos(ph), YF + 0.4 + c * Math.sin(ph) * 0.5, ZC + Math.sin(a) * R * s)); }
    return poly(o);
  }
  function draw(d, f) {
    f = Math.round(f * 1000) / 1000;
    if (f === d.last) return;
    d.last = f;
    d.rim.setAttribute("d", circle(d.x, f, 1));
    d.rg.setAttribute("d", f < 0.5 ? circle(d.x, f, 0.8) + circle(d.x, f, 0.56) + circle(d.x, f, 0.3) : "");
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    discs.forEach((d) => { draw(d, tval(d.f, now)); if (!tdone(d.f, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  /** The disc whose resting centre is nearest the pointer's x on screen; -1 off the plate. */
  const mids = discs.map((d) => P(d.x, YF, ZC));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    discs.forEach((d, k) => {
      tset(d.f, a < 0 ? REST[k] : k <= a ? 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      d.rim.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + "/5";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "biathlon",
  means: "A biathlon target plate on its stand: every disc up to the one under the pointer flips from dark to white, a hit.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[126, 99], [193, 132], [259, 165], null],
  mount,
});
