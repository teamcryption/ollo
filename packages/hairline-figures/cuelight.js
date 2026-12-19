/**
 * Cue light: a stage manager's cue light, an upright housing with a carry
 * handle on top and a column of four round lamps down its face, each lamp
 * behind a hinged shutter flap. The pointer is the cue coming: the nearer it
 * is, the more lamps switch on, bottom first, each flap swinging up off its
 * lens, staggered from the last one to change. At rest the bottom lamp is
 * on, its flap bright. The slider is the stagger.
 *
 * The pattern: a count from distance (terrain's falloff), shown on a row of
 * parts with a staggered tween each (riffle); the hit is a fixed screen point.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const N = 4, HX = 9, HY = 13, H = 84, ZS = [14, 32, 50, 68], LR = 6, FL = 15, UP = 80, REST = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-HX, -HY, 0], [HX, HY, 0], [HX, -HY, 0], [-HX, HY, 0], [0, 0, H + 12], [HX + FL, HY, ZS[0]], [HX + FL, -HY, H]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the housing, its foot and the carry handle
  const [fr, fi] = rings(-HX - 4, -HY - 4, HX + 4, HY + 4, 4, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  const [hr, hi] = rings(-HX, -HY, HX, HY, 3.5, 1.4);
  put(solid(g), prism(P, front, hr, hi, 3, H));
  const handle = [];
  for (const o of [-1.5, 1.5]) handle.push(open(Array.from({ length: 17 }, (_, i) => { const f = (Math.PI * i) / 16; return P(o, -9 * Math.cos(f), H + 11 * Math.sin(f)); })));
  mk("path", { class: "nf sil", d: handle.join("") }, g);

  const F = (y, z, o = 0) => P(HX + 0.3 + o, y, z);
  const circle = (zc, r, o) => Array.from({ length: 28 }, (_, i) => { const f = (i / 28) * Math.PI * 2; return F(r * Math.cos(f), zc + r * Math.sin(f), o); });
  const lamps = [];
  for (let k = N - 1; k >= 0; k--) {
    const zc = ZS[k], grp = mk("g", {}, g);
    mk("path", { class: "lo", d: poly(circle(zc, LR + 1.5, 0)) }, grp);
    mk("path", { class: "", d: poly(circle(zc, LR, 1.2)) }, grp);
    const dot = mk("circle", { r: 2, class: "dot off" }, grp);
    place(dot, F(0, zc, 1.3));
    const flap = solid(grp);
    lamps[k] = { k, zc, dot, flap, tw: tween(k < REST ? UP : 0), last: NaN };
  }

  function draw(l, a) {
    if (a === l.last) return;
    l.last = a;
    const t = (a * Math.PI) / 180, hz = l.zc + LR + 2.5;
    const W = (y, u, o) => F(y, hz - u * Math.cos(t) + o * Math.sin(t), 1.4 + u * Math.sin(t) + o * Math.cos(t));
    const pts = [];
    for (const y of [-LR - 2, LR + 2]) for (const u of [0, FL]) for (const o of [0, 1.4]) pts.push(W(y, u, o));
    const h = hull(pts);
    l.flap.sil.setAttribute("d", poly(fillet(h, h.map(() => 1))));
    l.flap.cr.setAttribute("d", open([W(-LR - 1, FL - 2.5, 1.4), W(LR + 1, FL - 2.5, 1.4)]));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const l of lamps) { draw(l, tval(l.tw, now)); if (!tdone(l.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const M = P(HX, 0, H / 2);
  let cnt = -1;
  function setCount(n, on) {
    if (n === cnt && on) return;
    const now = performance.now(), from = Math.max(cnt, 0);
    cnt = n;
    lamps.forEach((l) => {
      const lit = l.k < n;
      tset(l.tw, lit ? UP : 0, now, Math.abs(l.k - from) * stag);
      l.dot.setAttribute("class", lit ? "dot m" : "dot off");
      l.flap.sil.classList.toggle("hi", l.k === n - 1);
    });
    read.textContent = on ? n + " on" : "rest";
    B.wake();
  }
  function aim(p) {
    const d = p ? Math.hypot(p[0] - M[0], p[1] - M[1]) : Infinity;
    if (d > 200) { cnt = -1; setCount(REST, false); return; }
    setCount(Math.round(N * clamp((190 - d) / 140, 0, 1)), true);
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cuelight",
  means: "A stage cue light: the nearer the pointer, the more of its four lamps switch on, each flap swinging up off its lens.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[203, 176], [270, 250], [130, 90], null],
  mount,
});
