/**
 * Growth hacking: on one base, a rocket standing on its pad beside a lattice
 * launch tower, and a stepped bar chart climbing away from it. The pointer
 * picks a bar: that bar grows, its neighbours grow less, staggered out from
 * it, and the rocket lifts off the pad as high as the pick is far up the
 * chart. At rest the rocket sits on the pad, bright, fins on the deck. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (bookshelf) driving one hero part;
 * the hit is the nearest bar by its rest centre's screen x.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, BH = [9, 15, 22, 30, 40], GROW = 9, PT = 6, RX = 18, RY = -2, R = 6, BODY = 30, NOSE = 13;
const LIFT = [6, 12, 18, 24, 32], PCT = [12, 25, 40, 60, 90];
const bx = (i) => 42 + i * 11;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-10, -20, 0], [100, 20, 0], [-10, 20, 0], [100, -20, 0], [RX, RY, PT + 2 + 32 + BODY + NOSE], [bx(4), 0, BH[4] + GROW + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, parent = g) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-10, -20, 100, 20, 0, 3, 3, 1.4);
  // the launch tower, behind the rocket, with its lattice and an arm reaching over
  const TX0 = -5, TY0 = -6, TX1 = 2, TY1 = 1;
  box(TX0, TY0, TX1, TY1, 3, 64, 1.2, 0.6);
  const lat = [], lat2 = [];
  for (let z = 6, k = 0; z <= 60; z += 5, k++) { lat.push(P(k % 2 ? TX1 - 0.8 : TX0 + 0.8, TY1, z)); lat2.push(P(TX1, k % 2 ? TY0 + 0.8 : TY1 - 0.8, z)); }
  mk("path", { class: "nf lo", d: open(lat) + open(lat2) }, g);
  box(TX1, RY - 1, RX - R + 0.5, RY + 1, 50, 52.5, 0.6, 0.3);
  box(TX1, RY - 1, RX - R + 0.5, RY + 1, 24, 26.5, 0.6, 0.3);
  box(8, -12, 28, 8, 3, PT, 2, 1);

  // the rocket: fins, body, nose, porthole; redrawn as it lifts
  const rg = mk("g", {}, g), rocket = { body: solid(rg), nose: solid(rg), fins: mk("path", { class: "sil" }, rg), port: mk("path", { class: "nf lo" }, rg), z: tween(0), last: NaN };
  const D = [1 / Math.SQRT2, -1 / Math.SQRT2];
  function drawRocket(l) {
    if (l === rocket.last) return;
    rocket.last = l;
    const z0 = PT + 2 + l, z1 = z0 + BODY;
    put(rocket.body, prism(P, front, at(circ(R, 32), RX, RY), at(circ(R - 1, 32), RX, RY), z0, z1));
    const foot = at(circ(R, 32), RX, RY), tip = at(circ(0.9, 12), RX, RY);
    rocket.nose.sil.setAttribute("d", poly(hull(ringAt(P, foot, z1).concat(ringAt(P, tip, z1 + NOSE)))));
    rocket.nose.cr.setAttribute("d", open(ringAt(P, run(at(circ(R - 1, 32), RX, RY), front), z1)));
    const fin = (s) => poly([[R - 0.5, z0 + 11], [R + 5, z0 + 3], [R + 5.5, z0 - 2], [R - 0.5, z0]].map(([r, z]) => P(RX + s * r * D[0], RY + s * r * D[1], z)));
    rocket.fins.setAttribute("d", fin(1) + fin(-1));
    const pt = [];
    for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; pt.push(P(RX + R / Math.SQRT2 + 2.4 * Math.cos(a) * D[0], RY + R / Math.SQRT2 + 2.4 * Math.cos(a) * D[1], z1 - 8 + 2.4 * Math.sin(a))); }
    rocket.port.setAttribute("d", poly(pt) + seg(P(RX + R / Math.SQRT2, RY + R / Math.SQRT2, z0 - 2), P(RX + R / Math.SQRT2, RY + R / Math.SQRT2, z0 + 10)));
  }

  // the chart: a floor plate and five stepped bars
  box(36, -9, 98, 9, 3, 4.5, 2, 0.9);
  const bars = BH.map((h, i) => ({ i, s: solid(g), h: tween(h), last: NaN }));
  function drawBar(b, h) {
    if (h === b.last) return;
    b.last = h;
    const [o, n] = rings(bx(b.i) - 4.2, -5, bx(b.i) + 4.2, 5, 1.4, 0.7);
    put(b.s, prism(P, front, o, n, 4.5, 4.5 + h));
  }

  const B = register(stage, (_dt, now) => {
    let m = !tdone(rocket.z, now);
    drawRocket(tval(rocket.z, now));
    bars.forEach((b) => { drawBar(b, tval(b.h, now)); if (!tdone(b.h, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 20);
    if (x < 32 || x > 108 || y < -40 || y > 26) return -1;
    let best = 0, bd = Infinity;
    bars.forEach((b, i) => { const d = Math.abs(P(bx(i), 0, BH[i] / 2)[0] - sx); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bars.forEach((b, i) => {
      tset(b.h, a < 0 ? BH[i] : BH[i] + Math.max(0, GROW - Math.abs(i - a) * 3.5), now, from < 0 ? 0 : Math.abs(i - from) * stag);
      b.s.sil.classList.toggle("hi", i === a);
    });
    tset(rocket.z, a < 0 ? 0 : LIFT[a], now, 0);
    rocket.body.sil.classList.toggle("hi", a < 0);
    rocket.nose.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "+" + PCT[a] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "growthhacking",
  means: "A rocket on its pad beside a stepped bar chart: the bar under the pointer grows and the rocket lifts as high as the pick.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[195, 197], [228, 185], [262, 173], null],
  mount,
});
