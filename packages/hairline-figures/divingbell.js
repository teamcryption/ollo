/**
 * Diving bell: a domed bell with portholes, hung on a cable from a gantry that
 * straddles a moon pool in a ship's deck. The pointer's height says how far
 * to lower it: the bell pays out toward the pointer, on a spring. At rest it
 * hangs high, the winch drum on the beam bright. The slider is the spring.
 *
 * The pattern: one continuous value (a spring), read from the pointer's
 * screen height against fixed bands, so the hit never moves with the bell.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, run, open, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 16, H = 18, DOME = 11, TOP = 96, GY = 32, DMAX = 58, DMIN = 2, REST = 44;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-44, -44, -6], [44, 44, -6], [44, -44, -6], [-44, 44, -6], [0, -GY - 4, TOP + 8], [0, GY + 4, TOP + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-44, -44, 44, 44, 8, 2);
  put(solid(g), prism(P, front, dr, di, -6, 0));
  mk("path", { class: "nf dash", d: poly(ringAt(P, disc(R + 6), 0.2)) }, g);
  const leg = (y) => { const [a, b] = rings(-3, y - 3, 3, y + 3, 2.5, 1); put(solid(g), prism(P, front, a, b, 0, TOP)); };
  leg(-GY);
  const bell = solid(g), ports = mk("path", { class: "nf lo" }, g), cable = mk("path", { class: "nf" }, g);
  leg(GY);
  const [br, bi] = rings(-3.5, -GY - 3.5, 3.5, GY + 3.5, 2.5, 1);
  put(solid(g), prism(P, front, br, bi, TOP, TOP + 6));
  const drum = mk("path", { class: "nf" }, g);
  drum.setAttribute("d", poly(hull(ringAt(P, disc(5, 24), TOP + 6).concat(ringAt(P, disc(5, 24), TOP + 11)))));
  const d = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const z = Math.round(d.x * 20) / 20;
    if (z === last) return;
    last = z;
    const pts = ringAt(P, disc(R), z);
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(R * Math.cos(t) + 0.01, 32), z + H + DOME * Math.sin(t))); }
    bell.sil.setAttribute("d", poly(hull(pts)));
    bell.cr.setAttribute("d", open(ringAt(P, run(disc(R - 0.3), front), z + H)) + open(ringAt(P, run(disc(R - 0.3), front), z + 3)));
    let p = "";
    for (const a of [Math.PI / 4 - 0.75, Math.PI / 4 + 0.75]) {
      const cx = Math.cos(a), cy = Math.sin(a), tx = -cy, ty = cx;
      const ring = Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(R * cx + 3.2 * Math.cos(t) * tx, R * cy + 3.2 * Math.cos(t) * ty, z + 10 + 3.2 * Math.sin(t)); });
      p += poly(ring);
    }
    ports.setAttribute("d", p);
    cable.setAttribute("d", seg(P(0, 0, TOP), P(0, 0, z + H + DOME)));
  }

  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);
  const yHi = P(0, 0, DMAX + H / 2)[1], yLo = P(0, 0, DMIN + H / 2)[1], xMid = P(0, 0, 0)[0];

  function set(target) {
    const over = target != null;
    d.t = over ? target : REST;
    bell.sil.classList.toggle("hi", over);
    drum.classList.toggle("hi", !over);
    read.textContent = over ? Math.round((TOP - target) / 3) + " m" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - xMid) > 80 || sy < yHi - 40 || sy > yLo + 50) return set(null);
      set(DMAX - (DMAX - DMIN) * clamp((sy - yHi) / (yLo - yHi), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { d.k = 100 * v; d.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "divingbell",
  means: "A diving bell on a gantry over a moon pool: it lowers on its cable toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 103], [200, 179], [200, 224], null],
  mount,
});
