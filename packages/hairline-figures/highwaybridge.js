/**
 * Highway bridge: a cable-stayed road bridge, its deck hung from an A-shaped
 * pylon by two fans of cables. The deck is eleven segments; the one under the
 * pointer is hoisted, its neighbours follow less and less, and the cables
 * draw tight. At rest the deck keeps a low camber and one segment is bright.
 * The slider is how high the hoist goes.
 *
 * The pattern: a falloff along one line (terrain, in one dimension); the hit
 * is on the resting deck's plane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, W = 15, H = 8.5, Z = 24, T = 4, MID = 5, FAV = 8, X0 = -(N * W) / 2;
const mid = (k) => X0 + (k + 0.5) * W, rest = (k) => 4 * Math.cos(((k - MID) / MID) * 1.35);
const legY = (z) => 24 * (1 - z / 100);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[0, 0, 108], [98, 32, -5], [-98, 32, -5], [-98, -32, -5], [98, -32, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the water, the far bank, the pylon's footing
  box(g, -98, -32, 98, 32, -5, 0, 4, 1.4);
  for (const [x, y, l] of [[-58, 18, 16], [-36, -17, 14], [34, 18, 18], [62, -16, 14], [50, 8, 12], [-46, 6, 10]]) mk("path", { class: "nf lo", d: seg(P(x - l / 2, y, 0), P(x + l / 2, y, 0)) }, g);
  const bank = (x0, x1) => {
    box(g, x0, -25, x1, 25, 0, 11, 3, 1.4);
    box(g, x0 + 1, -H, x1 - 1, H, 11, Z + T, 1, 0.9);
    mk("path", { class: "nf lo", d: seg(P(x0 + 3, 0, Z + T), P(x1 - 3, 0, Z + T)) }, g);
  };
  bank(-98, X0 + 0.6);
  box(g, -8, -29, 8, 29, 0, 6, 8, 1.4);
  const leg = (s) => {
    const a = rrect(-3.6, s * legY(6) - 3.2, 3.6, s * legY(6) + 3.2, 1, 4), b = rrect(-2.6, s * legY(90) - 2, 2.6, s * legY(90) + 2, 0.8, 4);
    mk("path", { class: "sil", d: poly(hull(ringAt(P, a, 6).concat(ringAt(P, b, 90)))) }, g);
  };
  leg(-1);
  box(g, -2, -15, 2, 15, Z - 6, Z - 1, 0.8, 0.6);

  const segs = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g);
    segs.push({ k, s, lane: mk("path", { class: "nf lo" }, s.g), sp: spring(rest(k)), drawn: NaN });
  }
  const line = (c) => mk("path", { class: c }, g);
  for (const s of segs) if (s.k !== MID) s.far = line("nf lo");
  const cars = [[2, 0, 10], [7, 0, 13]].map(([k, y, l]) => ({ k, y, l, a: solid(g), b: solid(g) }));
  for (const s of segs) if (s.k < MID) s.near = line("nf sil");
  leg(1);
  box(g, -3.2, -4.2, 3.2, 4.2, 88, 104, 1.6, 1);
  for (const s of segs) if (s.k > MID) s.near = line("nf sil");
  bank(-X0 - 0.6, 98);

  function draw(s) {
    const z = s.sp.x;
    if (Math.abs(z - s.drawn) < 0.01) return;
    s.drawn = z;
    const x = mid(s.k), zt = Z + T + z, [o, i] = rings(x - W / 2 + 0.3, -H, x + W / 2 - 0.3, H, 0.8, 0.9);
    put(s.s, prism(P, front, o, i, Z + z, zt));
    s.lane.setAttribute("d", seg(P(x - 4, 0, zt), P(x + 4, 0, zt)));
    const d = Math.abs(s.k - MID);
    for (const c of cars) if (c.k === s.k) {
      const [a, ai] = rings(x - c.l / 2, c.y - 3.4, x + c.l / 2, c.y + 3.4, 1, 0.6), [b] = rings(x - c.l / 2 + 1.6, c.y - 2.8, x + c.l / 2 - 2.6, c.y + 2.8, 0.9, 0.4);
      put(c.a, prism(P, front, a, ai, zt + 0.4, zt + 3)); put(c.b, prism(P, front, b, null, zt + 3, zt + (c.l > 10 ? 7 : 5)));
    }
    if (!d) return;
    // a cable sags while its segment hangs low and draws straight as it is hoisted
    const za = 64 + d * 6, sag = 3.2 * clamp(1 - (z - rest(s.k)) / 9, 0, 1);
    for (const [el, sd] of [[s.far, -1], [s.near, 1]]) {
      const pts = [];
      for (let q = 0; q <= 8; q++) { const t = q / 8; pts.push(P(x * t, sd * (legY(za) * (1 - t) + (H - 1) * t), za + (zt - za) * t - sag * 4 * t * (1 - t))); }
      el.setAttribute("d", open(pts));
    }
  }
  const B = register(stage, (dt) => { let m = false; for (const s of segs) { if (stepS(s.sp, dt)) m = true; draw(s); } return m; });
  bag.add(B.unregister);

  let at = null;
  function aim() {
    const n = at === null ? FAV : clamp(Math.floor((at - X0) / W), 0, N - 1);
    for (const s of segs) {
      const u = at === null ? 0 : Math.abs(mid(s.k) - at) / W;
      s.sp.t = at === null ? rest(s.k) : rest(s.k) * 0.5 + top * Math.max(0.05, Math.exp(-(u * u) / 5));
      for (const el of [s.s.sil, s.near]) if (el) el.classList.toggle("hi", s.k === n);
    }
    read.textContent = at === null ? "rest" : Math.round(Z + segs[n].sp.t) + " m";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], Z + T); at = Math.abs(y) < 60 ? clamp(x, X0, -X0) : null; aim(); },
    leave: () => { at = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "highwaybridge",
  means: "A cable-stayed bridge: the deck segment under the pointer is hoisted, its neighbours follow, and the cables draw tight.",
  rules: [1, 3, 5, 8],
  range: [10, 24, 32],
  tour: [[153, 135], [228, 176], [301, 212], null],
  mount,
});
