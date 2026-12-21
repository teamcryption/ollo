/**
 * Paddling pool: a round inflatable pool of three stacked rings on a ground
 * mat, water inside and a valve on the top ring. The pointer picks a ring by
 * its height on the pool's front: that ring and the ones under it inflate,
 * the ones above sag flat, staggered from it. At rest the top ring is half
 * blown up, bright. The slider is the stagger.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, ringAt, rrect, rings, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, R = 40, RI = 30, HF = 11, HD = 2.4, REST = [1, 0.95, 0.5], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-R - 6, -R - 6, -2], [R + 6, R + 6, -2], [R + 6, -R - 6, -2], [-R - 6, R + 6, -2], [0, 0, N * HF + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, rrect(-R - 8, -R - 8, R + 8, R + 8, 16, 14), rrect(-R - 7, -R - 7, R + 7, R + 7, 15, 14), -2, 0));
  const rs = [];
  for (let k = 0; k < N; k++) rs.push({ k, el: solid(g), t: tween(REST[k]) });
  const water = mk("path", { class: "nf lo" }, g), hole = mk("path", { class: "nf lo" }, g), valve = solid(g);
  const far = (s) => s.nu + s.nv < 0;
  let last = "";

  function draw(inf) {
    const key = inf.map((v) => v.toFixed(3)).join();
    if (key === last) return;
    last = key;
    let z = 0;
    inf.forEach((v, k) => {
      const h = HD + (HF - HD) * v, rr = R - (1 - v) * 2.5;
      put(rs[k].el, prism(P, front, circ(rr, 48), circ(rr - 3, 48), z, z + h));
      z += h * 0.9;
    });
    const top = z + (HD + (HF - HD) * inf[N - 1]) * 0.1;
    hole.setAttribute("d", poly(ringAt(P, circ(RI, 48), top)));
    water.setAttribute("d", open(ringAt(P, run(circ(RI - 1, 48), far), top * 0.45)) + open(ringAt(P, run(circ(RI - 9, 48), far), top * 0.45)));
    const vz = top - (HD + (HF - HD) * inf[N - 1]) * 0.55, [vr, vi] = rings(R * 0.74 - 2, R * 0.6 - 2, R * 0.74 + 2, R * 0.6 + 2, 1.5, 0.6);
    put(valve, prism(P, front, vr, vi, vz - 1.5, vz + 2.5));
  }

  const B = register(stage, (_dt, now) => {
    draw(rs.map((r) => tval(r.t, now)));
    return rs.some((r) => !tdone(r.t, now));
  });
  bag.add(B.unregister);

  // the hit: the rest pose's ring bands on the pool's front, nearest by screen y
  const zm = [], zr = [0];
  for (let k = 0; k < N; k++) { const h = HD + (HF - HD) * REST[k]; zm.push(zr[k] + h / 2); zr.push(zr[k] + h * 0.9); }
  const bands = zm.map((z) => P(R * 0.7, R * 0.7, z)), L = P(-R, R, 0)[0], Rx = P(R, -R, 0)[0];
  const topY = P(-R * 0.7, -R * 0.7, zr[N])[1], botY = P(R * 0.7, R * 0.7, 0)[1];
  function hit([sx, sy]) {
    if (sx < L - 4 || sx > Rx + 4 || sy < topY - 10 || sy > botY + 8) return -1;
    let best = N - 1, bd = Infinity;
    bands.forEach((b, k) => { const d = Math.abs(b[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    rs.forEach((r, k) => {
      tset(r.t, a < 0 ? REST[k] : k <= a ? 1 : 0.12, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "rings " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "paddlingpool",
  means: "A three-ring paddling pool: the ring under the pointer and those below it inflate, the ones above sag flat in turn.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[200, 140], [200, 175], [200, 200], null],
  mount,
});
