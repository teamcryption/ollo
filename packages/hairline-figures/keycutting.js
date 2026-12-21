/**
 * Key cutting: a key-cutting machine, a rounded body with a rail along its
 * back, a carriage holding a cutter wheel on an arm, and a key blank clamped
 * on edge between two vice jaws. The pointer picks a cut along the blade:
 * the carriage slides there, the wheel sinks into the notch, and every cut
 * up to it deepens to the pattern, staggered from it. At rest three cuts are
 * made and the wheel is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is on a fixed plane
 * through the blade's resting top.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 16, KY = 22, BZ = TOP + 3, TZ = TOP + 11, N = 6, R = 9, REST = 2;
const XS = [33, 40, 47, 54, 61, 68], PAT = [4, 2, 5, 3, 4, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, 0], [92, 44, 0], [92, 0, 0], [0, 44, 0], [30, 4, TZ + 2 * R + 6], [72, 4, TZ + 2 * R + 6]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 3, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cxz = (cx, cz, rr, y, n = 28) => { const a = []; for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI; a.push(P(cx + rr * Math.cos(t), y, cz + rr * Math.sin(t))); } return a; };

  // the machine body, its front dial and the rail along the back
  const body = box(g, 0, 0, 92, 44, 0, TOP, 8, 2);
  const dial = cxz(80, TOP * 0.5, 3.5, 44).map((p) => p);
  mk("path", { class: "nf lo", d: poly(dial) }, body.g);
  box(g, 20, 2, 84, 8, TOP, TOP + 3, 1.5, 0.6);
  // the carriage: a post on the rail, an arm reaching forward, the cutter wheel
  const carG = mk("g", {}, g);
  const post = solid(carG), arm = solid(carG), wheel = solid(carG), hub = mk("path", { class: "nf lo" }, carG);
  // the back jaw, then the key, then the front jaw
  box(g, 18, KY - 8, 27, KY - 2, TOP, TOP + 7, 1.5, 0.6);
  const kg = mk("g", {}, g);
  const bowBack = mk("path", {}, kg), bow = mk("path", { class: "sil" }, kg), hole = mk("path", { class: "nf lo" }, kg);
  const bladeBack = mk("path", {}, kg), blade = mk("path", { class: "sil" }, kg), notch = mk("path", { class: "nf hi" }, kg);
  box(g, 18, KY + 2, 27, KY + 8, TOP, TOP + 7, 1.5, 0.6);

  bowBack.setAttribute("d", poly(hull(cxz(12, TOP + 7, 7.5, KY - 1))));
  bow.setAttribute("d", poly(hull(cxz(12, TOP + 7, 7.5, KY + 1))));
  hole.setAttribute("d", poly(cxz(9.5, TOP + 7, 2, KY + 1, 16)));

  const deps = XS.map((_, i) => tween(i <= REST ? PAT[i] : 0));
  const tx = tween(XS[REST]), twd = tween(PAT[REST]);
  function bladePts(y, dep) {
    const pts = [[17, BZ], [72, BZ], [77, BZ + 3.5], [73, TZ]];
    for (let i = N - 1; i >= 0; i--) { const x = XS[i], d = dep[i]; pts.push([x + 3, TZ], [x + 0.8, TZ - d], [x - 0.8, TZ - d], [x - 3, TZ]); }
    pts.push([17, TZ]);
    return pts.map(([x, z]) => P(x, y, z));
  }

  let last = "", act = -2;
  function draw(now) {
    const dep = deps.map((t) => tval(t, now)), cx = tval(tx, now), wd = tval(twd, now);
    const key = dep.join() + cx + "," + wd + act;
    if (key === last) return;
    last = key;
    bladeBack.setAttribute("d", poly(bladePts(KY - 1, dep)));
    blade.setAttribute("d", poly(bladePts(KY + 1, dep)));
    const cz = TZ - wd + R;
    put(post, prism(P, front, ...rings(cx - 4, 2, cx + 4, 8, 1.5, 0.6), TOP + 3, cz + 5));
    const pa = rings(cx - 2.5, 5, cx + 2.5, KY - 3, 1, 0.5);
    put(arm, prism(P, front, pa[0], pa[1], cz - 2.5, cz + 2.5));
    wheel.sil.setAttribute("d", poly(hull(cxz(cx, cz, R, KY - 2.5).concat(cxz(cx, cz, R, KY + 2.5)))));
    wheel.cr.setAttribute("d", poly(cxz(cx, cz, R - 1.3, KY + 2.5)));
    hub.setAttribute("d", poly(cxz(cx, cz, 2, KY + 2.5, 14)));
    if (act >= 0) { const x = XS[act], d = dep[act]; notch.setAttribute("d", open([[x - 3, TZ], [x - 0.8, TZ - d], [x + 0.8, TZ - d], [x + 3, TZ]].map(([u, z]) => P(u, KY + 1, z)))); }
    else notch.setAttribute("d", "");
  }

  const B = register(stage, (_dt, now) => {
    draw(now);
    return deps.some((t) => !tdone(t, now)) || !tdone(tx, now) || !tdone(twd, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (y < -6 || y > 50 || x < 24 || x > 82) return -1;
    let best = 0;
    XS.forEach((u, i) => { if (Math.abs(u - x) < Math.abs(XS[best] - x)) best = i; });
    return best;
  }

  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), A = a < 0 ? REST : a;
    act = a;
    deps.forEach((t, i) => tset(t, i <= A ? PAT[i] : 0, now, Math.abs(i - A) * stag));
    tset(tx, XS[A], now, 0);
    tset(twd, PAT[A], now, 0);
    wheel.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : A + 1 + (A ? " cuts" : " cut");
    last = "";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "keycutting",
  means: "A key-cutting machine: the cutter wheel slides to the cut under the pointer and every cut up to it deepens into the blank.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[176, 140], [214, 159], [239, 172], null],
  mount,
});
