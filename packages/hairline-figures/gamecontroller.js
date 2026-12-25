/**
 * Game controller dock: a long charging dock holding two gamepads, each a
 * rounded body with two grips, a cross pad, two sticks and face buttons, and
 * under each pad a row of four charge lights on the dock's front. The
 * pointer picks a pad, and a level by where it is along that pad: the pad
 * lifts in its cradle, bright, and its lights fill up to the level,
 * staggered from it. At rest one pad is full, the other half charged and
 * lifted. The slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, ringAt, circ, seg, tdone, tset, tval, tween, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const CX = [26, 78], DZ = 9, LIFT = 7, NL = 4, REST = [4, 2], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[0, 0, 0], [104, 0, 0], [104, 44, 0], [0, 44, 0], [8, 6, DZ + LIFT + 7], [96, 6, DZ + LIFT + 7]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  // the dock and its two cradles
  const dock = solid(g);
  { const [r, i] = rings(0, 0, 104, 44, 9, 1.6); put(dock, prism(P, front, r, i, 0, DZ)); }
  mk("path", { class: "nf lo", d: CX.map((c) => poly(ringAt(P, rings(c - 21, 5, c + 21, 39, 9, 1)[0], DZ))).join("") }, dock.g);
  // the charge lights on the dock's front
  const leds = CX.map((c, p) => Array.from({ length: NL }, (_, j) => {
    const d = flatDot(g, C, 1.5, "dot off");
    place(d, P(c - 12 + j * 8, 44, DZ / 2));
    return { d, t: tween(j < REST[p] ? 1 : 0), on: null };
  }));

  // a pad: two grips, then the body over them, with its controls on top
  const pads = CX.map((c, p) => {
    const body = solid(g), marks = mk("path", { class: "nf lo" }, body.g), gl = solid(g), gr = solid(g);
    return { c, p, gl, gr, body, marks, z: tween(p === FAV ? 3 : 0), last: NaN };
  });
  function drawPad(pd, lift) {
    if (lift === pd.last) return;
    pd.last = lift;
    const c = pd.c, z0 = DZ + 1 + lift, zt = z0 + 6;
    const grip = (s, x0, x1) => { const [r, i] = rings(x0, 22, x1, 38, 6, 1.2); put(s, prism(P, front, r, i, z0, zt)); };
    grip(pd.gl, c - 19, c - 7); grip(pd.gr, c + 7, c + 19);
    const [r, i] = rings(c - 19, 8, c + 19, 28, 9, 1.4);
    put(pd.body, prism(P, front, r, i, z0, zt));
    const dot = (x, y, rr) => poly(ringAt(P, circ(rr, 10).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), zt));
    pd.marks.setAttribute("d",
      seg(P(c - 15, 15, zt), P(c - 9, 15, zt)) + seg(P(c - 12, 12, zt), P(c - 12, 18, zt)) +
      dot(c - 4, 19, 2.4) + dot(c + 4, 19, 2.4) +
      dot(c + 12, 12.5, 1.3) + dot(c + 12, 17.5, 1.3) + dot(c + 9.5, 15, 1.3) + dot(c + 14.5, 15, 1.3));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    pads.forEach((pd) => { drawPad(pd, tval(pd.z, now)); if (!tdone(pd.z, now)) moving = true; });
    leds.forEach((row) => row.forEach((l) => {
      const on = tval(l.t, now) > 0.5;
      if (on !== l.on) { l.on = on; l.d.setAttribute("class", on ? "dot" : "dot off"); }
      if (!tdone(l.t, now)) moving = true;
    }));
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the dock's resting top; the pad by side, the level by place along it
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DZ + 3);
    if (x < -4 || x > 108 || y < -6 || y > 48) return null;
    const p = x < 52 ? 0 : 1;
    return { p, k: clamp(Math.floor((x - (CX[p] - 20)) / 10), 0, NL - 1) };
  }

  let key = "";
  function setActive(h) {
    const k2 = h ? h.p + "," + h.k : "rest";
    if (k2 === key) return;
    key = k2;
    const now = performance.now(), ap = h ? h.p : FAV;
    pads.forEach((pd, p) => {
      tset(pd.z, h ? (p === h.p ? LIFT : 0) : p === FAV ? 3 : 0, now, 0);
      pd.body.sil.classList.toggle("hi", p === ap);
      const lvl = h && p === h.p ? h.k + 1 : REST[p];
      leds[p].forEach((l, j) => tset(l.t, j < lvl ? 1 : 0, now, Math.abs(j - (lvl - 1)) * stag));
    });
    read.textContent = h ? (h.k + 1) * 25 + "%" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (pt) => setActive(hit(pt)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gamecontroller",
  means: "Two gamepads on a charging dock: the pad under the pointer lifts and its charge lights fill to the level picked.",
  rules: [1, 2, 4, 5],
  range: [0, 60, 120],
  tour: [[150, 117], [263, 173], [285, 184], null],
  mount,
});
