/**
 * Curing light: a dental curing wand standing in its round charging base,
 * a long cylinder with a short head bent toward the tooth and a lens at its
 * tip. The pointer on the ground is where the light should fall: the wand
 * tilts toward it, the head aims at it, and the lens turns bright. At rest
 * the wand leans a little and the base's charge dot is bright. The slider is
 * how quickly the wand follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights); the hit is on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const RB = 22, HB = 12, PZ = 16, LEN = 54, RW = 5, HL2 = 12, RMAX = 60, REST = [-20, 16];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [-34, -34, 58], [34, 34, 58], [0, 0, PZ + LEN + 8], [36, -36, 56], [-36, 36, 56]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB, 48), circ(RB - 1.6, 48), 0, HB));
  mk("path", { class: "nf lo", d: poly(circ(RW + 2, 24).map((q) => P(q.u, q.v, HB))) }, g);
  const charge = mk("circle", { r: 2.4, class: "dot" }, g);
  place(charge, P(RB * 0.55, RB * 0.55, HB));
  const wand = mk("path", { class: "sil" }, g), head = mk("path", { class: "sil" }, g), lens = mk("path", { class: "nf" }, g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const ax = spring(REST[0], opts), ay = spring(REST[1], opts);
  let lastKey = "";

  function ring(c, d, r) {
    const z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
    const n = Math.hypot(...u); u = u.map((x) => x / n);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
  }
  const unit = (d) => { const n = Math.hypot(...d); return d.map((x) => x / n); };

  function draw() {
    const key = ax.x.toFixed(2) + "," + ay.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const d = unit([ax.x * 0.55, ay.x * 0.55, 60]), p0 = [0, 0, PZ];
    const p1 = p0.map((x, j) => x + d[j] * LEN);
    wand.setAttribute("d", poly(hull(ring(p0, d, RW).concat(ring(p1, d, RW)))));
    const d2 = unit([ax.x - p1[0], ay.x - p1[1], -p1[2]]);
    const p2 = p1.map((x, j) => x + d2[j] * HL2), tip = ring(p2, d2, RW - 0.6);
    head.setAttribute("d", poly(hull(ring(p1, d2, RW + 0.4).concat(tip))));
    lens.setAttribute("d", poly(tip));
  }

  const B = register(stage, (dt) => { const a = stepS(ax, dt), b = stepS(ay, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function set(t) {
    const on = t !== null;
    [ax.t, ay.t] = on ? t : REST;
    lens.classList.toggle("hi", on);
    charge.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? 5 + Math.round((Math.hypot(...t) / RMAX) * 15) + " s" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > RMAX + 30) { set(null); return; }
      const k = r < 1 ? 1 : clamp(r, 0, RMAX) / r;
      set([x * k, y * k]);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { ax.k = ay.k = 100 * v; ax.c = ay.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "curinglight",
  means: "A dental curing light: the wand tilts toward the pointer and its lens tip lights up where it aims.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[243, 299], [176, 185], [150, 280], null],
  mount,
});
