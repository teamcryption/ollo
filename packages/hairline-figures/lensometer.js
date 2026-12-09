/**
 * Lensmeter: an optician's bench instrument, a body standing on its base with
 * an eyepiece reaching toward the reader, a lens table with its lens stop and
 * a spectacle lens on it, a lens holder above and the power wheel on the
 * body's side. The pointer turns the power wheel by where it is across the
 * instrument, and the lens holder clamps down on the lens. At rest the
 * holder is lifted and the lens is bright. The slider is the wheel's reach.
 *
 * The pattern: a continuous dial (spring on the power); the hit is the
 * instrument's fixed screen box, and the clamp is a tween.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LZ = 28.5, CLAMP = LZ + 3, UP = 40, WX = 45, WY = 7, WZ = 40, WR = 9, REST_D = -1.25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  const box = [[0, -2, 0], [50, 40, 0], [50, -2, 0], [0, 40, 0], [8, 0, 66], [42, 0, 66], [25, 36, 64], [WX, -3, WZ + WR + 1]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };

  // a cylinder lying along x or y: the hull of its two end circles, the near end's inset ring for a crease
  function cyl(axis, c0, c1, a0, a1, r) {
    const ring = (a, rr) => { const o = []; for (let k = 0; k < 28; k++) { const t = (k / 28) * Math.PI * 2, u = c0 + rr * Math.cos(t), w = c1 + rr * Math.sin(t); o.push(axis === "x" ? P(a, u, w) : P(u, a, w)); } return o; };
    return { sil: poly(hull(ring(a0, r).concat(ring(a1, r)))), crease: poly(ring(a1, r - 1)) };
  }

  put(solid(g), block(0, -2, 50, 40, 6, 1.6, 0, 5));                       // the base
  put(solid(g), block(8, 0, 42, 14, 5, 1.6, 5, 66));                       // the body
  const wheel = solid(g), ticks = mk("path", { class: "nf lo" }, wheel.g);
  put(wheel, cyl("x", WY, WZ, 42, WX, WR));
  put(solid(g), block(13, 14, 37, 39, 4, 1.2, 20, 22.5));                  // the lens table
  put(solid(g), block(22, 24, 28, 30, 3, 0.8, 22.5, LZ - 1.5));            // the lens stop
  const lens = solid(g);
  put(lens, block(15, 20, 35, 35, 7, 1, LZ - 1.5, LZ));                    // the spectacle lens
  const holder = solid(g), foot = solid(g);
  const cup = solid(g), eye = solid(g);
  put(eye, cyl("y", 25, 58, 14, 30, 4.5));                                 // the eyepiece
  put(cup, cyl("y", 25, 58, 30, 35, 6));                                   // its eyecup
  g.appendChild(cup.g);

  const pw = spring(REST_D), hz = tween(UP);
  let lastW = NaN, lastH = NaN;
  function drawWheel(d) {
    if (d === lastW) return;
    lastW = d;
    const a0 = (d * 36 * Math.PI) / 180;
    let s = "";
    for (let k = 0; k < 10; k++) {
      const a = a0 + (k / 10) * Math.PI * 2, r0 = k === 0 ? 2.5 : 6, r1 = WR - 1.6;
      s += seg(P(WX, WY + r0 * Math.cos(a), WZ + r0 * Math.sin(a)), P(WX, WY + r1 * Math.cos(a), WZ + r1 * Math.sin(a)));
    }
    ticks.setAttribute("d", s);
  }
  function drawHolder(z) {
    if (z === lastH) return;
    lastH = z;
    put(holder, block(22.5, 14, 27.5, 34.5, 2, 0.7, z + 3, z + 6));
    put(foot, block(23, 29.5, 27, 33.5, 2, 0.6, z, z + 3));
  }

  const B = register(stage, (dt, now) => {
    const m = stepS(pw, dt);
    drawWheel(pw.x);
    drawHolder(tval(hz, now));
    return m || !tdone(hz, now);
  });
  bag.add(B.unregister);

  // the hit: the instrument's resting box on screen, which never moves; across it, the power
  const sx = box.map((p) => P(...p)[0]), sy = box.map((p) => P(...p)[1]);
  const L = Math.min(...sx), R = Math.max(...sx), T = Math.min(...sy), Bm = Math.max(...sy);
  function hit([x, y]) {
    if (x < L || x > R || y < T || y > Bm) return null;
    return Math.round(clamp(((x - L) / (R - L)) * 2 - 1, -1, 1) * reach * 4) / 4;
  }

  let act = undefined;
  function setActive(d) {
    if (d === act) return;
    const now = performance.now();
    act = d;
    pw.t = d === null ? REST_D : d;
    tset(hz, d === null ? UP : CLAMP, now, 0);
    lens.sil.classList.toggle("hi", d === null);
    wheel.sil.classList.toggle("hi", d !== null);
    read.textContent = d === null ? "rest" : (d > 0 ? "+" : d < 0 ? "-" : "") + Math.abs(d).toFixed(2);
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "lensometer",
  means: "A lensmeter: the pointer turns the power wheel across the instrument and the lens holder clamps down on the lens.",
  rules: [1, 3, 4, 8],
  range: [2, 5, 10],
  tour: [[150, 200], [185, 178], [250, 200], null],
  mount,
});
