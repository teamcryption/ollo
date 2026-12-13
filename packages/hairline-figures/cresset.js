/**
 * Cresset: a cooper's fire basket, an iron cage of bars on a dish and a stem,
 * with five flames inside it. The pointer picks a flame by where it stands:
 * that flame rises tall and the ones beside it rise less, staggered from it,
 * and the read-out is its heat. At rest the flames burn unevenly, the middle
 * one tallest and bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), inside a cage painted
 * back half, flames, front half.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 32, Z0 = 20, ZF = 27, ZT = 58, N = 5, BARS = 14, REST = [12, 20, 30, 18, 9], FAV = 2, TALL = 46;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [-RB, -RB, ZT], [0, 0, ZF + TALL + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(20, 48), circ(18, 48), 0, 3));
  put(solid(g), prism(P, front, circ(5, 24), circ(3.8, 24), 3, Z0));
  put(solid(g), prism(P, front, circ(RB, 72), circ(RB - 2, 72), Z0, ZF));
  const rim = circ(RB, 72), back = run(rim, (q) => !front(q)), fore = run(rim, front);
  const bars = (keep) => {
    let d = "";
    for (let k = 0; k < BARS; k++) {
      const a = ((k + 0.5) / BARS) * Math.PI * 2, q = { u: RB * Math.cos(a), v: RB * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) };
      if (front(q) === keep) d += seg(P(q.u, q.v, ZF), P(q.u, q.v, ZT));
    }
    return d;
  };
  mk("path", { class: "nf lo", d: bars(false) + "M" + ringAt(P, back, ZT).map((p) => p.join(",")).join("L") }, g);
  const flames = [];
  for (let k = 0; k < N; k++) {
    const t = (k - 2) * 9, x = t * Math.SQRT1_2, y = -t * Math.SQRT1_2;
    flames.push({ k, x, y, el: mk("path", { class: "sil" }, g), h: tween(REST[k]), last: NaN });
  }
  mk("path", { class: "nf", d: bars(true) + "M" + ringAt(P, fore, ZT).map((p) => p.join(",")).join("L") }, g);

  function draw(f, h) {
    if (h === f.last) return;
    f.last = h;
    const w = 4.5 + h * 0.04, sway = Math.sin(f.k * 2.1) * 2;
    const pts = ringAt(P, disc(f.x, f.y, w), ZF).concat(ringAt(P, disc(f.x + sway * 0.5, f.y, w * 0.8), ZF + h * 0.3));
    pts.push(P(f.x + sway, f.y - sway, ZF + h));
    f.el.setAttribute("d", poly(hull(pts)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of flames) { draw(f, tval(f.h, now)); if (!tdone(f.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = flames.map((f) => P(f.x, f.y, ZF + 14));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    flames.forEach((f, k) => {
      const dd = Math.abs(k - a), h = a < 0 ? REST[k] : Math.max(8, TALL - dd * 13);
      tset(f.h, h, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      f.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${[640, 720, 800, 720, 640][a]}°C`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cresset",
  means: "A cooper's fire basket: the flame under the pointer rises tall inside the cage, and the flames beside it rise less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[175, 139], [225, 139], [200, 150], null],
  mount,
});
