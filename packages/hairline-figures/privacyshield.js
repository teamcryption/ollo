/**
 * Privacy settings: a low switch console with four slide toggles, and behind
 * it a heater shield standing in its socket. The pointer picks a toggle: it
 * and every toggle before it slide on, the rest slide off, staggered from
 * the one pointed at, and the shield rises one step for each toggle on. At
 * rest two toggles are on, the shield stands half up and is bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the
 * console's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, rrect, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [8, 19, 30, 41], TOP = 5, KN = 5.4, Y_OFF = 9.5, Y_ON = 20.5, REST = [1, 0, 1, 0];
const SH = [[9, 30], [41, 30], [41, 15], [25, 0], [9, 15]], RAD = [3, 3, 16, 2, 16];
const rise = (n) => 1 + 4.2 * n;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-4, -16, 0], [54, 32, 0], [54, -16, 0], [-4, 32, 0], [9, -9, rise(4) + 30], [41, -9, rise(4) + 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  box(g, -4, -16, 54, 32, -3, 0, 6, 1.4);
  // the shield: a heater profile in the x–z plane, thickness along y, then the socket over its foot
  const shG = mk("g", {}, g);
  const shSil = mk("path", { class: "sil" }, shG), shCr = mk("path", { class: "nf lo" }, shG);
  const prof = (y, z0, s) => fillet(SH.map(([x, z]) => [25 + (x - 25) * s, 15 + (z - 15) * s]), RAD, 5).map(([x, z]) => P(x, y, z0 + z));
  box(g, 12, -13, 38, -4, 0, 18, 3, 1.2);

  // the console with a track per toggle, then the knobs
  const con = box(g, 0, 3, 50, 28, 0, TOP, 4, 1.4);
  mk("path", { class: "nf lo", d: XS.map((x) => poly(rrect(x - 3.4, 7, x + 3.4, 23, 3.2, 4).map((q) => P(q.u, q.v, TOP)))).join("") }, con.g);
  const togs = XS.map((x, k) => ({ k, x, el: solid(g), t: tween(REST[k]), last: NaN }));
  const shT = tween(rise(2));
  let shLast = NaN;

  function drawKnob(t, v) {
    if (v === t.last) return;
    t.last = v;
    const y = Y_OFF + (Y_ON - Y_OFF) * v;
    const [r, i] = rings(t.x - KN / 2, y - KN / 2, t.x + KN / 2, y + KN / 2, 2.4, 0.8);
    put(t.el, prism(P, front, r, i, TOP, TOP + 3.4));
  }
  function drawShield(z0) {
    if (z0 === shLast) return;
    shLast = z0;
    shSil.setAttribute("d", poly(hull(prof(-10.5, z0, 1).concat(prof(-7, z0, 1)))));
    shCr.setAttribute("d", poly(prof(-7, z0, 0.74)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    togs.forEach((t) => { drawKnob(t, tval(t.t, now)); if (!tdone(t.t, now)) moving = true; });
    drawShield(tval(shT, now));
    return moving || !tdone(shT, now);
  });
  bag.add(B.unregister);

  // the hit: the console's top plane, the nearest toggle along x
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < 0 || x > 50 || y < 3 || y > 28) return -1;
    return clamp(Math.round((x - XS[0]) / 11), 0, XS.length - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    togs.forEach((t, k) => {
      tset(t.t, a < 0 ? REST[k] : k <= a ? 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.el.sil.classList.toggle("hi", k === a);
    });
    tset(shT, rise(a < 0 ? 2 : a + 1), now, 0);
    shSil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "on " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "privacyshield",
  means: "A privacy console: toggles up to the one under the pointer slide on, the rest off, and the shield behind rises a step for each.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[151, 190], [196, 213], [219, 224], null],
  mount,
});
