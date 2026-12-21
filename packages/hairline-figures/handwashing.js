/**
 * Hand hygiene station: a tiled wall panel with a soap dispenser and a paper
 * towel box, a vanity with two doors, a counter with an oval basin and a
 * gooseneck sensor tap. Bringing the pointer to the station runs the water:
 * the stream drops from the spout into the basin, and the pointer's place
 * along the counter sets the wash timer, a row of dots on the wall filling
 * one by one. At rest the tap is dry and its sensor eye is bright. The slider
 * is the full wash time.
 */
const { Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, rrect, ringAt, seg, tdone, tset, tval, tween, unproj, disposer, flatDot, mk, place, pointer, put, register, solid } = HL;

const S = 2.25, TOP = 35, NX = -5, NZ = 47, ND = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-24, -34, 0], [16, 34, 0], [-24, 34, 0], [16, -34, 0], [-22, -34, 88], [-22, 34, 88]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (r, cx, cy, z, n = 20) => circ(r, n).map((q) => P(cx + q.u, cy + q.v, z));
  const cyl = (s, cx, cy, r0, z0, r1, z1) => { s.sil.setAttribute("d", poly(hull(ring(r0, cx, cy, z0).concat(ring(r1, cx, cy, z1))))); return s; };
  const rr = (pts, r) => poly(fillet(pts, pts.map(() => r), 3));

  // the wall panel with its timer dots, a towel box and a soap dispenser
  const wall = box(-24, -34, -20, 34, 0, 88, 3, 1);
  const tiles = [];
  for (const z of [44, 60]) tiles.push(seg(P(-20, -33, z), P(-20, 33, z)));
  mk("path", { class: "nf lo", d: tiles.join("") }, wall.g);
  const dots = [];
  for (let i = 0; i < ND; i++) {
    const e = mk("ellipse", { rx: 3, ry: 3.2, class: "dot off" }, wall.g);
    place(e, P(-20, -12.5 + i * 5, 78));
    dots.push(e);
  }
  const towel = box(-20, -30, -14, -14, 50, 70, 2, 0.8);
  mk("path", { class: "nf lo", d: rr([P(-14, -27, 53), P(-14, -17, 53), P(-14, -17, 55), P(-14, -27, 55)], 0.8) }, towel.g);
  const soap = box(-20, 15, -13, 26, 52, 68, 2.5, 0.9);
  mk("path", { class: "nf lo", d: rr([P(-13, 17.5, 58), P(-13, 23.5, 58), P(-13, 23.5, 65), P(-13, 17.5, 65)], 1) }, soap.g);
  cyl(solid(g), -15, 20.5, 1.1, 47, 1.1, 52);
  // the vanity with two doors, the counter and the basin
  const cab = box(-20, -30, 12, 30, 0, TOP - 3, 3, 1.2);
  mk("path", { class: "nf lo", d: rr([P(12, -27, 4), P(12, -1.5, 4), P(12, -1.5, 28), P(12, -27, 28)], 1.5) + rr([P(12, 1.5, 4), P(12, 27, 4), P(12, 27, 28), P(12, 1.5, 28)], 1.5) + seg(P(12, -4, 18), P(12, -4, 23)) + seg(P(12, 4, 18), P(12, 4, 23)) }, cab.g);
  const top = box(-20, -32, 14, 32, TOP - 3, TOP, 2.5, 1.2);
  mk("path", { class: "nf", d: poly(ringAt(P, rrect(-11, -15, 9, 15, 10, 14), TOP)) }, top.g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-8, -12, 6, 12, 7, 14), TOP - 6)) }, top.g);
  place(flatDot(top.g, C, 1.4, "dot off"), P(-1, 0, TOP - 6));
  // the tap: foot, riser with its sensor eye, spout, nozzle, then the water
  cyl(solid(g), -16, 0, 3, TOP, 3, TOP + 2);
  const riser = cyl(solid(g), -16, 0, 1.9, TOP + 2, 1.9, NZ + 5);
  const eye = mk("ellipse", { rx: 1.5, ry: 1.5, class: "dot" }, riser.g);
  place(eye, P(-14.1, 0, TOP + 9));
  const sp = [];
  for (const x of [-16, NX]) sp.push(...ring(1.7, x, 0, NZ + 5.5, 12), ...ring(1.7, x, 0, NZ + 2.5, 12));
  solid(g).sil.setAttribute("d", poly(hull(sp)));
  cyl(solid(g), NX, 0, 1.9, NZ, 1.9, NZ + 4);
  const water = solid(g);

  const len = tween(0);
  let last = NaN;
  function draw(l) {
    if (l === last) return;
    last = l;
    water.sil.setAttribute("d", l < 0.3 ? "" : poly(hull(ring(1.6, NX, 0, NZ, 12).concat(ring(2.2, NX, 0, NZ - l, 12)))) + (l > 8 ? poly(ring(3 + (l - 8) * 0.5, NX, 0, TOP - 6, 24)) : ""));
  }
  const B = register(stage, (_dt, now) => { draw(tval(len, now)); return !tdone(len, now); });
  bag.add(B.unregister);

  let cur = -1;
  function set(t) {
    const on = t >= 0, sec = on ? Math.max(1, Math.round(t * max)) : 0, lit = on ? Math.ceil((sec / max) * ND) : 0;
    tset(len, on ? NZ - TOP + 6 : 0, performance.now(), 0);
    water.sil.classList.toggle("hi", on);
    eye.setAttribute("class", on ? "dot off" : "dot");
    dots.forEach((e, i) => e.setAttribute("class", i < lit ? "dot m" : "dot off"));
    read.textContent = on ? sec + " s" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      cur = x < -26 || x > 18 || Math.abs(y) > 36 ? -1 : clamp((34 - y) / 68, 0, 1);
      set(cur);
    },
    leave: () => set((cur = -1)),
  }));
  bag.add(() => svg.replaceChildren());
  set(-1);
  return { set: (v) => { max = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "handwashing",
  means: "A hand hygiene station: the pointer at the basin runs water from the sensor tap, and its place along the counter sets the wash timer.",
  rules: [1, 4, 5, 8],
  range: [10, 20, 40],
  tour: [[159, 210], [222, 178], [254, 162], null],
  mount,
});
