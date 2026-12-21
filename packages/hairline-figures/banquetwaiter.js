/**
 * Waiter tray service: a waiter in a short jacket, bow tie and long apron,
 * one hand up under a round tray of wine glasses. The pointer picks the
 * glass nearest it on the tray: that glass is lifted and filled to the brim, the others
 * fill a little less the farther they stand, staggered from it. At rest the
 * glasses stand at uneven levels and one is bright. The slider is the stagger.
 *
 * The pattern: one of many on a plate; the hit is on the tray's fixed top
 * plane, nearest glass by world distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 20, TY = 2, TZ = 63, TR = 14.5, ZB = TZ + 1.6;
const GL = [[-6.5, -5], [5.5, -6.5], [7.5, 5], [-5, 6.5]].map(([u, v]) => [TX + u, TY + v]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
const REST = [0.3, 0.08, 0.18, 0.4], FAV = 3, LIFT = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-14, -12, -2], [34, -12, -2], [-14, 16, -2], [34, 16, -2], [0, 0, 75], [TX, TY - 15, ZB + 22], [TX + 15, TY, ZB + 22]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls) => mk("path", { d, class: "nf " + cls }, g);
  const box = (x0, y0, z0, x1, y1, z1, r = 1.4, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, o, i, z0, z1)); };
  const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cap = (a, b, r) => { const pa = P(...a), pb = P(...b), pts = []; for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, o = [Math.cos(t) * r * C.S, Math.sin(t) * r * C.S]; pts.push([pa[0] + o[0], pa[1] + o[1]], [pb[0] + o[0], pb[1] + o[1]]); } return poly(hull(pts)); };

  // the floor tile and the legs, the apron hung in front of them
  box(-14, -12, -2, 34, 16, 0, 4, 1.6);
  box(-5.5, -3, 0, -1, 3, 34, 2, 0.8);
  box(1, -3, 0, 5.5, 3, 34, 2, 0.8);
  mk("path", { d: poly(fillet([[-7, 34], [7, 34], [8.5, 11], [-8.5, 11]].map(([x, z]) => P(x, 4.6, z)), [1, 1, 1.5, 1.5], 4)) }, g);
  line(seg(P(-7, 4.6, 32), P(7, 4.6, 32)), "lo");
  // the far arm hanging, then the jacket: a torso wider at the shoulders
  mk("path", { d: cap([-10, 0, 56], [-11, 1, 36], 2.3), class: "sil" }, g);
  const foot = rrect(-7, -4, 7, 4, 3.5, 6), top = rrect(-9.5, -4.6, 9.5, 4.6, 4.4, 6), inner = rrect(-8.5, -3.6, 8.5, 3.6, 3.4, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 32).concat(ringAt(P, top, 59)))), crease: open(ringAt(P, run(inner, front), 59)) });
  line(open([P(-3, 4.5, 58), P(0, 4.6, 46), P(3, 4.5, 58)]) + seg(P(0, 4.6, 46), P(0, 4.4, 33)), "lo");
  mk("path", { d: poly([[-3, 57.5], [0, 56], [3, 57.5], [3, 53.5], [0, 55], [-3, 53.5]].map(([x, z]) => P(x, 4.8, z))) }, g);
  // neck and head
  box(-2, -2, 58, 2, 2, 63, 1.8, 0.6);
  const hc = P(0, 0, 68), head = circ(1, 24).map((q) => [hc[0] + q.u * 6.2 * C.S, hc[1] + q.v * 6.2 * C.S]);
  put(solid(g), { sil: poly(head), crease: open(circ(1, 24).slice(13, 22).map((q) => [hc[0] + q.u * 5.2 * C.S, hc[1] + q.v * 5.2 * C.S - 2])) });
  // the near arm, bent up under the tray
  mk("path", { d: cap([9.5, 0, 56], [13, 1, 43], 2.4), class: "sil" }, g);
  mk("path", { d: cap([13, 1, 43], [TX - 2, TY, TZ - 1], 2.2), class: "sil" }, g);
  // the tray: a thin round plate with a rim
  put(solid(g), prism(P, front, disc(TX, TY, TR, 32), disc(TX, TY, TR - 1.2, 32), TZ, ZB));

  // a glass: foot, stem, a bowl widening upwards, and the wine inside it
  const glasses = GL.map(([x, y], k) => {
    const gg = mk("g", {}, g);
    mk("path", { class: "nf", d: poly(disc(x, y, 2.6, 16).map((q) => P(q.u, q.v, ZB + 0.2))) + seg(P(x, y, ZB + 0.2), P(x, y, ZB + 5)) }, gg);
    const bowl = mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(x, y, 1.3, 12), ZB + 5).concat(ringAt(P, disc(x, y, 4.6, 24), ZB + 15)))) }, gg);
    mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, y, 4, 24), ZB + 15)) }, gg);
    return { x, y, gg, bowl, wine: mk("path", {}, gg), f: tween(REST[k]), l: tween(0), last: NaN, lastL: NaN };
  });
  function draw(gl, f) {
    if (Math.abs(f - gl.last) < 0.002) return;
    gl.last = f;
    const h = ZB + 5.6 + 8.8 * f, r = 1 + 3.2 * f;
    gl.wine.setAttribute("d", poly(hull(ringAt(P, disc(gl.x, gl.y, 0.8, 12), ZB + 5.6).concat(ringAt(P, disc(gl.x, gl.y, r, 20), h)))));
  }

  function lift(gl, l) {
    if (Math.abs(l - gl.lastL) < 0.01) return;
    gl.lastL = l;
    gl.gg.setAttribute("transform", "translate(0 " + (-l * C.S * 0.866).toFixed(2) + ")");
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    glasses.forEach((gl) => { draw(gl, tval(gl.f, now)); lift(gl, tval(gl.l, now)); if (!tdone(gl.f, now) || !tdone(gl.l, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZB);
    if (Math.hypot(x - TX, y - TY) > TR + 5) return -1;
    let best = 0, bd = 1e9;
    GL.forEach(([gx, gy], k) => { const d = Math.hypot(x - gx, y - gy); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let full = 0;
    glasses.forEach((gl, k) => {
      const d = a < 0 ? 0 : Math.hypot(gl.x - GL[a][0], gl.y - GL[a][1]);
      const f = a < 0 ? REST[k] : clamp(1.25 - d / 22, 0.08, 1);
      if (f >= 0.5) full++;
      const df = from < 0 ? 0 : Math.hypot(gl.x - GL[from][0], gl.y - GL[from][1]) / 6;
      tset(gl.f, f, now, df * stag);
      tset(gl.l, k === a ? LIFT : 0, now, 0);
      gl.bowl.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : full + " glasses";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "banquetwaiter",
  means: "A waiter holding up a tray of wine glasses: the glass under the pointer fills to the brim, the farther ones a little less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[230, 80], [260, 95], [210, 100], null],
  mount,
});
