/**
 * AI help desk: a robot with a headset sits behind a desk, hands on its top,
 * three ticket trays laid out in front of it, each holding a stack. The
 * pointer picks a tray by where it is along the desk: its top ticket lifts
 * high and bright, the others lift a little, staggered from it, and the
 * robot's head turns to it. At rest the middle ticket is up. The slider is
 * the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest centre.
 */
const {
  Cam, facing, fit, flatDot, open, place, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = [17, 48, 79], COUNT = [7, 12, 5], DZ = 32, REST = [0, 3, 0], FAV = 1, LIFT = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, -26, 0], [96, -26, 0], [96, 36, 0], [0, 36, 0], [48, -15, 74], [79, 21, DZ + 8 + LIFT]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the robot, behind the desk: torso and neck stay, the head group turns
  box(solid(g), 37, -23, 59, -9, 10, 44, 6, 1.4);
  box(solid(g), 44, -18, 52, -13, 44, 49, 2, 0.8);
  const hg = mk("g", {}, g), head = solid(hg), face = mk("g", {}, hg), cup = solid(hg), gear = mk("path", { class: "nf" }, hg);
  const eyes = [flatDot(face, C, 1.6, "dot off"), flatDot(face, C, 1.6, "dot off")], mic = flatDot(hg, C, 1.3, "dot m");
  const arms = mk("path", { class: "nf" }, g);
  // the desk: two side panels and the top
  box(solid(g), 2, 3, 8, 33, 0, DZ - 4, 2.4, 0.9);
  box(solid(g), 88, 3, 94, 33, 0, DZ - 4, 2.4, 0.9);
  box(solid(g), 0, 0, 96, 36, DZ - 4, DZ, 4, 1.4);
  box(solid(g), 31, -1, 39, 5, DZ, DZ + 2, 2.4, 0.8);
  box(solid(g), 57, -1, 65, 5, DZ, DZ + 2, 2.4, 0.8);

  // the trays and their stacks; then the top ticket of each, which lifts
  const tops = TX.map((x, k) => {
    const tray = box(solid(g), x - 13, 9, x + 13, 33, DZ, DZ + 2, 3, 1.4);
    const h = DZ + 2 + COUNT[k] * 0.5;
    const st = box(solid(g), x - 9, 13, x + 9, 29, DZ + 2, h, 1.6, 0.7);
    mk("path", { class: "nf lo", d: [0.33, 0.66].map((f) => seg(P(x + 9, 13 + 16 * f, DZ + 2), P(x + 9, 13 + 16 * f, h))).join("") }, st.g);
    return { k, x, h, tray, grp: mk("g", {}, g), z: tween(REST[k]), last: NaN };
  });
  function drawTop(t, lift) {
    if (lift === t.last) return;
    t.last = lift;
    t.grp.replaceChildren();
    const z = t.h + lift, s = box(solid(t.grp), t.x - 9, 13, t.x + 9, 29, z, z + 0.8, 1.6, 0.6);
    mk("path", { class: "nf lo", d: seg(P(t.x - 6, 17, z + 0.8), P(t.x + 4, 17, z + 0.8)) + seg(P(t.x - 6, 20, z + 0.8), P(t.x + 6, 20, z + 0.8)) + seg(P(t.x - 6, 23, z + 0.8), P(t.x + 1, 23, z + 0.8)) }, s.g);
    place(flatDot(s.g, C, 1.2, "dot off"), P(t.x + 6, 25.5, z + 0.8));
    s.sil.classList.toggle("hi", t.hi);
  }
  const hx = tween(0);
  let hlast = NaN;
  function drawHead(o) {
    if (o === hlast) return;
    hlast = o;
    box(head, 35 + o, -24, 61 + o, -6, 49, 69, 7, 1.6);
    place(eyes[0], P(43 + o, -5.9, 60)); place(eyes[1], P(53 + o, -5.9, 60));
    box(cup, 61 + o, -19, 64 + o, -11, 53, 63, 1.4, 0.6);
    const band = [];
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; band.push(P(48 + o + 14 * Math.cos(a), -15, 58 + 15 * Math.sin(a))); }
    const boom = [P(63 + o, -11, 56), P(60 + o, -4, 53), P(52 + o, -4, 52)];
    gear.setAttribute("d", open(band) + open(boom));
    place(mic, boom[2]);
    arms.setAttribute("d", open([P(38, -14, 40), P(36, -6, 36), P(35, 2, DZ + 2)]) + open([P(58, -14, 40), P(60, -6, 36), P(61, 2, DZ + 2)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    tops.forEach((t) => { drawTop(t, tval(t.z, now)); if (!tdone(t.z, now)) moving = true; });
    drawHead(tval(hx, now));
    return moving || !tdone(hx, now);
  });
  bag.add(B.unregister);

  // the hit: nearest tray by its rest centre's screen x, inside the desk's band
  function hit([sx, sy]) {
    let best = -1, bd = 1e9;
    tops.forEach((t, k) => {
      const [cx, cy] = P(t.x, 21, t.h);
      const d = Math.abs(sx - cx);
      if (d < bd && sy > cy - 60 && sy < cy + 30) { bd = d; best = k; }
    });
    return bd < 34 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, sel = a < 0 ? FAV : a;
    act = a;
    tops.forEach((t, k) => {
      const d = Math.abs(k - from);
      tset(t.z, a < 0 ? REST[k] : k === a ? LIFT : Math.max(0, 4 - 2 * d), now, from < 0 ? 0 : d * stag);
      t.hi = k === sel; t.last = NaN;
    });
    tset(hx, (TX[sel] - 48) * 0.18, now, 0);
    read.textContent = a < 0 ? "rest" : COUNT[a] + " tkts";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aisupportcenter",
  means: "AI help desk: a headset robot at a desk of ticket trays; the tray under the pointer lifts its top ticket and the robot turns to it.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[160, 150], [192, 165], [225, 178], null],
  mount,
});
