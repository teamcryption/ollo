/**
 * Warping mill: a tall upright reel, a cage of eight slats between a foot hub
 * and a crown, on a round plinth, with the warp wound on it as a helix. The
 * pointer's place across the reel turns it: the reel spins toward that side
 * and the warp winds further down the cage. At rest the reel holds a little
 * over one turn of warp, bright. The slider is the reach of the winding.
 *
 * The pattern: one continuous value from the pointer's screen x (a spring),
 * hit tested on a fixed screen band round the rest reel.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, N = 8, Z0 = 10, Z1 = 82, PITCH = 15, REST = 0.15;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], [0, 0, Z1 + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 36, 48), disc(0, 0, 33.5, 48), 0, 5));
  put(solid(g), prism(P, front, disc(0, 0, R + 4, 40), disc(0, 0, R + 2, 40), 5, Z0));
  const back = mk("path", { class: "nf hi" }, g);
  const cage = mk("g", {}, g);
  const slats = [];
  for (let i = 0; i < N; i++) slats.push({ s: solid(cage), d: 0 });
  const axle = { s: solid(cage), d: 0 };
  put(axle.s, prism(P, front, disc(0, 0, 3.4, 20), disc(0, 0, 2.4, 20), Z0, Z1));
  const frontW = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, disc(0, 0, R + 4, 40), disc(0, 0, R + 2, 40), Z1, Z1 + 4));
  put(solid(g), prism(P, front, disc(0, 0, 5, 20), disc(0, 0, 3.6, 20), Z1 + 4, Z1 + 9));

  const sp = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const th = 0.3 + v * Math.PI * 1.6, turns = 0.9 + v * 2.8 * amt;
    const list = slats.map((sl, i) => {
      const a = th + (i / N) * Math.PI * 2, x = R * Math.cos(a), y = R * Math.sin(a);
      put(sl.s, prism(P, front, disc(x, y, 2.6, 16), disc(x, y, 1.6, 16), Z0, Z1));
      sl.d = x + y;
      return sl;
    });
    list.push(axle);
    list.sort((a, b) => a.d - b.d).forEach((it) => cage.appendChild(it.s.g));
    let bs = "", fs = "", run = [], side = null;
    const flush = () => { if (run.length > 1) { if (side) fs += open(run); else bs += open(run); } };
    const steps = Math.ceil(turns * 40);
    for (let j = 0; j <= steps; j++) {
      const t = (j / steps) * turns * Math.PI * 2, a = th + t;
      const x = (R + 3) * Math.cos(a), y = (R + 3) * Math.sin(a), f = x + y >= 0;
      const p = P(x, y, Z1 - 7 - (t / (Math.PI * 2)) * PITCH);
      if (f !== side) { if (side !== null) run.push(p); flush(); run = [p]; side = f; } else run.push(p);
    }
    flush();
    back.setAttribute("d", bs || "M0 0");
    frontW.setAttribute("d", fs || "M0 0");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], top = P(0, 0, Z1 + 9)[1] - 30, bot = P(0, 0, 0)[1] + 50, W = R * 2.2 + 10;
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > W || sy < top || sy > bot) return -1;
    return clamp((sx - (cx - W)) / (2 * W), 0, 1);
  }
  let act = -2;
  function setActive(s) {
    if (s === act) return;
    act = s;
    sp.t = s < 0 ? REST : s;
    const turns = s < 0 ? 0.9 + REST * 2.8 * amt : 0.9 + s * 2.8 * amt;
    read.textContent = s < 0 ? "rest" : Math.round(turns * 2 * Math.PI * (R + 3) / 10) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "warpingmill",
  means: "An upright warping reel: it turns toward the pointer's side and the warp winds further down the cage.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1],
  tour: [[170, 140], [256, 129], [230, 200], null],
  mount,
});
