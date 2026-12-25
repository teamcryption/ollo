/**
 * Projection booth: an open-top cutaway booth, a floor and two back walls,
 * the left wall pierced by three port windows. A projector stands behind
 * each port on its pedestal, two film reels on top and its lens toward the
 * wall. The pointer picks a projector: it rolls up to its port and throws
 * its beam through, the others ease back, staggered from it. At rest the
 * middle projector is running, bright. The slider is the stagger.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = 4, RX = 64, RY = 86, WH = 34, YS = [15, 43, 71], FPS = [18, 24, 48], FAV = 1;
const REST = [40, 27, 42], NEAR = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-2, -2, -4], [RX + 2, RY + 2, -4], [RX + 2, -2, -4], [-2, RY + 2, -4], [0, 0, WH], [RX, 0, WH], [0, RY, WH]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (sol, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(sol, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -2, -2, RX + 2, RY + 2, 3, 1.2, -4, 0);
  box(solid(g), 0, 0, RX, T, 1.5, 0.8, 0, WH);
  const wall = solid(g);
  box(wall, 0, 0, T, RY, 1.5, 0.8, 0, WH);
  const portRect = (yc, x) => [[x, yc - 6, 19], [x, yc + 6, 19], [x, yc + 6, 29], [x, yc - 6, 29]].map((p) => P(...p));
  const ports = YS.map((yc) => mk("path", { class: "lo", d: poly(portRect(yc, T)) }, wall.g));

  const pro = YS.map((yc, k) => {
    const grp = mk("g", {}, g);
    const beam = mk("path", { class: "nf lo" }, grp);
    const ped = solid(grp), lens = solid(grp), body = solid(grp), r1 = solid(grp), r2 = solid(grp);
    return { k, yc, grp, beam, ped, lens, body, r1, r2, x: tween(REST[k]), last: NaN };
  });

  function disc(sol, cx, yc, cz, R) {
    const at = (y, rr) => { const o = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; o.push(P(cx + rr * Math.cos(a), y, cz + rr * Math.sin(a))); } return o; };
    sol.sil.setAttribute("d", poly(hull(at(yc - 1.2, R).concat(at(yc + 1.2, R)))));
    sol.cr.setAttribute("d", poly(at(yc + 1.2, 2)) + seg(P(cx, yc + 1.2, cz + 2.6), P(cx, yc + 1.2, cz + R - 1.4)));
  }
  function draw(p, px, on) {
    const key = px.toFixed(2) + on;
    if (key === p.last) return;
    p.last = key;
    const y = p.yc;
    box(p.ped, px - 4, y - 4, px + 4, y + 4, 2, 0.8, 0, 11);
    box(p.lens, px - 15, y - 2.5, px - 9, y + 2.5, 2, 0.6, 13, 18);
    box(p.body, px - 10, y - 5.5, px + 10, y + 5.5, 2.4, 1, 11, 21);
    disc(p.r1, px - 4, y, 27, 6);
    disc(p.r2, px + 6, y, 28.5, 7.5);
    if (!on) { p.beam.setAttribute("d", ""); return; }
    const tip = P(px - 15, y, 15.5);
    p.beam.setAttribute("d", portRect(y, T + 0.1).map((c) => seg(tip, c)).join(""));
  }

  let act = -2;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    pro.forEach((p) => { draw(p, tval(p.x, now), p.k === (act < 0 ? FAV : act)); if (!tdone(p.x, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = YS.map((y, k) => P(REST[k], y, 16));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 1.3); if (d < bd) { bd = d; best = k; } });
    return bd < 50 ? best : -1;
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pro.forEach((p, k) => {
      const d = Math.abs(k - a), x = a < 0 ? REST[k] : d === 0 ? NEAR : 34 + d * 5;
      tset(p.x, x, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.body.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
      p.last = NaN;
    });
    read.textContent = a < 0 ? "rest" : FPS[a] + " fps";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "projectorbooth",
  means: "A projection booth with three ports: the projector under the pointer rolls up to its port and throws its beam through.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[165, 181], [214, 156], [263, 131], null],
  mount,
});
