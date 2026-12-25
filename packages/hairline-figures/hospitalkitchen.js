/**
 * Hospital meal trolley: an enclosed cabinet on castors with a push handle and
 * a rack of trays behind its front face. The pointer picks a tray: it slides
 * out far enough to show the covered meal on it, and its neighbours slide a
 * little after it, less the further they are. At rest the trays stand unevenly
 * out of their runners, one half out and bright. The slider is how far a tray
 * slides.
 *
 * The pattern: a stagger by distance on discrete tweens; the hit is the trays'
 * rest front edges, which never move.
 */
const { Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid } = HL;

const VW = [0.612, 0.612, 0.5];
function tube(P, a, b, r0, r1, n = 22) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const f = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  const dot = e[0] * VW[0] + e[1] * VW[1] + e[2] * VW[2];
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: Math.abs(dot) < 0.1 ? "" : poly(dot > 0 ? ring(b, r1 * 0.8) : ring(a, r0 * 0.8)) };
}
const N = 7, ZT = (i) => 18 + i * 10.5, W0 = 4, W1 = 42, REST = [4, 7, 3, 23, 5, 3, 8], FAV = 3, FALL = [1, 0.45, 0.18, 0.06];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-2, -28, 0], [56, -28, 0], [-2, 2, 0], [56, 2, 0], [-2, -28, 95], [48, 2, 95], [W0, 40, ZT(0)], [W1, 40, ZT(N - 1) + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const caster = (x, y) => { put(solid(g), tube(P, [x, y, 10], [x, y, 6], 1.6, 1.6, 10)); put(solid(g), tube(P, [x - 1.8, y, 3.6], [x + 1.8, y, 3.6], 3.6, 3.6, 18)); };
  caster(6, -21); caster(40, -21);
  let [o, i] = rings(0, -26, 46, 0, 5, 1.6); put(solid(g), prism(P, front, o, null, 10, 92));
  [o, i] = rings(-2, -28, 48, 2, 6, 1.6); put(solid(g), prism(P, front, o, i, 92, 95));
  let slots = "";
  for (let k = 0; k < N; k++) slots += seg(P(W0, 0, ZT(k) - 0.6), P(W1, 0, ZT(k) - 0.6));
  mk("path", { class: "nf lo", d: slots }, g);
  caster(6, -5); caster(40, -5);
  for (const y of [-22, -4]) put(solid(g), tube(P, [46, y, 84], [55, y, 84], 1.6, 1.6, 10));
  put(solid(g), tube(P, [55, -25, 84], [55, -1, 84], 2.2, 2.2, 14));
  // the trays, bottom first: a higher tray covers the one under it
  const trays = [];
  for (let k = 0; k < N; k++) trays.push({ k, tw: tween(REST[k]), plate: solid(g), dome: solid(g), drawn: NaN });
  let reach = 34 * value;
  function draw(t, out) {
    if (Math.abs(out - t.drawn) < 0.02) return;
    t.drawn = out;
    const z = ZT(t.k), [r, ri] = rings(W0, 0, W1, Math.max(out, 2.5), 2.5, 0.9);
    put(t.plate, prism(P, front, r, out > 4 ? ri : null, z, z + 2.4));
    if (out > 20) put(t.dome, tube(P, [24, out - 11, z + 2.4], [24, out - 11, z + 7.5], 7.5, 5.2, 26));
    else put(t.dome, { sil: "", crease: "" });
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const t of trays) { draw(t, tval(t.tw, now)); if (!tdone(t.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -1;
  function retarget(a) {
    const now = performance.now(), from = a >= 0 ? a : act;
    for (const t of trays) {
      const d = a < 0 ? 0 : Math.abs(t.k - a), to = a < 0 ? REST[t.k] : clamp(3 + reach * (FALL[d] ?? 0), 3, 40);
      tset(t.tw, to, now, from < 0 ? 0 : Math.abs(t.k - from) * 45);
    }
    act = a;
    trays.forEach((t) => t.plate.sil.classList.toggle("hi", a < 0 ? t.k === FAV : t.k === a));
    read.textContent = a < 0 ? "rest" : "tray " + (a + 1);
    B.wake();
  }
  const ys = trays.map((t) => P(24, 0, ZT(t.k) + 1)[1]), xl = P(W0, 40, 0)[0] - 10, xr = P(56, -28, 0)[0];
  bag.add(pointer(stage, {
    move: (p) => {
      if (p[0] < xl || p[0] > xr || p[1] < ys[N - 1] - 30 || p[1] > ys[0] + 40) return retarget(-1);
      let b = 0;
      ys.forEach((y, k) => { if (Math.abs(p[1] - y) < Math.abs(p[1] - ys[b])) b = k; });
      if (b !== act) retarget(b);
    },
    leave: () => retarget(-1),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(-1);
  return { set: (v) => { reach = 34 * v; if (act >= 0) { const a = act; act = -2; retarget(a); } }, destroy: bag.dispose };
}

hairline({
  name: "hospitalkitchen",
  means: "A hospital meal trolley: the tray under the pointer slides out to show its covered meal, its neighbours slide a little after.",
  rules: [1, 2, 3, 5],
  range: [0.4, 1, 1.15],
  tour: [[196, 242], [196, 147], [196, 101], null],
  mount,
});
