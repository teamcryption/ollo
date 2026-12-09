/**
 * Windcatcher: a tall square tower with a vent head and a flat cap, a flap
 * hinged under the cap on each of the head's four faces, and slits behind
 * them. The pointer is where the wind comes from: the flaps facing it swing
 * open on their springs, the far ones stay shut, and the most open one is
 * bright. At rest one flap stands ajar, bright. The slider is how far the
 * flaps can open.
 *
 * The pattern: a continuous aim (terrain's spring, one per flap); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, open, poly, prism, proj, rings, rad, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 60, HZ = 84, HT = 90, W = 15, FL = 18, FW = 10;
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const REST = [0.32, 0.06, 0.04, 0.1], FAV = 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.55);
  const reach = W + FL;
  fit(C, [[-W, -W, 0], [W, W, 0], [W, -W, 0], [-W, W, 0], [reach, 0, HZ], [0, reach, HZ], [-reach, 0, HZ], [0, -reach, HZ], [0, 0, HT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const flaps = SIDES.map(([nx, ny], k) => ({ k, nx, ny, o: spring(REST[k]), last: NaN }));
  const makeFlap = (f) => { f.el = mk("path", { class: "sil" }, g); f.edge = mk("path", { class: "nf lo" }, g); };
  makeFlap(flaps[2]); makeFlap(flaps[3]);

  const [br, bi] = rings(-W + 2, -W + 2, W - 2, W - 2, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, H));
  const [hr, hi] = rings(-W, -W, W, W, 3, 1.4);
  put(solid(g), prism(P, front, hr, hi, H, HT - 4));
  // the slits on the two near faces, under where the flaps close
  for (const [nx, ny] of [SIDES[0], SIDES[1]]) {
    for (const t of [-6, 0, 6]) {
      const q = (z) => P(nx * W + -ny * t, ny * W + nx * t, z);
      mk("path", { d: open([q(H + 6), q(HZ - 4)]), class: "nf lo" }, g);
    }
  }
  makeFlap(flaps[0]); makeFlap(flaps[1]);
  const [cr, ci] = rings(-W - 3, -W - 3, W + 3, W + 3, 3, 1.4);
  put(solid(g), prism(P, front, cr, ci, HT - 4, HT));

  function draw(f) {
    if (f.o.x === f.last) return;
    f.last = f.o.x;
    const a = rad(4 + 76 * clamp(f.o.x, 0, 1) * amp), tx = -f.ny, ty = f.nx, c = W + 0.4;
    const hx = f.nx * c, hy = f.ny * c, ox = f.nx * (c + FL * Math.sin(a)), oy = f.ny * (c + FL * Math.sin(a)), oz = HZ - FL * Math.cos(a);
    const pts = [P(hx + tx * FW, hy + ty * FW, HZ), P(hx - tx * FW, hy - ty * FW, HZ), P(ox - tx * FW, oy - ty * FW, oz), P(ox + tx * FW, oy + ty * FW, oz)];
    f.el.setAttribute("d", poly(fillet(pts, [1.5, 1.5, 1.5, 1.5])));
    const m = 0.25;
    f.edge.setAttribute("d", open([P(lerp3(hx, ox, m) - tx * (FW - 2), lerp3(hy, oy, m) - ty * (FW - 2), lerp3(HZ, oz, m)), P(lerp3(hx, ox, m) + tx * (FW - 2), lerp3(hy, oy, m) + ty * (FW - 2), lerp3(HZ, oz, m))]));
  }
  const lerp3 = (a, b, t) => a + (b - a) * t;

  const B = register(stage, (dt) => {
    let moving = false;
    for (const f of flaps) { if (stepS(f.o, dt)) moving = true; draw(f); }
    return moving;
  });
  bag.add(B.unregister);

  function aim(p) {
    let best = FAV, s = 0;
    if (p) {
      const [x, y] = p, r = Math.hypot(x, y), th = Math.atan2(y, x);
      s = clamp(r / 70, 0.35, 1);
      let bv = -1;
      flaps.forEach((f) => { const d = Math.max(0, Math.cos(th - Math.atan2(f.ny, f.nx))); f.o.t = Math.pow(d, 1.5) * s; if (f.o.t > bv) { bv = f.o.t; best = f.k; } });
    } else flaps.forEach((f) => { f.o.t = REST[f.k]; });
    flaps.forEach((f) => f.el.classList.toggle("hi", f.k === best));
    read.textContent = p ? (s * 9 * amp).toFixed(1) + " m/s" : "rest";
    B.wake();
  }
  let over = null;
  aim(null);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.hypot(x, y) > 120 ? null : [x, y]; aim(over); },
    leave: () => { over = null; aim(null); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; flaps.forEach((f) => { f.last = NaN; }); aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "windcatcher",
  means: "A windcatcher tower: the vent flaps facing the pointer swing open to catch the wind, the far ones stay shut.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[101, 301], [308, 300], [200, 188], null],
  mount,
});
