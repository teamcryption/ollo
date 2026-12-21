/**
 * Fire alarm: a cutaway room, two walls on a floor with a window, a door
 * and a desk, a sounder bell on the wall and a sprinkler pipe running out
 * from the corner to a ceiling detector. The pointer picks the head nearest
 * it on screen: its deflector drops and it sprays, and the heads beside it
 * follow, staggered. At rest the bell is bright. The slider is the reach.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, circ, seg, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 92, WH = 64, PY = 34, PZ = 58, XS = [24, 44, 64];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[0, 0, -4], [W, W, -4], [W, 0, -4], [0, W, -4], [0, 0, WH], [W, 0, WH], [0, W, WH]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const el = solid(g); const [a, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, a, i, z0, z1)); return el; };
  const at = (r, x, y) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  box(0, 0, W, W, -4, 0, 3, 1.4);
  box(0, 0, 4, W, 0, WH, 1, 0.5);
  box(4, 0, W, 4, 0, WH, 1, 0.5);
  const marks = mk("path", { class: "nf lo" }, g);
  marks.setAttribute("d", poly([P(52, 4, 24), P(80, 4, 24), P(80, 4, 48), P(52, 4, 48)]) + seg(P(66, 4, 24), P(66, 4, 48))
    + poly([P(4, 56, 0), P(4, 76, 0), P(4, 76, 40), P(4, 56, 40)]) + seg(P(4, 73, 18), P(4, 73, 22)));
  // the sounder: a round bell standing off the back wall
  const bell = solid(g);
  { const r0 = [], r1 = []; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; r0.push(P(30 + 6 * Math.cos(t), 4, 38 + 6 * Math.sin(t))); r1.push(P(30 + 5 * Math.cos(t), 8, 38 + 5 * Math.sin(t))); }
    bell.sil.setAttribute("d", poly(hull(r0.concat(r1)))); bell.cr.setAttribute("d", poly(r1)); }
  box(4, PY - 1.2, 84, PY + 1.2, PZ - 1.2, PZ + 1.2, 0.8, 0.3);
  put(solid(g), prism(P, front, at(5, 86, PY), at(4.2, 86, PY), PZ - 3, PZ + 1));
  const heads = XS.map((x, k) => {
    put(solid(g), prism(P, front, at(1, x, PY), at(0.5, x, PY), PZ - 6, PZ - 1));
    const spray = mk("path", { class: "nf dash" }, g), def = solid(g);
    return { k, x, spray, def, t: tween(0), last: "" };
  });
  box(31, 55, 34, 71, 0, 22, 0.8, 0.4);
  box(66, 55, 69, 71, 0, 22, 0.8, 0.4);
  box(34, 56, 66, 58, 8, 22, 0.6, 0.3);
  box(28, 53, 72, 73, 22, 25, 1.5, 0.8);

  function draw(h, t) {
    const key = t.toFixed(3);
    if (key === h.last) return;
    h.last = key;
    const z = PZ - 7 - 4 * t;
    put(h.def, prism(P, front, at(3.4, h.x, PY), at(2.6, h.x, PY), z - 0.8, z));
    if (t < 0.05) { h.spray.setAttribute("d", ""); return; }
    let d = "";
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, r = 4 + 16 * t;
      d += seg(P(h.x + 3 * Math.cos(a), PY + 3 * Math.sin(a), z - 1), P(h.x + r * Math.cos(a), PY + r * Math.sin(a), z - 1 - 34 * t));
    }
    h.spray.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const h of heads) { draw(h, tval(h.t, now)); if (!tdone(h.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = heads.map((h) => P(h.x, PY, 30));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let n = 0;
    heads.forEach((h, k) => {
      const d = Math.abs(k - a), on = a >= 0 && d <= reach;
      if (on) n++;
      tset(h.t, on ? (d === 0 ? 1 : 0.7) : 0, now, from < 0 ? 0 : Math.abs(k - from) * 60);
      h.def.sil.classList.toggle("hi", k === a);
    });
    bell.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : `${n} head${n > 1 ? "s" : ""}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = Math.round(v); setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "firealarm",
  means: "A cutaway room with a bell, detector and sprinkler pipe: the head nearest the pointer drops its deflector and sprays, neighbours follow.",
  rules: [1, 2, 5, 8],
  range: [0, 1, 2],
  tour: [[187, 110], [213, 122], [238, 135], null],
  mount,
});
