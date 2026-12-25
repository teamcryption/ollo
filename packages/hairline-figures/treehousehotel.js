/**
 * Treetop walkway: three round cabins on platforms built round tall firs,
 * joined by two rope bridges, with a rope ladder down from the middle one. The
 * tree under the pointer raises its platform, its neighbours follow less and
 * later, and the bridges slope, sag and swing toward the pointer. At rest the
 * platforms stand at three heights, the middle one bright. The slider is the
 * height of the rise. Picking is by each tree's fixed screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, run, seg, unproj,
  spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const H = Math.SQRT1_2, W = (u, v) => [(u + v) * H, (v - u) * H]; // u runs right on screen, v toward the viewer
const TREES = [{ u: -47, v: -5, z: 25, top: 92 }, { u: 0, v: 7, z: 37, top: 112 }, { u: 47, v: -5, z: 20, top: 84 }];
const RP = 15.5, FAV = 1, RISE = 15, STEP = 60;
const disc = (u, v, r, n = 36) => { const [x, y] = W(u, v); return circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = null, last = "";
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[...W(-69, 0), 0], [...W(69, 0), 0], [...W(0, 27), -5], [...W(0, 7), 116]], 200, 164);
  const P = proj(C), front = facing(C), Q = (u, v, z) => P(...W(u, v), z);
  const g = mk("g", {}, svg);

  // the clearing: a long rounded island
  const isl = (b) => rrect(-69 + b, -27 + b, 69 - b, 27 - b, 27 - b, 14).map((q) => {
    const [u, v] = W(q.u, q.v), [nu, nv] = W(q.nu, q.nv); return { u, v, nu, nv };
  });
  put(solid(g), prism(P, front, isl(0), isl(1.8), -5, 0));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(-22, 14, 4), 0)) + poly(ringAt(P, disc(26, 13, 5), 0)) }, g);

  const trees = TREES.map((t, i) => ({ ...t, i, tw: tween(0), g: null }));
  const path = (p, cls) => mk("path", { class: cls }, p);
  const make = (t) => {
    const a = (t.g = mk("g", {}, g));
    put(solid(a), prism(P, front, disc(t.u, t.v, 3, 20), null, 0, t.top - 30));
    t.brace = path(a, "nf"); t.plat = solid(a); t.back = path(a, "nf lo");
    t.hut = solid(a); t.door = path(a, "nf"); t.win = path(a, "nf"); t.roof = path(a, "sil"); t.eave = path(a, "nf lo");
    t.stem = solid(a); t.rail = path(a, "nf");
    // the fir: three skirts, each over the one below
    for (const [r, lo, hi] of [[17, 35, 13], [13.5, 23, 5], [9, 12, 0]]) {
      const c = disc(t.u, t.v, r), tip = disc(t.u, t.v, 1.2, 10);
      mk("path", { class: "sil", d: poly(hull(ringAt(P, c, t.top - lo).concat(ringAt(P, tip, t.top - hi)))) }, a);
      mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(t.u, t.v, r - 3), front), t.top - lo + 2.6)) }, a);
    }
    if (t.i === FAV) t.ladder = path(a, "nf");
  };
  make(trees[0]); make(trees[2]);
  const bridges = [0, 1].map((i) => ({ i, sw: spring(0), under: path(g, "nf lo"), deck: path(g, "sil"), planks: path(g, "nf lo"), ropes: path(g, "nf") }));
  make(trees[1]);

  function drawTree(t, z) {
    const c = disc(t.u, t.v, RP), top = z + 2.4;
    put(t.plat, prism(P, front, c, disc(t.u, t.v, RP - 1.4), z, top));
    t.brace.setAttribute("d", [-9, 9].map((d) => seg(Q(t.u + d / 3, t.v + 2, z - 10), Q(t.u + d, t.v + 3, z - 1.5))).join(""));
    put(t.hut, prism(P, front, disc(t.u, t.v, 8.6), null, top, top + 11));
    const arc = (a0, a1, h) => [0, 1, 2, 3, 4].map((k) => { const a = a0 + ((a1 - a0) * k) / 4; return Q(t.u + 8.6 * Math.sin(a), t.v + 8.6 * Math.cos(a), top + h); });
    t.door.setAttribute("d", open([...arc(-0.3, -0.3, 0).slice(0, 1), ...arc(-0.3, 0.3, 8.5), ...arc(0.3, 0.3, 0).slice(0, 1)]));
    t.win.setAttribute("d", poly([...arc(0.62, 1.05, 7.6), ...arc(1.05, 0.62, 4)]));
    const ev = disc(t.u, t.v, 11.6);
    t.roof.setAttribute("d", poly(hull(ringAt(P, ev, top + 10.5).concat(ringAt(P, disc(t.u, t.v, 3.2, 16), top + 18)))));
    t.eave.setAttribute("d", open(ringAt(P, run(disc(t.u, t.v, 9.6), front), top + 11.8)));
    put(t.stem, prism(P, front, disc(t.u, t.v, 2.6, 16), null, top + 17.5, Math.max(top + 18, t.top - 33)));
    const post = (a) => { const u = t.u + (RP - 1) * Math.sin(a), v = t.v + (RP - 1) * Math.cos(a); return seg(Q(u, v, top), Q(u, v, top + 6)); };
    const rail = [];
    for (let k = -10; k <= 10; k++) { const a = k * 0.12; rail.push(Q(t.u + (RP - 1) * Math.sin(a), t.v + (RP - 1) * Math.cos(a), top + 6)); }
    t.rail.setAttribute("d", open(rail) + [-1.2, -0.6, 0, 0.6, 1.2].map(post).join(""));
    if (t.ladder) {
      let d = seg(Q(t.u - 3, t.v + RP, z), Q(t.u - 3, t.v + RP, 0)) + seg(Q(t.u + 3, t.v + RP, z), Q(t.u + 3, t.v + RP, 0));
      for (let h = 4; h < z - 2; h += 5) d += seg(Q(t.u - 3, t.v + RP, h), Q(t.u + 3, t.v + RP, h));
      t.ladder.setAttribute("d", d);
    }
  }
  function drawBridge(b, zs) {
    const A = trees[b.i], D = trees[b.i + 1], n = 11, L = [], R = [], LR = [], RR = [];
    for (let k = 0; k <= n; k++) {
      const s = k / n, e = 4 * s * (1 - s);
      const u = A.u + RP - 1 + (D.u - A.u - 2 * RP + 2) * s, v = A.v + (D.v - A.v) * s + b.sw.x * e;
      const z = zs[b.i] + (zs[b.i + 1] - zs[b.i]) * s + 2 - 4.5 * e, r = z + 7.5 - 1.5 * e;
      L.push(Q(u, v - 4, z)); R.push(Q(u, v + 4, z)); LR.push(Q(u, v - 4, r)); RR.push(Q(u, v + 4, r));
    }
    const posts = (a, c) => a.map((p, k) => (k % 2 ? seg(p, c[k]) : "")).join("");
    b.under.setAttribute("d", open(LR) + posts(L, LR));
    b.deck.setAttribute("d", poly([...L, ...R.slice().reverse()]));
    b.planks.setAttribute("d", L.map((p, k) => seg(p, R[k])).join(""));
    b.ropes.setAttribute("d", open(RR) + posts(R, RR));
  }

  const B = register(stage, (dt, now) => {
    let m = false;
    const zs = trees.map((t) => { if (!tdone(t.tw, now)) m = true; return t.z + tval(t.tw, now); });
    for (const b of bridges) if (stepS(b.sw, dt)) m = true;
    const key = zs.concat(bridges.map((b) => b.sw.x)).map((n) => n.toFixed(2)).join();
    if (key !== last) { last = key; trees.forEach((t, i) => drawTree(t, zs[i])); bridges.forEach((b) => drawBridge(b, zs)); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now(), k = over ? over.k : -1;
    trees.forEach((t, i) => {
      const d = Math.abs(i - k);
      tset(t.tw, k < 0 ? 0 : RISE * amp * [1, 0.3, 0][d], now, k < 0 ? 0 : d * STEP);
      const on = i === (k < 0 ? FAV : k);
      t.plat.sil.classList.toggle("hi", on); t.roof.classList.toggle("hi", on);
    });
    bridges.forEach((b, i) => { b.sw.t = over ? clamp((over.v - 0) * 0.25, -5, 5) * amp : i ? -2 : 2.5; });
    read.textContent = k < 0 ? "rest" : ((trees[k].z + RISE * amp) / 4).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      let k = 0, bd = Infinity;
      trees.forEach((t, i) => { const d = Math.abs(Q(t.u, t.v, 0)[0] - p[0]); if (d < bd) { bd = d; k = i; } });
      const [x, y] = unproj(C, p[0], p[1], 30);
      over = bd > 60 ? null : { k, v: (x + y) * H };
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "treehousehotel",
  means: "Three treetop cabins joined by rope bridges: the platform under the pointer rises up its fir and the bridges swing after it.",
  rules: [1, 2, 3, 5],
  range: [0.4, 0.8, 1],
  tour: [[107, 183], [200, 170], [294, 190], null],
  mount,
});
