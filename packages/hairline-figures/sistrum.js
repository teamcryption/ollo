/**
 * Sistrum: the old Egyptian rattle, a looped metal frame on a turned handle
 * standing in a round foot, with three loose rods through the frame, each
 * carrying two jingle discs. The pointer picks a rod by its height: the
 * frame tips toward the pointer's side on a spring, that rod slides through
 * far and the others a little, staggered from it. At rest the frame leans a
 * touch and one rod sits off-centre, bright. The slider is the stagger.
 *
 * The pattern: one of many in a column; the pick is the rod whose resting
 * middle is nearest the pointer's y on screen.
 */
const {
  Cam, circ, fillet, fit, facing, poly, prism, proj, seg, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZR = [52, 64, 76], RX = 22, FAV = 1, REST = [2, -3, 1], PIV = 30;
const loop = Array.from({ length: 41 }, (_, i) => { const f = (-150 + 300 * i / 40) * Math.PI / 180; return [17 * Math.sin(f), 64 + 26 * Math.cos(f)]; });
const frame = [[0, 30]].concat(loop.slice().reverse(), [[0, 30]]);

function tube(pts, r) {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    L.push([p[0] - (dy / n) * r, p[1] + (dx / n) * r]); R.push([p[0] + (dy / n) * r, p[1] - (dx / n) * r]);
  });
  return L.concat(R.reverse());
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const S = 2.8;
  const C = Cam(45, 0.5, S);
  fit(C, [[-30, 0, 92], [30, 0, 92], [-30, 0, 40], [30, 0, 40], [-16, -16, 0], [16, 16, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(16, 40), circ(14.8, 40), -3, 0));
  const rodsG = mk("g", {}, g);
  const rods = ZR.map((z, k) => ({ k, z, line: mk("path", { class: "nf sil" }, rodsG), jin: mk("path", { class: "nf lo" }, rodsG), o: tween(REST[k]), last: "" }));
  const fr = mk("path", { class: "sil" }, g);
  const handle = solid(g);
  put(handle, prism(P, front, circ(3.4, 24), circ(2.4, 24), 0, PIV + 2));
  const tilt = spring(0.05);

  // a point of the frame's plane (y = 0), tipped about the handle's top
  const W = (x, z) => { const c = Math.cos(tilt.x), s = Math.sin(tilt.x), dz = z - PIV; return P(x * c + dz * s, 0, PIV + dz * c - x * s); };
  let lastT = "";
  function draw(now) {
    const tk = tilt.x.toFixed(4);
    let moved = tk !== lastT;
    if (moved) { lastT = tk; const pts = frame.map(([x, z]) => W(x, z)), sh = tube(pts, 2.2 * S); fr.setAttribute("d", poly(fillet(sh, sh.map(() => 1)))); }
    let busy = false;
    for (const r of rods) {
      const o = tval(r.o, now), key = o.toFixed(2) + tk;
      if (!tdone(r.o, now)) busy = true;
      if (key === r.last) continue;
      r.last = key;
      r.line.setAttribute("d", seg(W(-RX + o, r.z), W(RX + o, r.z)) + seg(W(-RX + o, r.z), W(-RX + o, r.z + 3)) + seg(W(RX + o, r.z), W(RX + o, r.z + 3)));
      r.jin.setAttribute("d", [-6, 6].map((x) => { const [cx, cy] = W(x + o * 0.6, r.z); return `M${cx - 3},${cy}a3,1.6 0 1 0 6,0a3,1.6 0 1 0 -6,0`; }).join(""));
    }
    return busy;
  }

  const B = register(stage, (dt, now) => { const m = stepS(tilt, dt); const b = draw(now); return m || b; });
  bag.add(B.unregister);

  const mids = ZR.map((z) => P(0, 0, z));
  let act = -2, side = 1;
  function setActive(a, sd) {
    if (a === act && sd === side) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a; side = sd;
    tilt.t = a < 0 ? 0.05 : -0.16 * sd;
    rods.forEach((r, k) => {
      const d = Math.abs(k - a), o = a < 0 ? REST[k] : sd * (d === 0 ? 9 : d === 1 ? 4 : 2);
      tset(r.o, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.line.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${a + 1}/3`;
    B.wake();
  }
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][0] - sx) < 70 ? best : -1;
  }
  setActive(-1, 1);
  bag.add(pointer(stage, { move: (p) => { const a = hit(p); setActive(a, p[0] < mids[0][0] ? -1 : 1); }, leave: () => setActive(-1, side) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sistrum",
  means: "A sistrum, the looped rattle: the frame tips toward the pointer and the rod under it slides through, the others after.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[230, 100], [180, 129], [230, 158], null],
  mount,
});
