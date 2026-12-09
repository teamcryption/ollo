/**
 * Climbing dome: a geodesic frame of bars on a round rubber pad, a ring of
 * ten feet, a ring of ten joints, a ring of five and the crown, every bar a
 * line, the far ones dim. One triangle of bars is the way in, bright. The
 * pointer is where you stand: the dome turns on its pad until that triangle
 * faces it. At rest the way in looks a little to the right. The slider is how
 * quickly the dome turns (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs, on one angle); the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, fit, prism, proj, rad, seg, unproj, spring, stepS,
  disposer, facing, mk, pointer, put, register, solid,
} = HL;

const R = 40, REST = rad(22), V = [0.612, 0.612, 0.5];
const LV = [[0, 10, 0], [32, 10, 18], [64, 5, 0]];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const id = (l, k) => [l, ((k % LV[l][1]) + LV[l][1]) % LV[l][1]];
const EDGES = [];
for (let l = 0; l < 3; l++) for (let k = 0; k < LV[l][1]; k++) EDGES.push([id(l, k), id(l, k + 1)]);
for (let k = 0; k < 10; k++) {
  EDGES.push([id(1, k), id(0, k)], [id(1, k), id(0, k + 1)]);
  const az = 18 + 36 * k;
  EDGES.push([id(1, k), id(2, Math.floor(az / 72))], [id(1, k), id(2, Math.ceil(az / 72))]);
}
for (let k = 0; k < 5; k++) EDGES.push([id(2, k), [3, 0]]);
const MARK = (e) => { const s = e.map(([l, k]) => l + ":" + k).sort().join(); return ["0:0,1:0", "0:1,1:0", "0:0,0:1"].includes(s); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([(R + 7) * Math.cos(a), (R + 7) * Math.sin(a), -3]); }
  ext.push([0, 0, R]);
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R + 7, 72), circ(R + 5.4, 72), -3, 0));
  const back = mk("path", { class: "nf lo" }, g), markB = mk("path", { class: "nf hi" }, g);
  const fr = mk("path", { class: "nf sil" }, g), markF = mk("path", { class: "nf hi" }, g);

  const sp = spring(REST);
  const set = (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); };
  set(value);
  let drawn = NaN;
  function vert([l, k], a) {
    if (l === 3) return [0, 0, R];
    const el = rad(LV[l][0]), az = rad(LV[l][2] + (k * 360) / LV[l][1]) + a;
    return [R * Math.cos(el) * Math.cos(az), R * Math.cos(el) * Math.sin(az), R * Math.sin(el)];
  }
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    let db = "", df = "", dm = "", mFront = true;
    for (const e of EDGES) {
      const p = vert(e[0], a), q = vert(e[1], a);
      const dot = (p[0] + q[0]) * V[0] + (p[1] + q[1]) * V[1] + (p[2] + q[2]) * V[2];
      const s = seg(P(...p), P(...q));
      if (MARK(e)) { dm += s; mFront = dot > 0; } else if (dot > 0) df += s; else db += s;
    }
    back.setAttribute("d", db); fr.setAttribute("d", df);
    markB.setAttribute("d", mFront ? "" : dm); markF.setAttribute("d", mFront ? dm : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the way in is centred at azimuth 18° + the dome's turn
  function aim(p) {
    const t = p ? Math.atan2(p[1], p[0]) - rad(18) : REST;
    sp.t += wrap(t - sp.t);
    read.textContent = p ? Math.round((((t * 180) / Math.PI) % 360 + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y); aim(r > R + 40 || r < 4 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "climbingdome",
  means: "A geodesic climbing dome: the frame turns on its pad until its bright way in faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[92, 182], [209, 215], [285, 224], null],
  mount,
});
