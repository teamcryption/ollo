/**
 * Colour scroller: a stage-light gel scroller, a square housing with a round
 * beam aperture on its face and the roller ends on its side, a strip of gel
 * frames passing behind the aperture. The pointer picks a frame by where it
 * is across the housing: the strip scrolls to it, and the two seams that
 * bound it in the aperture go bright. At rest the strip sits between frames
 * and the aperture's rim is the bright mark. The slider is how many frames
 * are on the roll.
 *
 * The pattern: one of many in a single row (riffle), shown through one window.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, D = 16, H = 60, R = 20, FG = 13, ZC = H / 2, XC = W / 2, REST = 2.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let n = Math.round(value);
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, H], [W, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const body = solid(g);
  put(body, prism(P, front, ...rings(0, 0, W, D, 6, 1.6), 0, H));
  const circle = (r, x0, f) => { const pts = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(f(r * Math.cos(a), r * Math.sin(a))); } return pts; };
  // the roller ends on the side face, top and bottom
  mk("path", {
    class: "nf lo",
    d: [H - 9, 9].map((z) => poly(circle(4.2, 0, (u, v) => P(W, D / 2 + u, z + v)))).join(""),
  }, body.g);
  const seams = mk("path", { class: "nf lo" }, body.g);
  const bright = mk("path", { class: "nf sil hi" }, body.g);
  const rim = mk("path", { class: "nf sil hi", d: poly(circle(R, 0, (u, v) => P(XC + u, D, ZC + v))) }, body.g);
  mk("path", { class: "nf lo", d: poly(circle(R - 2.6, 0, (u, v) => P(XC + u, D, ZC + v))) }, body.g);

  const off = tween(REST * FG);
  let last = NaN, act = -2;
  function draw(o) {
    if (o === last) return;
    last = o;
    const f = ((o % FG) + FG) % FG, lo = [], hi = [];
    for (let j = -3; j <= 3; j++) {
      const dz = (j + 0.5) * FG - f;
      if (Math.abs(dz) > R - 3.4) continue;
      const hw = Math.sqrt((R - 2.6) ** 2 - dz * dz) - 0.6;
      const s = seg(P(XC - hw, D, ZC + dz), P(XC + hw, D, ZC + dz));
      (act >= 0 && (j === 0 || j === -1) ? hi : lo).push(s);
    }
    seams.setAttribute("d", lo.join(""));
    bright.setAttribute("d", hi.join(""));
  }

  const B = register(stage, (_dt, now) => { draw(tval(off, now)); return !tdone(off, now); });
  bag.add(B.unregister);

  // the hit: across the housing's face at rest, nearest frame by screen x
  const xl = P(0, D, ZC)[0], xr = P(W, D, ZC)[0];
  const yt = P(W, D, H)[1] - 8, yb = P(0, D, 0)[1] + 8;
  function hit([sx, sy]) {
    if (sx < xl - 6 || sx > xr + 6 || sy < yt || sy > yb) return -1;
    return clamp(Math.round(((sx - xl) / (xr - xl)) * (n - 1)), 0, n - 1);
  }

  function setActive(a) {
    if (a === act) return;
    act = a;
    tset(off, a < 0 ? REST * FG : a * FG, performance.now(), 0);
    rim.setAttribute("class", a < 0 ? "nf sil hi" : "nf lo");
    last = NaN;
    read.textContent = a < 0 ? "rest" : a + 1 + "/" + n;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { n = Math.round(v); act = -2; setActive(-1); }, destroy: bag.dispose };
}

hairline({
  name: "colourscroller",
  means: "A gel scroller on a stage light: the pointer's place across the housing scrolls the strip to that colour frame.",
  rules: [1, 4, 5, 8],
  range: [8, 12, 16],
  tour: [[150, 158], [188, 178], [228, 196], null],
  mount,
});
