/**
 * Barrel steamer: a hooped barrel standing on its firebox, its lid resting
 * on top. The pointer is how much steam is let out: the higher it stands
 * over the barrel, the further the lid lifts off, and wisps of steam rise in
 * the gap. At rest the lid sits a little ajar, bright. The slider is how far
 * the lid can lift.
 *
 * The pattern: a continuous lift on a spring; the hit reads the pointer
 * against the barrel's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R0 = 20, BUL = 4, Z0 = 9, H = 42, ZT = Z0 + H, REST = 5;
const rad = (z) => R0 + BUL * Math.sin(Math.PI * clamp((z - Z0) / H, 0, 1));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-27, -27, 0], [27, 27, 0], [27, -27, 0], [-27, 27, 0], [0, 0, ZT + 34 + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the firebox, with its stoke door on the near face
  const [fr, fi] = rings(-27, -27, 27, 27, 7, 2);
  put(solid(g), prism(P, front, fr, fi, 0, Z0));
  mk("path", { class: "lo", d: poly([P(27, -7, 1.5), P(27, 7, 1.5), P(27, 7, 6.5), P(27, -7, 6.5)]) }, g);
  // the barrel: a bulged hull, its rim crease and three hoops
  const pts = [];
  for (let i = 0; i <= 10; i++) { const z = Z0 + (H * i) / 10; pts.push(...ringAt(P, circ(rad(z), 40), z)); }
  const barrel = solid(g);
  put(barrel, { sil: poly(hull(pts)), crease: open(ringAt(P, run(circ(R0 - 2, 40), front), ZT)) });
  const hoops = [0.14, 0.5, 0.86].map((f) => { const z = Z0 + H * f; return open(ringAt(P, run(circ(rad(z) + 0.1, 40), front), z)); }).join("");
  mk("path", { class: "nf lo", d: hoops }, g);
  const steam = mk("path", { class: "nf lo" }, g);
  const lid = solid(g), knob = solid(g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const l = sp.x;
    if (Math.abs(l - last) < 1e-3) return;
    last = l;
    const z = ZT + l;
    put(lid, prism(P, front, circ(R0 + 2, 48), circ(R0, 48), z, z + 2.6));
    put(knob, prism(P, front, circ(3, 20), circ(2, 20), z + 2.6, z + 6));
    let d = "";
    if (l > 4) for (const [x, y, ph] of [[-9, 3, 0], [0, -2, 2], [8, 4, 4]]) {
      const w = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; w.push(P(x + 2.4 * Math.sin(ph + t * 7), y, ZT + 1 + t * (l - 2))); }
      d += open(w);
    }
    steam.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], yb = P(0, 0, Z0)[1], yt = P(0, 0, ZT)[1] - 50;
  let on = false;
  function aim(p) {
    on = !!p && Math.abs(p[0] - cx) < 75 && p[1] > yt - 45 && p[1] < yb + 30;
    const f = on ? clamp((yb - p[1]) / (yb - yt), 0, 1) : 0;
    sp.t = on ? 3 + f * max : REST;
    lid.sil.classList.toggle("hi", true);
    read.textContent = on ? Math.round(70 + f * 30) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "barrelsteamer",
  means: "A steam barrel on its firebox: the higher the pointer, the further the lid lifts and the more steam rises.",
  rules: [1, 3, 5, 8],
  range: [16, 26, 34],
  tour: [[200, 190], [200, 130], [200, 91], null],
  mount,
});
