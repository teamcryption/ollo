/**
 * Wood gasifier stove: a tall round burner on a low foot, a ring of air
 * holes at its base, a collar at the top and a hopper lid hinged at one side.
 * The pointer is the draught: the nearer it comes, the further the lid swings
 * open on its spring and the gas flame rises out of the mouth, bright. At
 * rest the lid stands ajar with no flame, the lid bright. The slider is how
 * high the flame climbs.
 *
 * The pattern: one continuous value (terrain's spring) from the pointer's
 * distance on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 16, H = 46, TOP = 49, LR = 17, REACH = 110, D = [Math.SQRT1_2, -Math.SQRT1_2];

function mount({ stage, svg, read }, value) {
  let gain = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-20, -20, 0], [20, 20, 0], [-20, 20, 0], [20, -20, 0], [14, -14, TOP + 36], [26, -26, TOP + 4], [0, 0, TOP + 38]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(19, 48), circ(17.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(R, 48), circ(R - 1.4, 48), 3, H));
  for (let i = -3; i <= 3; i++) {
    const a = Math.PI / 4 + i * 0.32;
    place(flatDot(g, C, 1.3, "dot off"), P(R * Math.cos(a), R * Math.sin(a), 9));
  }
  put(solid(g), prism(P, front, circ(LR, 48), circ(13, 48), H, TOP - 1));
  const lid = mk("path", { class: "sil" }, g);
  const flame = mk("path", { class: "nf" }, g), core = mk("path", { class: "nf lo" }, g);
  const disc = circ(LR, 40);

  function lidPath(phi) {
    const c = Math.cos(phi), s = Math.sin(phi), pts = [];
    for (const q of disc) {
      const along = q.u * D[0] + q.v * D[1], tu = q.u - along * D[0], tv = q.v - along * D[1];
      const sp = LR - (LR - along) * c, dz = (LR - along) * s;
      for (const th of [0, 2.4]) pts.push(P(tu + sp * D[0] + th * s * D[0], tv + sp * D[1] + th * s * D[1], TOP + dz + th * c));
    }
    return poly(hull(pts));
  }
  function flamePath(hgt, wid) {
    const pts = [], e = [Math.SQRT1_2, -Math.SQRT1_2];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, w = wid * Math.sin(Math.PI * (0.18 + 0.82 * t)) * (1 - 0.45 * t);
      pts.push([t, w]);
    }
    const side = (sg) => pts.map(([t, w]) => P(sg * w * e[0], sg * w * e[1], TOP + 1 + t * hgt));
    return poly(fillet(side(1).concat(side(-1).reverse().slice(1)), new Array(25).fill(1.2), 2));
  }

  const sp = spring(0);
  let drawn = NaN;
  function draw(p) {
    if (Math.abs(p - drawn) < 1e-4) return;
    drawn = p;
    lid.setAttribute("d", lidPath(((26 + p * 76) * Math.PI) / 180));
    const hgt = Math.max(0, p - 0.22) * 40 * gain;
    flame.setAttribute("d", hgt < 1 ? "" : flamePath(hgt, 9));
    core.setAttribute("d", hgt < 6 ? "" : flamePath(hgt * 0.55, 4.5));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function set(p) {
    sp.t = p;
    const on = p > 0;
    flame.classList.toggle("hi", on);
    lid.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(320 + p * 540) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), d = Math.hypot(x, y);
      set(d > REACH ? 0 : clamp(1.15 - d / REACH, 0.15, 1));
    },
    leave: () => set(0),
  }));
  bag.add(() => svg.replaceChildren());
  set(0);
  draw(0);
  return { set: (v) => { gain = v; drawn = NaN; draw(sp.x); }, destroy: bag.dispose };
}

hairline({
  name: "gasifier",
  means: "A wood gasifier stove: its hopper lid swings open and the gas flame rises higher the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.15],
  tour: [[185, 293], [86, 273], [290, 262], null],
  mount,
});
