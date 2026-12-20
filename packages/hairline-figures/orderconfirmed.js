/**
 * Order confirmed: an open parcel whose four flaps stand ajar, a tray inside
 * carrying a solid tick, and a ribbon of receipt running over one flap to the
 * ground. The pointer's height lifts the tray: the tick rises clear and the
 * flaps fold back. At rest the tick stands half out, bright. The slider is
 * how far it can rise.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * height on screen, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 50, H = 32, FL = 23, REST = 0.42, R = Math.SQRT1_2;
const TICK = [[-25, 20], [-17, 28], [-6, 17], [18, 42], [26, 34], [-6, 1]];

/** An extruded outline: front points F, the same points at the back B. Its silhouette and the visible front edges. */
function slab(F, B) {
  const n = F.length, e = [B[0][0] - F[0][0], B[0][1] - F[0][1]];
  let area = 0;
  F.forEach((p, i) => { const q = F[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const back = F.map((p, i) => { const q = F[(i + 1) % n]; return ((q[1] - p[1]) * e[0] - (q[0] - p[0]) * e[1]) * Math.sign(area) > 1e-6; });
  const out = [], cr = [];
  F.forEach((p, i) => {
    const a = back[(i + n - 1) % n], b = back[i];
    out.push(a ? B[i] : p);
    if (a !== b) out.push(b ? B[i] : p);
    if (b) cr.push(seg(p, F[(i + 1) % n]));
  });
  return { sil: poly(out), crease: cr.join("") };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-FL, 0, H + 10], [0, -FL, H + 10], [43, 7, 78], [7, 43, 70], [W, W, 0], [104, 34, 0], [0, W + FL, H]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const flaps = [0, 1].map(() => ({ el: mk("path", { class: "sil" }, g) }));
  mk("path", { class: "", d: poly([P(0, 0, H), P(W, 0, H), P(W, W, H), P(0, W, H)]) }, g);
  mk("path", { class: "nf lo", d: seg(P(0.5, 0.5, H), P(0.5, 0.5, 2)) }, g);
  const tray = solid(g), tick = solid(g);
  // the two near walls, over whatever stands inside
  const wall = fillet([P(0, W, H), P(W, W, H), P(W, 0, H), P(W, 0, 0), P(W, W, 0), P(0, W, 0)], [1, 2, 1, 5, 7, 5], 5);
  mk("path", { class: "sil", d: poly(wall) }, g);
  // packing tape down one wall, a plain address label on the other
  mk("path", { class: "nf lo", d: open([P(20, W, H), P(20, W, 20), P(29, W, 20), P(29, W, H)]) }, g);
  flaps.push({ el: mk("path", { class: "sil" }, g) }, { el: mk("path", { class: "sil" }, g) });
  const slip = solid(g);
  const t = spring(REST);
  let last = NaN;

  /** A flap hinged on one rim edge, a = its angle above level, outward. */
  function flap(k, a) {
    const o = FL * Math.cos(a), z = H + FL * Math.sin(a), q = 2.5;
    const f = [
      [[0, 0, H], [0, W, H], [-o, W - q, z], [-o, q, z]], [[0, 0, H], [W, 0, H], [W - q, -o, z], [q, -o, z]],
      [[0, W, H], [W, W, H], [W - q, W + o, z], [q, W + o, z]], [[W, 0, H], [W, W, H], [W + o, W - q, z], [W + o, q, z]],
    ][k];
    flaps[k].el.setAttribute("d", poly(fillet(f.map((p) => P(...p)), [1, 1, 5, 5], 4)));
    return [W + o, z];
  }
  function draw(v) {
    if (v === last) return;
    last = v;
    const z = lerp(8, 33, v), a = lerp(0.28, -0.75, v);
    const [r, i] = rings(4, 4, W - 4, W - 4, 3, 1.4);
    put(tray, prism(P, front, r, i, z - 3, z));
    const at = (d) => fillet(TICK.map(([u, w]) => P(W / 2 + (u + d) * R, W / 2 + (d - u) * R, z + w)), [3, 3, 3, 3, 3, 4], 4);
    put(tick, slab(at(5), at(-5)));
    flap(0, lerp(1.35, 0.15, v)); flap(1, lerp(1.35, 0.15, v)); flap(2, a);
    const [ex, ez] = flap(3, a);
    // the receipt: over the flap, down to the ground and out, its end curling up
    const path = [[W - 0.5, H], [W + 1, H + 0.6], [ex, ez + 1], [ex + 3, ez - 3], [ex + 4, 6], [ex + 7, 1.5], [ex + 12, 0.5], [ex + 26, 0.5], [ex + 31, 2.5], [ex + 34, 6]];
    const A = path.map(([x, zz]) => P(x, 16, zz)), B = path.map(([x, zz]) => P(x, 34, zz));
    const x9 = path[9], zig = [1, 2, 3, 4, 5].map((j) => P(x9[0] + (j % 2 ? 1.6 : 0), 16 + j * 3, x9[1] + (j % 2 ? 1.8 : 0)));
    const line = (x, zz, y1) => seg(P(x, 20, zz), P(x, y1, zz));
    put(slip, {
      sil: poly(A.concat(zig, B.slice().reverse())),
      crease: line(ex + 14, 0.5, 30) + line(ex + 18, 0.5, 26) + line(ex + 22, 0.5, 30) + line(lerp(W, ex, 0.4), lerp(H, ez, 0.4) + 1, 30) + line(lerp(W, ex, 0.7), lerp(H, ez, 0.7) + 1, 26),
    });
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const v = p ? clamp((235 - p[1]) / 150, 0, 1) : null;
    t.t = v === null ? REST : v * reach;
    read.textContent = v === null ? "rest" : Math.round(v * 100) + "%";
    B.wake();
  }
  tick.sil.classList.add("hi");
  aim(null); draw(REST);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "orderconfirmed",
  means: "An open parcel with a tick inside: raise the pointer and the tick rises clear while the flaps fold back.",
  rules: [1, 3, 5, 8],
  range: [0.75, 1, 1.1],
  tour: [[233, 83], [202, 215], [202, 120], null],
  mount,
});
