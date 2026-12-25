/**
 * Emotion recognition: a face mask on a stand, turned to the viewer, with
 * two eyes, two brows and a mouth. The pointer's place across the base sets
 * the mood it reads, on a spring: toward one side the mouth curves up, the
 * brows lift and the eyes narrow in a smile; toward the other the mouth
 * turns down and the brows tilt sad. At rest it holds a slight smile, the
 * mouth bright. The slider is how far the expression swings.
 *
 * The pattern: a continuous position (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FZ = 56, FW = 21, FH = 27, TH = 3, REST = 0.35, Q = Math.SQRT1_2;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// a point on the mask: u across the face (screen right), z up, d out of the face toward the viewer
const W = (u, z, d) => [(u + d) * Q, (d - u) * Q, z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value / 100;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], W(-FW, FZ + FH, 0), W(FW, FZ + FH, 0)], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const Pw = (u, z, d) => P(...W(u, z, d));

  // the stand: a rounded foot, a neck
  const [o, i] = rings(-22, -22, 22, 22, 8, 2);
  put(solid(g), prism(P, front, o, i, 0, 5));
  put(solid(g), prism(P, front, disc(0, 0, 4), disc(0, 0, 3), 5, FZ - FH + 6));
  // the mask: an egg-shaped plate given a thickness, a crease inside its face
  const outline = (s, d) => { const pts = []; for (let k = 0; k < 48; k++) { const t = (k / 48) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t); pts.push(Pw(s * FW * c * (sn < 0 ? 1 - 0.22 * sn * sn : 1), FZ + s * FH * sn, d)); } return pts; };
  const mask = solid(g);
  mask.sil.setAttribute("d", poly(hull(outline(1, -TH).concat(outline(1, 0)))));
  mask.cr.setAttribute("d", poly(outline(0.93, 0)));
  // the nose: a short ridge
  mk("path", { class: "nf lo", d: open([Pw(0, FZ + 4, 0), Pw(-1.8, FZ - 4, 0), Pw(0.5, FZ - 5, 0)]) }, g);
  const eyes = mk("path", { class: "nf" }, g), brows = mk("path", { class: "nf" }, g), mouth = mk("path", { class: "nf sil" }, g);

  const e = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const up = Math.max(v, 0), dn = Math.min(v, 0);
    let ed = "", bd = "";
    for (const s of [-1, 1]) {
      const pts = [], rz = 2.3 - 1.2 * up;
      for (let k = 0; k < 20; k++) { const t = (k / 20) * Math.PI * 2; pts.push(Pw(s * 8 + 3.6 * Math.cos(t), FZ + 6 + rz * Math.sin(t), 0)); }
      ed += poly(pts);
      bd += open([Pw(s * 13, FZ + 12 + 2.5 * v, 0), Pw(s * 8, FZ + 13.5 + 2 * up - 0.5 * dn, 0), Pw(s * 4, FZ + 12 + 2 * up - 3.5 * dn, 0)]);
    }
    eyes.setAttribute("d", ed);
    brows.setAttribute("d", bd);
    const m = [];
    for (let k = 0; k <= 16; k++) { const u = -9 + (18 * k) / 16, f = 1 - (u / 9) ** 2; m.push(Pw(u, FZ - 12 - 5 * v * f, 0)); }
    for (let k = 16; k >= 0; k--) { const u = -9 + (18 * k) / 16, f = 1 - (u / 9) ** 2; m.push(Pw(u, FZ - 12 - 5 * v * f - 1.4 * up * f, 0)); }
    mouth.setAttribute("d", poly(m));
  }

  const B = register(stage, (dt) => { const moving = stepS(e, dt); draw(e.x); return moving; });
  bag.add(B.unregister);

  function set(t, active) {
    e.t = t;
    read.textContent = active ? (t >= 0 ? "joy " : "sad ") + Math.round(Math.abs(t) * 100) + "%" : "rest";
    B.wake();
  }
  set(REST, false);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), u = (x - y) * Q, d = (x + y) * Q;
      if (Math.abs(u) > 34 || d < -40 || d > 40) return set(REST, false);
      set(clamp(u / 24, -1, 1) * clamp(amp, 0.2, 1), true);
    },
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "aiface",
  means: "A face mask on a stand: where the pointer sits sets the mood it reads, the mouth curving up into a smile or down into a frown.",
  rules: [1, 3, 5, 8],
  range: [20, 100, 100],
  tour: [[163, 237], [255, 237], [140, 230], null],
  mount,
});
