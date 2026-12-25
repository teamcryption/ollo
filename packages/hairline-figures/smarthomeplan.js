/**
 * Smart home floor plan: an open-top flat on one slab, low thick walls with
 * door gaps and window sills, four rooms named by their furniture (a round
 * dining table and a TV in the living room, a counter and island in the
 * kitchen, a bed with its headboard, a bath tub), and two smart pucks in
 * each room. The pointer picks a room: its pucks rise and light, and the
 * rest of the home's pucks wake after it, room by room. At rest one puck in
 * the living room is on, bright. The slider is the stagger.
 *
 * The pattern: pick by the ground point (terrain); spread by room distance.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ROOMS = ["liv", "kit", "bed", "bath"], GRID = [[0, 0], [1, 0], [0, 1], [1, 1]];
const DEV = [[10, 9, 0], [44, 36, 0], [62, 20, 1], [91, 38, 1], [40, 52, 2], [42, 72, 2], [62, 53, 3], [66, 73, 3]];
const FAV = 1, OFF = 2, ON = 17, MID = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-5, -5, -3], [105, 85, -3], [105, -5, -3], [-5, 85, -3], [0, 0, 18], [100, 0, 18]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.5) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const cyl = (x, y, R, z0, z1, el = solid(g)) => { const sh = (rr) => circ(rr, 16).map((p) => ({ ...p, u: p.u + x, v: p.v + y })); put(el, prism(P, front, sh(R), sh(R * 0.8), z0, z1)); return el; };
  const H = 11, LOW = 5, T = 3;

  box(-5, -5, 105, 85, -3, 0, 5, 2);
  // the far walls, with sills where the windows are
  [[0, 20, H], [20, 32, 4], [32, 70, H], [70, 86, 4], [86, 100, H]].forEach(([a, b, h]) => box(a, 0, b, T, 0, h));
  [[T, 54, H], [54, 68, 4], [68, 80, LOW]].forEach(([a, b, h]) => box(0, a, T, b, 0, h));

  // everything inside, painted far to near by its middle
  const items = [];
  const add = (key, f) => items.push({ key, f });
  [[0, 30], [45, 50], [58, 77]].forEach(([a, b]) => add(55 + (a + b) / 2, () => box(53.5, a, 56.5, b, 0, H - 2)));
  [[T, 38], [48, 55], [55, 62], [72, 97]].forEach(([a, b]) => add(45 + (a + b) / 2, () => box(a, 43.5, b, 46.5, 0, H - 2)));
  // living: the TV on its unit, the round table with four stools
  add(42, () => { box(30, 3, 50, 8, 0, 5); box(34, 4.5, 46, 6, 5, 14, 0.6, 0.3); });
  add(39, () => { [[18, 13], [10, 22], [26, 22], [18, 31]].forEach(([x, y]) => cyl(x, y, 2.4, 0, 4)); cyl(18, 22, 7, 0, 7); });
  // kitchen: the counter with a hob and sink, and the island
  add(70, () => { const c = box(58, 3, 96, 11, 0, 7); mk("path", { class: "nf lo", d: poly(ringAt(P, circ(2.2, 12).map((p) => ({ ...p, u: p.u + 66, v: p.v + 7 })), 7)) + poly(ringAt(P, circ(2.2, 12).map((p) => ({ ...p, u: p.u + 72, v: p.v + 7 })), 7)) + poly(ringAt(P, rings(82, 5, 90, 9.5, 1.5, 0.5)[0], 7)) }, c.g); });
  add(101, () => box(68, 22, 86, 31, 0, 7));
  // bedroom: the bed with its headboard and two pillows, a night table
  add(62, () => { box(3, 49, 6, 73, 0, 13); const b = box(6, 50, 32, 72, 0, 5, 2, 1); mk("path", { class: "nf lo", d: open([P(18, 50, 5), P(18, 72, 5)]) }, b.g); box(8, 52, 14, 60, 5, 7.5, 1.5, 0.6); box(8, 62, 14, 70, 5, 7.5, 1.5, 0.6); box(3, 74, 8, 77, 0, 5); });
  // bath: the tub with its inner rim, the basin
  add(141, () => { const t = box(76, 50, 96, 62, 0, 6, 4, 1.5); mk("path", { class: "nf lo", d: poly(ringAt(P, rings(78.5, 52.5, 93.5, 59.5, 3, 1)[0], 6)) }, t.g); });
  add(130, () => cyl(88, 72, 3.5, 0, 7));

  const devs = DEV.map(([x, y, room], k) => {
    const d = { k, x, y, room, el: null, dot: null, z: tween(k === FAV ? MID : OFF), cls: k === FAV ? "dot" : "dot off", tgt: k === FAV ? MID : OFF, last: NaN };
    add(x + y + 0.1, () => { d.el = solid(g); d.dot = flatDot(g, C, 1.3, d.cls); });
    return d;
  });
  items.sort((a, b) => a.key - b.key).forEach((it) => it.f());
  // the near walls, low, with the front door gap
  [[T, 20], [30, 97]].forEach(([a, b]) => box(a, 77, b, 80, 0, LOW));
  box(97, T, 100, 80, 0, LOW);

  function draw(d, h) {
    if (h === d.last) return;
    d.last = h;
    cyl(d.x, d.y, 3, 0, h, d.el);
    place(d.dot, P(d.x, d.y, h));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    devs.forEach((d) => {
      draw(d, tval(d.z, now));
      if (Math.abs(tval(d.z, now) - d.tgt) < 1.5 || tdone(d.z, now)) d.dot.setAttribute("class", d.cls);
      if (!tdone(d.z, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > 104 || y < -4 || y > 84) return -1;
    return (x < 55 ? 0 : 1) + (y < 45 ? 0 : 2);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    devs.forEach((d) => {
      const dist = from < 0 ? 0 : Math.abs(GRID[d.room][0] - GRID[from][0]) + Math.abs(GRID[d.room][1] - GRID[from][1]);
      const mine = a >= 0 && d.room === a;
      d.tgt = a < 0 ? (d.k === FAV ? MID : OFF) : mine ? ON : MID;
      tset(d.z, d.tgt, now, dist * stag);
      d.cls = a < 0 ? (d.k === FAV ? "dot" : "dot off") : mine ? "dot" : "dot m";
      d.el.sil.classList.toggle("hi", a < 0 ? d.k === FAV : mine);
    });
    read.textContent = a < 0 ? "rest" : ROOMS[a] + " 2/8";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 200); }, destroy: bag.dispose };
}

hairline({
  name: "smarthomeplan",
  means: "A smart home floor plan: the room under the pointer lights its devices, then the other rooms wake after it in turn.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[180, 120], [265, 164], [210, 220], null],
  mount,
});
