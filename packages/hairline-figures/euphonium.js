/**
 * Euphonium: an upright tenor tuba, a wide bell opening upward on a long
 * conical body, the U-bow at its foot, four piston valves in a row (casing,
 * stem, finger button) and the leadpipe rising to the mouthpiece. The pointer
 * is the player's hand: the valves within its reach press down, spreading out
 * from the nearest, and the nearest is bright. At rest two valves sit part
 * way down and the bell rim is bright. The slider is the hand's reach.
 *
 * The pattern: one tween per valve, staggered by distance; the hit is the
 * buttons' rest points, which never move.
 */
const {
  Cam, circ, facing, fillet, fit, poly, prism, proj, ringAt, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R2 = Math.SQRT1_2, VU = [36, 45, 54, 63], VR = 4, VZ0 = 36, VZ1 = 64, REST = [0, 0.3, 0, 0];
const W = (u, w, z) => [(u + w) * R2, (w - u) * R2, z];
const MAIN = [[0, 100, 21], [0, 97, 15], [0, 93, 10.5], [0, 88, 7.6], [0, 81, 6.3], [0, 70, 5.6], [0, 55, 5.2], [0, 42, 5], [0, 31, 4.8]];
for (let i = 1; i <= 10; i++) { const t = (i / 10) * Math.PI; MAIN.push([13 - 13 * Math.cos(t), 31 - 14 * Math.sin(t), 4.8 - 0.06 * i]); }
MAIN.push([26, 38, 4.2], [26, 46, 4], [27.5, 52, 4], [31, 55.5, 4], [36, 57, 4]);
const UPPER = [[36, 62, 3.2], [24, 64.5, 3.2], [12, 68, 3.2], [3, 70, 3.2]];
const LEAD = [[63, 58, 2.6], [69, 60, 2.5], [74, 67, 2.4], [76, 78, 2.3], [76, 89, 2.2]];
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
  fit(C, [W(-21, 0, 104), W(80, 0, 95), W(0, 0, 13), W(66, 4, VZ0 - 4), W(-21, 0, 96)], 200, 166);
  const P = proj(C), front = facing(C), Q = (u, z) => P(...W(u, 0, z));
  const o = Q(0, 0), x1 = Q(1, 0), sh = Math.hypot(x1[0] - o[0], x1[1] - o[1]);
  const g = mk("g", {}, svg);
  const tube = (list) => {
    const pg = ribbon(list.map((q) => Q(q[0], q[1])), list.map((q) => q[2] * sh));
    mk("path", { class: "sil", d: poly(fillet(pg, pg.map(() => 1.5), 2)) }, g);
  };
  const disc = (u, w, r) => { const c = W(u, w, 0); return circ(r, 32).map((q) => ({ ...q, u: q.u + c[0], v: q.v + c[1] })); };
  tube(UPPER);
  tube(MAIN);
  const rim = mk("path", { class: "sil", d: poly(ringAt(P, disc(0, 0, 21), 100)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, 17.5), 100)) }, g);
  tube(LEAD);
  put(solid(g), prism(P, front, disc(76, 0, 3), disc(76, 0, 2.2), 88, 93));
  const vs = VU.map((u, i) => {
    put(solid(g), prism(P, front, disc(u, 2, 2.6), null, VZ0 - 3, VZ0));
    const cas = solid(g);
    put(cas, prism(P, front, disc(u, 2, VR), disc(u, 2, VR - 0.8), VZ0, VZ1));
    const c = W(u, 2, VZ1 + 13);
    return { i, u, cas, stem: solid(g), btn: solid(g), tw: tween(REST[i]), drawn: NaN, pt: P(...c) };
  });
  function drawV(v, p) {
    if (Math.abs(p - v.drawn) < 1e-3) return;
    v.drawn = p;
    const zb = VZ1 + 12 - 11 * p;
    put(v.stem, prism(P, front, disc(v.u, 2, 1.5), null, VZ1, zb));
    put(v.btn, prism(P, front, disc(v.u, 2, 3.8), disc(v.u, 2, 3), zb, zb + 1.8));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const v of vs) { drawV(v, tval(v.tw, now)); if (!tdone(v.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let over = null, reach = 16 + 18 * value;
  function retarget() {
    const now = performance.now();
    const ds = vs.map((v) => (over ? Math.hypot(over[0] - v.pt[0], over[1] - v.pt[1]) : Infinity));
    let a = -1, bd = 70, n = 0;
    ds.forEach((d, i) => { if (d < bd) { bd = d; a = i; } });
    for (const v of vs) {
      const on = a >= 0 && ds[v.i] < reach;
      if (on) n++;
      tset(v.tw, a < 0 ? REST[v.i] : on ? 1 : 0, now, a < 0 ? 0 : Math.abs(v.i - a) * 45);
      v.btn.sil.classList.toggle("hi", v.i === a);
      v.cas.sil.classList.toggle("hi", v.i === a);
    }
    rim.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : `${n} down`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = p; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (x) => { reach = 16 + 18 * x; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "euphonium",
  means: "An upright euphonium: the piston valves within the pointer's reach press down, spreading from the nearest one.",
  rules: [1, 2, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[219, 127], [252, 127], [278, 127], null],
  mount,
});
