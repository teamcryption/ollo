/**
 * Virtual tour camera: a slim two-lens scanning head on a tripod, in the
 * middle of a round floor with a dot for every stop of its sweep. The pointer
 * is what it looks at: the head turns to face it, and the wedge it sees swings
 * over the floor. At rest it looks to the left of the viewer. The slider is
 * how quickly the head follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RF = 56, HUB = 52, HEAD = 60, TOP = 106, REST = rad(62), STOPS = 16;
const LENS = [[93, 7.6], [73, 7.6]];
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-RF, RF, -4], [RF, -RF, -4], [40, 40, -4], [0, 0, TOP + 5]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RF, 80), circ(RF - 2, 80), -4, 0));
  const wedge = mk("path", { class: "nf" }, g);
  const dots = Array.from({ length: STOPS }, (_, i) => {
    const a = (i / STOPS) * Math.PI * 2, d = flatDot(g, C, 1.5, "dot off");
    place(d, P((RF - 7) * Math.cos(a), (RF - 7) * Math.sin(a), 0));
    return { a, d };
  });
  // the tripod: three tapered legs from the hub, the far one first
  const legs = [198, 318, 78].map((deg) => {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    const at = (r, z, w) => circ(w, 10).map((q) => P(r * c + q.u, r * s + q.v, z));
    return () => {
      mk("path", { class: "sil", d: poly(hull(at(31, 0.6, 1.5).concat(at(17, 25, 1.5)))) }, g);
      mk("path", { class: "sil", d: poly(hull(at(18, 23, 2.4).concat(at(3, HUB, 2.4)))) }, g);
    };
  });
  legs[0]();
  put(solid(g), prism(P, front, circ(2.2, 20), null, 24, HUB));
  legs[1](); legs[2]();
  put(solid(g), prism(P, front, circ(6, 32), circ(5, 32), HUB - 3, HUB + 3));
  put(solid(g), prism(P, front, circ(3, 24), null, HUB + 3, HEAD));

  const grp = mk("g", {}, g), body = solid(grp);
  const back = mk("path", { class: "" }, grp);
  const eyes = LENS.map(() => {
    const e = mk("g", {}, grp);
    return { e, tube: mk("path", { class: "sil" }, e), rim: mk("path", { class: "lo" }, e), iris: mk("path", { class: "" }, e), far: mk("path", { class: "lo" }, e) };
  });
  const cap = solid(grp);
  const [BR, BI] = rings(-7, -13, 7, 13, 4, 1.3);
  put(cap, prism(P, front, circ(5, 32), circ(4, 32), TOP, TOP + 3));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, side = null, over = false;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), f = c + s > 0, at = (u, v, z) => P(u * c - v * s, u * s + v * c, z);
    put(body, prism(P, front, turn(BR, a), turn(BI, a), HEAD, TOP));
    const oval = (u, r, z) => Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return at(u, r * Math.cos(t), z + r * Math.sin(t)); });
    LENS.forEach(([z, r], i) => {
      const e = eyes[i], face = oval(11.5, r, z);
      e.tube.setAttribute("d", poly(hull(oval(7, r, z).concat(face))));
      e.rim.setAttribute("d", f ? poly(oval(11.5, r - 1.5, z)) : "");
      e.iris.setAttribute("d", f ? poly(oval(11.5, r * 0.5, z)) : "");
      e.far.setAttribute("d", f ? poly(oval(11.5, r * 0.2, z)) : "");
    });
    back.setAttribute("d", f ? "" : poly([[-8, 74], [8, 74], [8, 98], [-8, 98]].map(([v, z]) => at(-7, v, z))));
    if (f !== side) {
      side = f;
      for (const e of eyes) { if (f) back.after(e.e); else body.g.before(e.e); }
    }
    const R = RF - 12, arc = [];
    for (let i = -12; i <= 12; i++) arc.push(P(R * Math.cos(a + i * 0.04), R * Math.sin(a + i * 0.04), 0));
    wedge.setAttribute("d", open([P(0, 0, 0), ...arc, P(0, 0, 0)]));
    for (const q of dots) q.d.setAttribute("class", Math.abs(wrap(q.a - a)) < 0.5 ? "dot m" : "dot off");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(a) {
    sp.t = sp.t + wrap(a - sp.t);
    read.textContent = over ? ((Math.round(a * 180 / Math.PI) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = true;
      aim(Math.hypot(x, y) < 4 ? sp.t : Math.atan2(y, x));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  body.sil.classList.add("hi");
  draw();
  aim(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tourcamera",
  means: "A two-lens tour camera on a tripod: the head turns to face the pointer, and the wedge it sees swings over the floor.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 230], [110, 230], [270, 190], null],
  mount,
});
