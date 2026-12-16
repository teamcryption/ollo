/**
 * Extraction forceps: a dentist's forceps seen side on, two steel arms
 * crossing at a round box joint, long ridged handles behind it and short
 * curved beaks in front. The pointer is the tooth: the nearer it comes to the
 * beaks, the wider the jaws open, and the handles spread with them because
 * each arm is one rigid piece. At rest the jaws stand slightly open and the
 * joint is bright. The slider is how wide the jaws can open.
 *
 * The pattern: one spring on the opening angle; the hit is the beaks' rest
 * point, which never moves.
 */
const {
  Cam, clamp, fillet, fit, poly, proj, rad, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, register,
} = HL;

const R2 = Math.SQRT1_2, TILT = rad(26), HZ = 40, REST = 7, GAIN = 26;
const HANDLE = [[-84, -4.2, 3.2], [-64, -4.6, 3.4], [-40, -3.8, 3.1], [-20, -2.2, 2.7], [-7, -0.7, 2.5], [3, 0.4, 2.5]];
const BEAK = [[-3, -0.4, 2.7], [6, 1.5, 2.7], [15, 3.6, 2.6], [24, 3.6, 2.3], [31, 1.9, 1.7], [34, 0.9, 1.3]];
const W = (u, w, z) => [(u + w) * R2, (w - u) * R2, z];
const smooth = (t) => t * t * (3 - 2 * t);
function ribbon(pts, w) {
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    L.push([pts[i][0] + nx * w[i], pts[i][1] + ny * w[i]]); R.push([pts[i][0] - nx * w[i], pts[i][1] - ny * w[i]]);
  }
  return L.concat(R.reverse());
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  // local (a along the forceps, b across it), arm turned by h, mirrored by m, at depth w
  const loc = (a, b, h, w) => {
    const c = Math.cos(h), s = Math.sin(h), A = a * c - b * s, Bb = a * s + b * c;
    return W(A * Math.cos(TILT) - Bb * Math.sin(TILT), w, HZ + A * Math.sin(TILT) + Bb * Math.cos(TILT));
  };
  const ext = [];
  for (const th of [REST, REST + GAIN * 1.6]) for (const m of [1, -1]) for (const q of [HANDLE[0], HANDLE[1], BEAK[3], BEAK[5]]) for (const o of [-4, 4]) ext.push(loc(q[0], m * (q[1] + o), (m * rad(th)) / 2, 0));
  fit(C, ext, 200, 166);
  const P = proj(C);
  const o0 = P(...W(0, 0, 0)), o1 = P(...W(1, 0, 0)), sh = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]);
  const g = mk("g", {}, svg);
  const arms = [-1, 1].map((m) => {
    const grp = mk("g", {}, g);
    return {
      m, hb: mk("path", { class: "sil" }, grp), bb: mk("path", { class: "sil" }, grp),
      hf: mk("path", { class: "sil" }, grp), bf: mk("path", { class: "sil" }, grp), ridge: mk("path", { class: "nf lo" }, grp),
    };
  });
  const jc = W(0, 2.2, HZ), up = [0, 0, 1], side = [R2, -R2, 0];
  const joint = Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2, r = 6.2; return P(...jc.map((v, j) => v + r * (Math.cos(t) * side[j] + Math.sin(t) * up[j]))); });
  const jointEl = mk("path", { class: "sil hi", d: poly(joint) }, g);
  mk("path", { class: "nf lo", d: poly(joint.map((p) => lerpP(p, P(...jc), 0.45))) }, g);
  place(flatDot(g, C, 1.4, "dot m"), P(...jc));
  function lerpP(p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }

  const shape = (list, m, h, w) => {
    const pg = ribbon(list.map((q) => P(...loc(q[0], m * q[1], h, w))), list.map((q) => q[2] * sh));
    return poly(fillet(pg, pg.map(() => 2), 2));
  };
  const sp = spring(REST);
  let v = value, drawn = NaN, over = null;
  function draw() {
    const th = sp.x;
    if (Math.abs(th - drawn) < 1e-3) return;
    drawn = th;
    for (const A of arms) {
      const h = (A.m * rad(th)) / 2;
      A.hb.setAttribute("d", shape(HANDLE, A.m, h, -1.6));
      A.bb.setAttribute("d", shape(BEAK, A.m, h, -1.6));
      A.hf.setAttribute("d", shape(HANDLE, A.m, h, 1.6));
      A.bf.setAttribute("d", shape(BEAK, A.m, h, 1.6));
      let rd = "";
      for (let a = -78; a <= -48; a += 6) { const b = A.m * (-4.4 + (a + 78) * 0.008); rd += seg(P(...loc(a, b - A.m * 2.2, h, 1.6)), P(...loc(a, b + A.m * 2.2, h, 1.6))); }
      A.ridge.setAttribute("d", rd);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const tip = P(...loc(30, 0, 0, 0));
  function retarget() {
    let near = false;
    if (over) {
      const d = Math.hypot(over[0] - tip[0], over[1] - tip[1]);
      sp.t = REST + GAIN * v * smooth(clamp(1 - (d - 15) / 170, 0, 1));
      near = true;
    } else sp.t = REST;
    for (const A of arms) A.bf.classList.toggle("hi", near);
    jointEl.classList.toggle("hi", !near);
    read.textContent = near ? `${Math.round(sp.t)}°` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (pt) => { over = Math.hypot(pt[0] - tip[0], pt[1] - tip[1]) > 230 ? null : pt; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (x) => { v = x; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "extractionforceps",
  means: "A dentist's extraction forceps: the jaws open wider as the pointer nears the beaks, the handles spreading with them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 95], [250, 130], [200, 190], null],
  mount,
});
