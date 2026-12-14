/**
 * Flow table: a heavy pedestal with a cam column, a hand wheel on its side
 * and a hinge post at the back carrying a round brass top, with a cone of
 * mortar on it. The pointer's height sets how far the top is lifted on its
 * hinge: raised high the mortar stands as its moulded cone, let down it
 * slumps and spreads. At rest the top is just off its seat and the mortar is
 * bright. The slider is how far the cam may lift the top.
 *
 * The pattern: a continuous aim (terrain's spring) on one hinged part; the
 * target comes from the pointer's screen height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const R = 38, HX = -40, HZ = 33, TH = 3, WY = 42, WZ = 18, WR = 12, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = 15 * value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-48, -32, 0], [32, 32, 0], [32, -32, 0], [-48, 32, 0], [-40, -R, HZ + TH], [R, R, HZ + TH], [-20, 0, 62], [4, 0, 86], [0, WY + 7, WZ - WR], [0, WY + 7, WZ + WR]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-48, -32, 32, 32, 10, 2, 0, 10);
  box(-47, -7, -37, 7, 3, 1, 10, HZ);
  put(solid(g), prism(P, front, disc(0, 0, 11), disc(0, 0, 9.5), 10, 28));
  // the cam shaft, out to the wheel: a cylinder lying along y
  const yc = (y0, y1, r, x, z, n = 24) => {
    const ring = (y) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
    return [ring(y0), ring(y1)];
  };
  const [s0, s1] = yc(8, WY, 2.2, 0, WZ);
  mk("path", { d: poly(hull(s0.concat(s1))), class: "sil" }, g);
  const top = solid(g), mound = solid(g);
  const [w0, w1] = yc(WY, WY + 3, WR, 0, WZ, 48);
  mk("path", { d: poly(hull(w0.concat(w1))), class: "sil" }, g);
  mk("path", { d: poly(yc(WY + 3, WY + 3, WR - 2.5, 0, WZ, 40)[0]), class: "nf lo" }, g);
  const [h0, h1] = yc(WY + 3, WY + 7, 2, 7, WZ + 7);
  mk("path", { d: poly(hull(h0.concat(h1))), class: "sil" }, g);

  const lift = spring(REST);
  let last = NaN, over = null;
  function draw() {
    const q = Math.round(lift.x * 1000) / 1000;
    if (q === last) return;
    last = q;
    const a = rad(maxA * q), ca = Math.cos(a), sa = Math.sin(a);
    const at = (ring, h) => ring.map(({ u, v }) => { const dx = u - HX; return P(HX + dx * ca - h * sa, v, HZ + dx * sa + h * ca); });
    const plate = disc(0, 0, R, 56);
    put(top, { sil: poly(hull(at(plate, 0).concat(at(plate, TH)))), crease: open(at(run(disc(0, 0, R - 1.6, 56), front), TH)) });
    const rb = lerp(26, 13, q), rt = lerp(19, 9, q), hm = lerp(4, 13, q);
    put(mound, { sil: poly(hull(at(disc(0, 0, rb), TH).concat(at(disc(0, 0, rt), TH + hm)))), crease: open(at(run(disc(0, 0, rt - 1.5), front), TH + hm)) });
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const ref = P(R, 0, HZ)[1], cx = P(0, 0, 0)[0];
  function retarget() {
    lift.t = over === null ? REST : clamp((ref - over) / 90, 0, 1);
    const on = over !== null;
    mound.sil.classList.toggle("hi", !on);
    top.sil.classList.toggle("hi", on);
    read.textContent = on ? `${Math.round(lerp(200, 100, lift.t) / 5) * 5} mm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = Math.abs(sx - cx) < 150 ? sy : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxA = 15 * v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "flowtable",
  means: "A flow table: the hinged top lifts as the pointer rises and drops as it falls, and the mortar on it slumps and spreads.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[205, 100], [205, 215], [205, 150], null],
  mount,
});
