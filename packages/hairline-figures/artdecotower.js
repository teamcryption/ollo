/**
 * Art Deco tower: a stepped tower on a podium, each setback ribbed with
 * vertical fins that rise past its parapet, under a crown of nested arches
 * and a spire. Every tier is telescoped into the one below: the tier under
 * the pointer rises out of it, the tiers beside it follow less and later.
 * At rest the tiers stand a little drawn out, the crown bright. The slider is
 * how far a tier rises. Picking is by each tier's fixed rest band.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
  tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const TIERS = [{ h: 33, H: 14 }, { h: 26, H: 32 }, { h: 20, H: 24 }, { h: 14.5, H: 18 }, { h: 9.5, H: 13 }];
const RISE = 12, REST = [0, 2, 4, 2.5, 1], STEP = 50, FLOORS = [4, 16, 27, 36, 43];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = -1, last = "";
  const C = Cam(45, 0.5, 1.5);
  const ztop = TIERS.reduce((s, t) => s + t.H, 0) + 4 * RISE + 44;
  fit(C, [[-50, -50, -4], [50, 50, -4], [50, -50, -4], [-50, 50, -4], [0, 0, ztop]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(p); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the plaza (its steps and planters are painted after the podium, nearer it)
  box(g, -50, -50, 50, 50, -4, 0, 4, 1.8);

  // each tier: its solid, its window bands and its fins (two faces), rewritten as it rises
  const tiers = TIERS.map((t, k) => {
    const grp = mk("g", {}, g), body = solid(grp), win = mk("path", { class: "nf lo" }, grp), door = k ? null : mk("path", { class: "nf" }, grp);
    const n = k < 4 ? 3 : 1, fins = [];
    for (let f = 0; f < 2 * n; f++) fins.push(solid(grp));
    return { ...t, k, tw: tween(REST[k]), body, win, door, fins, n };
  });
  const ng = mk("g", {}, g);
  box(ng, 33.5, -9, 38, 9, 0, 1.6, 0.8, 0.5);
  for (const y of [-22, 22]) { box(ng, 36, y - 4, 44, y + 4, 0, 4, 1.5, 0.8); mk("path", { class: "sil", d: poly(hull(ringAt(P, circ(4.5, 24).map((q) => ({ ...q, u: q.u + 40, v: q.v + y })), 6).concat(ringAt(P, circ(2.5, 16).map((q) => ({ ...q, u: q.u + 40, v: q.v + y })), 11)))) }, ng); }
  const crown = mk("g", {}, g), dome = mk("path", { class: "sil" }, crown), arches = mk("path", { class: "nf" }, crown), spire = mk("path", { class: "sil" }, crown);

  function draw(es) {
    let z = 0;
    tiers.forEach((t, k) => {
      const z0 = z, z1 = z0 + t.H + es[k], h = t.h, r = 3 - k * 0.4;
      const [a, i] = rings(-h, -h, h, h, r, 0.9);
      put(t.body, prism(P, front, a, i, z0, z1));
      let w = "";
      const cols = [-0.7, -0.35, 0.35, 0.7].map((c) => c * h);
      for (let zz = z0 + 4; zz < z1 - 3; zz += 4) for (const c of cols) { w += seg(P(h, c - 1.6, zz), P(h, c + 1.6, zz)); w += seg(P(c - 1.6, h, zz), P(c + 1.6, h, zz)); }
      t.win.setAttribute("d", w);
      if (t.door) t.door.setAttribute("d", open([P(h, -6, 0), P(h, -6, 9), P(h, -3, 11.5), P(h, 3, 11.5), P(h, 6, 9), P(h, 6, 0)]));
      const at = t.n === 3 ? [-0.5 * h, 0, 0.5 * h] : [0];
      at.forEach((c, j) => {
        if (k === 0 && j === 1) { put(t.fins[2], { sil: "", crease: "" }); put(t.fins[3], { sil: "", crease: "" }); return; }
        const up = j === 1 || t.n === 1 ? 5 : 2.5;
        const [fa] = rings(h - 0.5, c - 1.1, h + 1.6, c + 1.1, 0.5, 0.3), [fb] = rings(c - 1.1, h - 0.5, c + 1.1, h + 1.6, 0.5, 0.3);
        put(t.fins[2 * j], prism(P, front, fb, null, z0 + 2, z1 + up));
        put(t.fins[2 * j + 1], prism(P, front, fa, null, z0 + 2, z1 + up));
      });
      z = z1;
    });
    // the crown: a stepped dome with nested arches on its two faces, then the spire
    const ring = (s, zz) => ringAt(P, rrect(-s, -s, s, s, Math.min(2, s / 2), 4), zz);
    const lv = [[8.5, 0], [7.5, 7], [5.6, 13], [3.4, 18], [1.4, 21]];
    dome.setAttribute("d", poly(hull(lv.flatMap(([s, dz]) => ring(s, z + dz)))));
    const side = (s, dz) => s - ((8.5 - 3.4) * dz) / 18;
    let d = "";
    for (let j = 0; j < 3; j++) {
      const w = 6.8 - 2 * j, b = z + 1.5 + 2.6 * j, top = 11 - 2.2 * j, pts = [], ptsb = [];
      for (let s = 0; s <= 10; s++) {
        const th = (Math.PI * s) / 10, c = -w * Math.cos(th), dz = top * Math.sin(th) * 0.85 + 0.8;
        pts.push(P(side(8.5, b - z + dz) + 0.1, c, b + dz)); ptsb.push(P(c, side(8.5, b - z + dz) + 0.1, b + dz));
      }
      d += open(pts) + open(ptsb);
    }
    arches.setAttribute("d", d);
    spire.setAttribute("d", poly(hull(ringAt(P, circ(1.3, 12), z + 20).concat([P(0, 0, z + 44)]))));
  }

  const B = register(stage, (dt, now) => {
    let m = false;
    const es = tiers.map((t) => { if (!tdone(t.tw, now)) m = true; return tval(t.tw, now); });
    const key = es.map((n) => n.toFixed(2)).join();
    if (key !== last) { last = key; draw(es); }
    return m;
  });
  bag.add(B.unregister);

  // rest bands: each tier's middle at rest, on screen
  const mids = []; { let z = 0; TIERS.forEach((t, k) => { mids.push(P(t.h, t.h, z + (t.H + REST[k]) / 2)); z += t.H + REST[k]; }); }
  function retarget() {
    const now = performance.now();
    tiers.forEach((t) => {
      const d = Math.abs(t.k - over);
      tset(t.tw, over < 0 ? REST[t.k] : RISE * amp * clamp(1 - d * 0.55, 0.1, 1), now, over < 0 ? 0 : d * STEP);
      t.body.sil.classList.toggle("hi", t.k === over);
    });
    dome.classList.toggle("hi", over < 0);
    read.textContent = over < 0 ? "rest" : FLOORS[over] + Math.round(RISE * amp / 4) + " fl";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      let k = -1, bd = Infinity;
      mids.forEach((m, i) => { const d = Math.abs(m[1] - p[1]); if (d < bd) { bd = d; k = i; } });
      over = Math.abs(p[0] - mids[0][0]) < 70 && p[1] > mids[4][1] - 30 ? k : -1;
      retarget();
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "artdecotower",
  means: "A stepped Art Deco tower with fins and an arched crown: the tier under the pointer rises out of the one below.",
  rules: [1, 2, 3, 5],
  range: [0.4, 0.8, 1],
  tour: [[200, 204], [200, 150], [200, 114], null],
  mount,
});
