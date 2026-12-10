/**
 * Pressing comb: a metal-toothed comb on a wooden handle, lying on the hot
 * plate of a small heater stove. The pointer is where the comb should go: it
 * lifts off the plate and glides toward the pointer on a spring, rising the
 * further it travels, and the read-out says how hot it still is. At rest the
 * comb lies on the plate and the plate is bright. The slider is how quickly
 * the comb follows.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SW = 44, SH = 26, PR = 13, REACH = 15, TOP = SH + 2;
const RX = 7, RY = 12, CX = 22, CY = 22;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[0, 0, 0], [SW, SW, 0], [SW, 0, 0], [0, SW, 0], [RX - REACH, RY - REACH, TOP + 26], [RX + REACH + 72, RY + REACH + 16, TOP], [RX + REACH + 72, RY - REACH, TOP + 30], [RX - REACH, RY + REACH + 16, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(3, 3, SW - 3, SW - 3, 4, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  const [sr, si] = rings(0, 0, SW, SW, 6, 1.6);
  put(solid(g), prism(P, front, sr, si, 4, SH));
  mk("path", { class: "nf lo", d: seg(P(SW, 10, 9), P(SW, SW - 10, 9)) + seg(P(10, SW, 9), P(SW - 10, SW, 9)) }, g);
  const plate = solid(g);
  put(plate, prism(P, front, disc(CX, CY, PR), disc(CX, CY, PR - 2.5), SH, TOP));

  const cg = mk("g", {}, g), teeth = mk("path", { class: "nf" }, cg), spine = solid(cg), neck = solid(cg), handle = solid(cg);
  const ox = spring(RX, { k: 100 * value, c: 18 * Math.sqrt(value) }), oy = spring(RY, { k: 100 * value, c: 18 * Math.sqrt(value) }), oz = spring(TOP + 0.4, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const x = ox.x, y = oy.x, z = oz.x, key = [x, y, z].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    let d = "";
    for (let i = 0; i < 10; i++) { const tx = x + 1.6 + i * 3; d += seg(P(tx, y + 4, z + 0.8), P(tx, y + 17, z + 0.8)); }
    teeth.setAttribute("d", d);
    const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [a, c] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, c, z0, z1)); };
    box(spine, x, y, x + 31, y + 4.5, 1.4, 0.7, z, z + 2.4);
    box(neck, x + 31, y + 1, x + 39, y + 3.5, 1, 0.5, z + 0.4, z + 2.2);
    box(handle, x + 39, y - 0.8, x + 72, y + 5.3, 2.8, 1, z - 0.6, z + 4.6);
  }
  const B = register(stage, (dt) => { const a = stepS(ox, dt), b = stepS(oy, dt), c = stepS(oz, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function aim(p) {
    let on = false;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], TOP), dx = wx - CX, dy = wy - CY, r = Math.hypot(dx, dy);
      if (r < REACH + 50) {
        on = true;
        const k = Math.min(1, REACH / (r || 1)), dist = Math.min(r, REACH);
        ox.t = RX + dx * k; oy.t = RY + dy * k; oz.t = TOP + 6 + dist * 0.8;
        read.textContent = Math.round(clamp(215 - dist * 6, 110, 215)) + "°C";
      }
    }
    if (!on) { ox.t = RX; oy.t = RY; oz.t = TOP + 0.4; read.textContent = "rest"; }
    plate.sil.classList.toggle("hi", !on);
    spine.sil.classList.toggle("hi", on);
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const s of [ox, oy, oz]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "pressingcomb",
  means: "A pressing comb on a heater stove: it lifts off the hot plate and glides toward the pointer, cooling as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[215, 175], [142, 118], [152, 228], null],
  mount,
});
