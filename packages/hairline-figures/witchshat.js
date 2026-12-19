/**
 * Witch's hat: the old playground roundabout, a cone of bars hung by its
 * apex from a tall pole, with a seat ring round its foot. The pointer is
 * where the riders lean: the cone tilts round the apex on a spring, so the
 * seat ring swings out toward it, further the farther it is. At rest the hat
 * leans a little and the apex cap is bright. The slider is the reach.
 *
 * The pattern: a continuous lean (two springs on a tilt vector); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PH = 92, AZ = 94, CH = 50, R = 42, NS = 12, MAX = 0.4, REST = [-0.05, 0.12];
const rot = (v, t) => {
  const n = Math.hypot(t[0], t[1]);
  if (n < 1e-6) return v;
  const k = [t[1] / n, -t[0] / n, 0], c = Math.cos(n), s = Math.sin(n), d = k[0] * v[0] + k[1] * v[1];
  const x = [k[1] * v[2], -k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map((j) => v[j] * c + x[j] * s + k[j] * d * (1 - c));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 70 * value;
  const C = Cam(45, 0.5, 2.1);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ext.push([62 * Math.cos(a), 62 * Math.sin(a), AZ - 40], [30 * Math.cos(a), 30 * Math.sin(a), 0]); }
  ext.push([0, 0, AZ + 4]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(14, 40), circ(12.4, 40), 0, 2));
  const back = mk("path", { class: "nf sil" }, g);
  put(solid(g), prism(P, front, circ(2.4, 20), null, 2, PH));
  put(solid(g), prism(P, front, circ(4, 24), circ(3, 24), PH, AZ + 2));
  const cap = flatDot(g, C, 1.6, "dot");
  place(cap, P(0, 0, AZ + 2));
  const fore = mk("path", { class: "nf sil" }, g);

  const tx = spring(REST[0], { k: 100, c: 18 }), ty = spring(REST[1], { k: 100, c: 18 });
  let key = "";
  function draw() {
    const k2 = tx.x.toFixed(4) + "," + ty.x.toFixed(4);
    if (k2 === key) return;
    key = k2;
    const t = [tx.x, ty.x], A = [0, 0, AZ], pt = (v) => { const w = rot(v, t); return [w[0], w[1], AZ + w[2]]; };
    let b = "", f = "";
    const add = (p, q) => { const m = (p[0] + q[0]) / 2 + (p[1] + q[1]) / 2, s = seg(P(...p), P(...q)); if (m > 0) f += s; else b += s; };
    const ringPts = (r, z) => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return pt([r * Math.cos(a), r * Math.sin(a), z]); });
    for (let i = 0; i < NS; i++) { const a = (i / NS) * Math.PI * 2; add(A, pt([R * Math.cos(a), R * Math.sin(a), -CH])); }
    for (const [r, z] of [[R, -CH], [R - 5, -CH], [R * 0.55, -CH * 0.55]]) {
      const pts = ringPts(r, z);
      pts.forEach((p, i) => add(p, pts[(i + 1) % pts.length]));
    }
    for (let i = 0; i < NS; i++) { const a = (i / NS) * Math.PI * 2; add(pt([R * Math.cos(a), R * Math.sin(a), -CH]), pt([(R - 5) * Math.cos(a), (R - 5) * Math.sin(a), -CH])); }
    back.setAttribute("d", b);
    fore.setAttribute("d", f);
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let deg = 0;
    if (over) {
      const r = Math.hypot(over[0], over[1]), m = clamp(r / reach, 0, 1) * MAX;
      tx.t = (over[0] / (r || 1)) * m; ty.t = (over[1] / (r || 1)) * m;
      deg = Math.round(m * 180 / Math.PI);
    } else { tx.t = REST[0]; ty.t = REST[1]; }
    back.classList.toggle("hi", !!over);
    fore.classList.toggle("hi", !!over);
    cap.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y);
      over = r > 110 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { reach = 70 * v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "witchshat",
  means: "A witch's hat roundabout: the cone tilts round its pole so the seat ring swings out toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[111, 239], [200, 284], [289, 239], null],
  mount,
});
