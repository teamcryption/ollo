/**
 * Warehouse: a portal-frame shed with its near walls cut down to a dwarf
 * wall, so the pallet racks and the steel portals show. The roof is four
 * ridged bays that telescope: the leading edge follows the pointer along the
 * shed, and each bay it meets rides over the one behind. At rest the roof
 * stands a third open, its leading bay bright. The slider is how far back
 * the roof may go.
 *
 * The pattern: one edge that follows the pointer (a spring), read on a fixed
 * plane at the eaves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, B = 28, L = N * B, W = 66, HE = 30, HR = 41, T = 2.2, REST = 82;
const roofZ = (y) => HR - (HR - HE) * Math.abs(y - W / 2) / (W / 2);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-5, -5, 0], [L + 5, W + 5, 0], [L + 5, -5, 0], [-5, W + 5, 0], [0, W / 2, HR + 8], [0, 0, HE + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
  };
  const line = (d, c = "nf lo") => mk("path", { d, class: c }, g);

  box(-5, -5, L + 5, W + 5, 0, 3, 4, 1.6);
  // the two far walls: a long side, and a gable
  box(0, 0, L, 2, 3, HE, 0.8, 0.6);
  const gable = [[0, 3], [0, HE], [W / 2, HR], [W, HE], [W, 3]];
  line(poly(gable.map(([y, z]) => P(2, y, z))), "");
  line([1, 2, 3].map((k) => seg(P(2, 4, 3 + k * 7), P(2, W - 4, 3 + k * 7))).join(""));

  const portal = [[0, 3], [0, HE], [W / 2, HR], [W, HE], [W, 3], [W - 3, 3], [W - 3, HE - 4], [W / 2, HR - 3.4], [3, HE - 4], [3, 3]];
  // a rack bay: a deck to each level, and a load on it that never fills it twice the same way
  const LOADS = [[[17, 6], [13, 5], [18, 5.4]], [[12, 5], [18, 6], [10, 4]], [[18, 6], [9, 4.4], [16, 6]], [[14, 4.4], [17, 6], [12, 5]]];
  function rack(k, y0, levels, ld) {
    const x0 = k * B + 4, x1 = x0 + B - 5;
    for (let l = 0; l < levels; l++) {
      const z = 4 + l * 8.4, [w, h] = LOADS[(k + ld) % 4][(l + ld) % 3];
      box(x0, y0, x1, y0 + 11, z, z + 1.2, 0.6, 0.4);
      box(x0 + 2, y0 + 1.6, x0 + 2 + w, y0 + 9.6, z + 1.2, z + 1.2 + h, 1.2, 0.8);
    }
    const top = 4 + levels * 8.4;
    line([x0, x1].map((x) => poly([P(x - 0.7, y0 + 11, 3), P(x + 0.7, y0 + 11, 3), P(x + 0.7, y0 + 11, top), P(x - 0.7, y0 + 11, top)])).join(""), "");
  }
  for (let k = 0; k <= N; k++) {
    line(poly(portal.map(([y, z]) => P(clamp(k * B, 2, L), y, z))), "");
    if (k < N) { rack(k, 8, 3, 0); if (k !== 3) rack(k, 42, 1 + (k === 0 ? 1 : 0), 1); }
  }
  // the near walls, cut low, with the door gap in the gable
  box(0, W - 1, L, W + 1.4, 3, 8, 0.8, 0.5);
  box(L - 1, 0, L + 1.4, 16, 3, 8, 0.8, 0.5);
  box(L - 1, 50, L + 1.4, W + 1.4, 3, 8, 0.8, 0.5);

  const soft = (pts) => { const h = hull(pts); return poly(fillet(h, h.map(() => 2.4), 3)); };
  const bays = [];
  for (let i = 0; i < N; i++) {
    const s = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
    bays.push({ i, s, m: mk("path", { class: "nf lo" }, g), last: NaN });
  }
  function drawBay(b, e) {
    const x0 = Math.min(b.i * B, e - B);
    if (x0 === b.last) return;
    b.last = x0;
    const x1 = x0 + B + 0.6, up = b.i * 1.5;
    [[-4, W / 2], [W / 2, W + 4]].forEach(([ya, yb], j) => {
      const pts = [];
      for (const x of [x0, x1]) for (const y of [ya, yb]) for (const t of [0, T]) pts.push(P(x, y, roofZ(y) + up + t));
      b.s[j].setAttribute("d", soft(pts));
    });
    // a rooflight and the sheet laps, on the near slope
    const q = (x, y) => P(x, y, roofZ(y) + up + T), xm = (x0 + x1) / 2;
    b.m.setAttribute("d", poly([q(xm - 4, W / 2 + 8), q(xm + 4, W / 2 + 8), q(xm + 4, W - 5), q(xm - 4, W - 5)])
      + seg(q(x0 + 5, W / 2 + 3), q(x0 + 5, W + 2)) + seg(q(x1 - 5, W / 2 + 3), q(x1 - 5, W + 2)));
  }
  bays[N - 1].s.forEach((p) => p.classList.add("hi"));

  const edge = spring(REST);
  const B0 = register(stage, (dt) => {
    const moving = stepS(edge, dt);
    for (const b of bays) drawBay(b, edge.x);
    return moving;
  });
  bag.add(B0.unregister);

  let at = null;
  function aim(p) {
    at = p;
    let e = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], HE);
      on = x > -14 && x < L + 34 && y > -14 && y < W + 36;
      if (on) e = clamp(x, Math.max(B, L - reach), L);
    }
    edge.t = e;
    read.textContent = on ? Math.round((L - e) / 2) + " m" : "rest";
    B0.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "warehouse",
  means: "A portal-frame warehouse: the roof telescopes back to the pointer, bay over bay, and opens the pallet racks to view.",
  rules: [1, 3, 5, 6],
  range: [44, 76, 84],
  tour: [[244, 204], [190, 150], [150, 110], null],
  mount,
});
