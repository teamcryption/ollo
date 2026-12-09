/**
 * Tabulator: a punched-card tabulating machine, a desk with a card press on
 * its top and an upright panel of counter dials behind it. The pointer picks
 * a dial: its hand advances, and the dials around it advance less, staggered
 * out from it. At rest the hands stand at uneven counts and one dial is lit.
 * The slider is the stagger.
 *
 * The pattern: one of many on a face plane (depositboxes), picked by the
 * dials' rest centres, which never move.
 */
const {
  Cam, fit, facing, open, poly, prism, proj, rings, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 110, DY = 56, DZ = 36, PY = 14, PZ = 94, RD = 9.5, FAV = 2;
const XS = [19, 43, 67, 91], ZS = [76, 52], REST = [3, 7, 1, 5, 8, 2, 6, 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, 0], [DX, DY, 0], [DX, 0, 0], [0, DY, 0], [0, 0, PZ], [DX, 0, PZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(0, 0, DX, DY, 6, 2, 0, DZ);
  box(4, 2, DX - 4, PY, 4, 1.5, DZ, PZ);
  const face = (x, z, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(x + r * Math.sin(t), PY + 0.2, z + r * Math.cos(t)); });
  const dials = [];
  ZS.forEach((z, row) => XS.forEach((x, col) => {
    const k = dials.length, rim = mk("path", { class: "nf", d: poly(face(x, z, RD)) }, g);
    mk("path", { class: "nf lo", d: poly(face(x, z, RD - 2.2)) }, g);
    const hand = mk("path", { class: "nf" }, g);
    dials.push({ k, x, z, row, col, rim, hand, c: tween(REST[k]), last: NaN, mid: P(x, PY, z) });
  }));
  // the card press on the desk top, with its lever
  box(34, 26, 74, 48, 4, 1.5, DZ, DZ + 9);
  box(44, 30, 64, 44, 3, 1.2, DZ + 9, DZ + 15);
  mk("path", { class: "nf", d: open([P(54, 37, DZ + 15), P(54, 37, DZ + 22), P(54, 58, DZ + 26)]) }, g);
  mk("circle", { class: "dot off", r: 2, cx: P(54, 58, DZ + 26)[0], cy: P(54, 58, DZ + 26)[1] }, g);

  function draw(d, c) {
    if (c === d.last) return;
    d.last = c;
    const t = (c / 10) * 2 * Math.PI, L = RD - 3;
    d.hand.setAttribute("d", open([P(d.x, PY + 0.3, d.z), P(d.x + L * Math.sin(t), PY + 0.3, d.z + L * Math.cos(t))]));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of dials) { draw(d, tval(d.c, now)); if (!tdone(d.c, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    for (const d of dials) { const dd = Math.hypot(d.mid[0] - sx, d.mid[1] - sy); if (dd < bd) { bd = dd; best = d.k; } }
    return bd < 26 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const A = dials[a];
    for (const d of dials) {
      const dist = A ? Math.abs(d.col - A.col) + Math.abs(d.row - A.row) : 9;
      tset(d.c, REST[d.k] + Math.max(0, 6 - 2 * dist), now, A ? dist * stag : 0);
      const on = d.k === (a < 0 ? FAV : a);
      d.rim.classList.toggle("hi", on); d.hand.classList.toggle("hi", on && a >= 0);
    }
    read.textContent = a < 0 ? "rest" : String(REST[a] + 6).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tabulator",
  means: "A punched-card tabulating machine: the counter dial under the pointer advances, the dials around it less, staggered out.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[173, 92], [202, 143], [261, 172], null],
  mount,
});
