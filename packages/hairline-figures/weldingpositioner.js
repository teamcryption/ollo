/**
 * Welding positioner: a squat base, a pedestal carrying the tilt axis, and a
 * round turntable on it with a workpiece clamped off-centre. The pointer is
 * how the welder wants the work presented: further along tilts the table
 * further over, across turns the workpiece on the table, both on
 * springs. At rest the table leans a little, the workpiece bright.
 * The slider is how quickly the table follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on two angles); the hit is
 * on a fixed plane through the tilt axis.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AXZ = 30, RT = 24, TH = 3, REST = [18, 30], TILT = [8, 55];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], [-14, 0, AXZ + 32], [14, 0, 8], [0, -24, AXZ], [0, 24, AXZ], [-24, 0, AXZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-24, -24, 24, 24, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  const [pr, pi] = rings(-9, -9, 9, 9, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 6, AXZ - 4));
  // the trunnion: a short bar along the tilt axis, on the pedestal
  const ax = [0, 1, 0];
  const trun = mk("path", { class: "sil" }, g);
  {
    const a = [], b = [];
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2, o = [Math.cos(t) * 3.5, 0, Math.sin(t) * 3.5];
      a.push(P(o[0] + ax[0] * 14, o[1] + ax[1] * 14, AXZ - 4 + o[2])); b.push(P(o[0] - ax[0] * 14, o[1] - ax[1] * 14, AXZ - 4 + o[2]));
    }
    trun.setAttribute("d", poly(hull(a.concat(b))));
  }
  const table = mk("g", {}, g);
  const tSil = mk("path", { class: "sil" }, table), tCr = mk("path", { class: "nf lo" }, table), slots = mk("path", { class: "nf lo" }, table);
  const work = mk("g", {}, g);
  const wSil = mk("path", { class: "sil" }, work), wCr = mk("path", { class: "nf lo" }, work);
  const WR = rings(-7, -4.5, 7, 4.5, 2, 1);

  const sk = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const tilt = spring(REST[0], sk), turn = spring(REST[1], sk);
  let last = "";
  function draw() {
    const key = tilt.x.toFixed(2) + "," + turn.x.toFixed(2);
    if (key === last) return;
    last = key;
    const th = rad(tilt.x), s = Math.sin(th), c = Math.cos(th);
    const n = [s, 0, c], v = [c, 0, -s];
    const at = (p, q, h) => P(ax[0] * p + v[0] * q + n[0] * h, ax[1] * p + v[1] * q + n[1] * h, AXZ + ax[2] * p + v[2] * q + n[2] * h);
    const circle = (r, h, cx = 0, cy = 0) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return at(cx + r * Math.cos(t), cy + r * Math.sin(t), h); });
    tSil.setAttribute("d", poly(hull(circle(RT, 0).concat(circle(RT, -TH)))));
    tCr.setAttribute("d", poly(circle(RT - 1.4, 0)));
    let sl = "";
    for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI * 2 + 0.4; sl += open([at(10 * Math.cos(t), 10 * Math.sin(t), 0), at(20 * Math.cos(t), 20 * Math.sin(t), 0)]); }
    slots.setAttribute("d", sl);
    // the workpiece, turned on the table about its centre, standing off it by 12
    const f = rad(turn.x), cf = Math.cos(f), sf = Math.sin(f);
    const ring = (rg, h) => rg.map((q) => at(2 + q.u * cf - q.v * sf, 5 + q.u * sf + q.v * cf, h));
    wSil.setAttribute("d", poly(hull(ring(WR[0], 0).concat(ring(WR[0], 12)))));
    wCr.setAttribute("d", poly(ring(WR[1], 12)));
  }

  const B = register(stage, (dt) => { const a = stepS(tilt, dt), b = stepS(turn, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over) {
      const toward = over[0], across = over[1];
      tilt.t = clamp(lerp(TILT[0], TILT[1], (toward + 30) / 60), TILT[0], TILT[1]);
      turn.t = clamp(across * 4, -150, 150);
    } else { tilt.t = REST[0]; turn.t = REST[1]; }
    tSil.classList.toggle("hi", !!over);
    wSil.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(tilt.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], AXZ);
      over = Math.abs(x) > 46 || Math.abs(y) > 46 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { for (const sp of [tilt, turn]) { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "weldingpositioner",
  means: "A welding positioner: the pointer tilts the turntable over and turns the workpiece clamped on it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 120], [211, 177], [232, 200], null],
  mount,
});
