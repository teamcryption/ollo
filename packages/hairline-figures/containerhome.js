/**
 * Container home: two shipping containers stacked on a slab, the lower one a
 * living room with a door, a step and a wide window, the upper one glazed at
 * both ends. The pointer swings the upper container across the lower on one
 * spring, its long axis turning to point at it. At rest it lies nearly square
 * across, its glazed end bright. The slider is how far it may swing.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * a fixed plane at the joint between the two containers.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 31, W = 12, Z = 3, H = 21, REST = 76;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 3.65);
  const ext = [[-38, -20, 0], [38, -20, 0], [38, 23, 0], [-38, 23, 0]];
  for (let k = 0; k < 24; k++) { const a = (k / 12) * Math.PI; ext.push([33 * Math.cos(a), 33 * Math.sin(a), Z + 2 * H + 1]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const quad = (pts) => poly(fillet(pts.map((p) => P(...p)), [2, 2, 2, 2]));

  // a container's faces, in its own axes: T takes (along, across) to the world
  const ribs = (T, v, spans, z) => spans.map(([a, b]) => {
    let d = "";
    for (let u = a; u <= b + 0.01; u += 3) d += seg(P(...T(u, v), z + 3), P(...T(u, v), z + H - 3));
    return d;
  }).join("");
  const pane = (T, v, u0, u1, z0, z1, cut) => {
    let d = quad([[...T(u0, v), z0], [...T(u1, v), z0], [...T(u1, v), z1], [...T(u0, v), z1]]);
    for (const u of cut) d += seg(P(...T(u, v), z0), P(...T(u, v), z1));
    return d;
  };
  const glass = (T, u) => {
    const q = (v0, v1, z0, z1) => quad([[...T(u, v0), z0], [...T(u, v1), z0], [...T(u, v1), z1], [...T(u, v0), z1]]);
    return q(-W + 2.2, W - 2.2, Z + H + 2.8, Z + 2 * H - 2.4);
  };

  // the slab, the lower container, its door, window and step
  box(-37, -18, 37, 23, 0, Z, 3, 1.2);
  box(-L, -W, L, W, Z, Z + H);
  const I = (u, v) => [u, v];
  mk("path", { class: "nf lo", d: ribs(I, W, [[-28, -25], [25, 28]], Z) + pane(I, W, -8, 21, Z + 4, Z + H - 3.5, [2, 11.5]) }, g);
  mk("path", { class: "nf", d: pane(I, W, -21, -12, Z, Z + H - 3.5, []) }, g);
  const S = (u, v) => [v, u];
  mk("path", { class: "nf lo", d: pane(S, L, -8, 8, Z + 5, Z + H - 4, [0]) }, g);
  box(-23, W + 0.5, -10, W + 5, Z, Z + 1.6, 1, 0.6);

  // the upper container, redrawn as it turns
  const up = solid(g), marks = mk("path", { class: "nf lo" }, up.g), end = mk("path", { class: "nf" }, up.g), bars = mk("path", { class: "nf lo" }, up.g);
  const R0 = rrect(-L, -W, L, W, 1.2, 4), R1 = rrect(-L + 1, -W + 1, L - 1, W - 1, 0.6, 4);
  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (Math.abs(deg - last) < 0.01) return;
    last = deg;
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const turn = (ring) => ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(up, prism(P, front, turn(R0), turn(R1), Z + H, Z + 2 * H));
    const T = (u, v) => [u * c - v * s, u * s + v * c];
    const e = c + s >= 0 ? L : -L, f = c - s >= 0 ? W : -W, z = Z + H;
    marks.setAttribute("d", Math.abs(c - s) < 0.12 ? "" : ribs(T, f, [[-28, -16], [16, 28]], z) + pane(T, f, -12, 12, z + 6, z + H - 4, [-4, 4]));
    const thin = Math.abs(c + s) < 0.12;
    end.setAttribute("d", thin ? "" : glass(T, e));
    bars.setAttribute("d", thin ? "" : [-3.2, 3.2].map((v) => seg(P(...T(e, v), z + 2.8), P(...T(e, v), z + H - 2.4))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    if (over) {
      let d = (Math.atan2(over[1], over[0]) * 180) / Math.PI;
      d -= 180 * Math.round(d / 180);
      if (Math.hypot(...over) > 5) sp.t = clamp(d, -lim, lim);
    } else sp.t = REST;
    up.sil.classList.toggle("hi", !!over);
    end.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(Math.abs(sp.t)) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], Z + H); over = Math.hypot(...q) > 62 ? null : q; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  aim();
  return { set: (v) => { lim = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "containerhome",
  means: "A home of two stacked shipping containers: the upper one swings across the lower to point at the pointer.",
  rules: [1, 3, 5, 8],
  range: [40, 75, 90],
  tour: [[290, 130], [110, 130], [200, 220], null],
  mount,
});
