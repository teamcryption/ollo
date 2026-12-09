/**
 * Drum memory: a magnetic drum lying on its axle between two stands, a bar of
 * read heads hung over it. The pointer along the drum sets its speed: the drum
 * turns on a spring, faster toward the far end, its bit bands sweeping round,
 * and the head nearest the pointer drops toward the surface, its neighbours a
 * little after it. At rest one head is low and bright. The slider is the stagger.
 *
 * The pattern: one of many in a row (riffle) plus a continuous turn (spring);
 * the hit is on a fixed plane through the drum's top.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 40, RD = 20, ZD = 30, N = 5, HX = (k) => -32 + k * 16, BAR = 62;
const REST = [1, 3, 0, 4, 1], FAV = 3, TH0 = 20;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-54, -30, 0], [54, 30, 0], [54, -30, 0], [-54, 30, 0], [-50, 0, BAR + 5], [50, 0, BAR + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-54, -30, 54, 30, 8, 1.4, 0, 5);
  box(-50, -9, -43, 9, 2.5, 0.8, 5, BAR);

  // the drum: hull of its two end circles, the near cap as its crease
  const circle = (x, r) => Array.from({ length: 40 }, (_, q) => { const t = (q / 40) * Math.PI * 2; return P(x, r * Math.cos(t), ZD + r * Math.sin(t)); });
  const drum = solid(g);
  drum.sil.setAttribute("d", poly(hull(circle(-L, RD).concat(circle(L, RD)))));
  drum.cr.setAttribute("d", poly(circle(L + 0.2, RD - 1.5)) + poly(circle(L + 0.2, 3)));
  const vis = (t) => V[1] * Math.cos(t) + V[2] * Math.sin(t) > 0.05;
  const bands = [];
  for (let k = 0; k < N; k++) {
    const pts = [];
    for (let q = 0; q <= 40; q++) { const t = (q / 40) * Math.PI * 2; if (vis(t)) pts.push(P(HX(k), RD * Math.cos(t), ZD + RD * Math.sin(t))); }
    bands.push(open(pts));
  }
  mk("path", { class: "nf lo", d: bands.join("") }, drum.g);
  const marks = mk("path", { class: "nf lo" }, drum.g);

  const heads = [];
  for (let k = 0; k < N; k++) heads.push({ k, s: solid(g), z: tween(REST[k]), last: NaN });
  box(43, -9, 50, 9, 2.5, 0.8, 5, BAR);
  box(-52, -5, 52, 5, 2.5, 0.9, BAR, BAR + 5);

  const th = spring(TH0);
  let lastTh = NaN;
  function drawMarks(a) {
    if (a === lastTh) return;
    lastTh = a;
    let d = "";
    for (let m = 0; m < 9; m++) {
      const t = ((a + m * 40) * Math.PI) / 180;
      if (!vis(t)) continue;
      const y = RD * Math.cos(t), z = ZD + RD * Math.sin(t);
      for (let k = 0; k < N - 1; k++) d += seg(P(HX(k) + 3, y, z), P(HX(k) + 3 + (m % 3 === 0 ? 10 : 5), y, z));
    }
    marks.setAttribute("d", d);
  }
  function drawHead(h, drop) {
    if (drop === h.last) return;
    h.last = drop;
    const [o, i] = rings(HX(h.k) - 3.5, -4, HX(h.k) + 3.5, 4, 1.5, 0.6);
    put(h.s, prism(P, front, o, i, 56 - drop, BAR));
  }

  const B = register(stage, (dt, now) => {
    const m = stepS(th, dt);
    drawMarks(th.x);
    let moving = m;
    heads.forEach((h) => { drawHead(h, tval(h.z, now)); if (!tdone(h.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a, x) {
    th.t = a < 0 ? TH0 : TH0 + (clamp(x, -L, L) + L) * 4;
    if (a !== act) {
      const now = performance.now(), from = a >= 0 ? a : act;
      act = a;
      heads.forEach((h) => {
        tset(h.z, a < 0 ? REST[h.k] : Math.max(0, 4.5 - 2 * Math.abs(h.k - a)), now, from < 0 ? 0 : Math.abs(h.k - from) * stag);
        h.s.sil.classList.toggle("hi", h.k === (a < 0 ? FAV : a));
      });
    }
    read.textContent = a < 0 ? "rest" : Math.round((300 + ((clamp(x, -L, L) + L) / (2 * L)) * 2700) / 10) * 10 + " rpm";
    B.wake();
  }
  setActive(-1, 0);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZD + RD);
      if (Math.abs(y) > 34 || Math.abs(x) > 56) return setActive(-1, 0);
      setActive(clamp(Math.round((x - HX(0)) / 16), 0, N - 1), x);
    },
    leave: () => setActive(-1, 0),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "drummemory",
  means: "A magnetic drum under a bar of read heads: it spins faster toward the pointer, and the head nearest it drops to the surface.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[179, 118], [221, 139], [242, 150], null],
  mount,
});
