/**
 * Newsletter laptop: a desk on four legs with an open laptop on the left and
 * a three-tier letter tray on the right, and five envelopes on their way from
 * one to the other. Where the pointer is along the desk is how much of the
 * mailing has gone: the envelopes before it have landed on the tray, one is
 * in flight on its arc, bright, and the rest wait on the keyboard, staggered
 * out from the one in flight. At rest three are sent and one is mid-air. The
 * slider is the stagger.
 *
 * The pattern: a count along a path; the hit is on a fixed plane over the
 * desk, never the envelopes in flight.
 */
const {
  Cam, clamp, fit, facing, lerp, open, poly, prism, proj, rings, unproj, tset, tval, tween, tdone, circ,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX0 = -10, DX1 = 100, DY0 = -24, DY1 = 24, DZ = 33, N = 5, ARC = 26;
const SX = 17, SY = -1, EX = 77, EY = -1, TZ = [DZ, DZ + 10, DZ + 20], TOPZ = DZ + 24;
const REST = [1, 1, 1, 0.5, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[DX0, DY0, 0], [DX1, DY1, 0], [DX0, DY1, 0], [DX1, DY0, 0], [0, -20, 60], [60, 0, DZ + 13 + ARC + 4], [92, 12, TOPZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, parent = g) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the desk: far legs, near legs, then the top
  for (const [x, y] of [[DX0 + 4, DY0 + 4], [DX1 - 7, DY0 + 4], [DX0 + 4, DY1 - 7], [DX1 - 7, DY1 - 7]]) box(x, y, x + 3, y + 3, 0, DZ - 3, 1, 0.4);
  box(DX0, DY0, DX1, DY1, DZ - 3, DZ, 2.5, 1.2);

  // the laptop: the lid leaning back from the hinge, then the base with its keyboard and trackpad
  const lid = [[0, -14, DZ + 2], [34, -14, DZ + 2], [34, -20, DZ + 25], [0, -20, DZ + 25]].map((p) => P(...p));
  mk("path", { class: "sil", d: poly(lid) }, g);
  mk("path", { class: "nf lo", d: poly([[2.5, -14.6, DZ + 4.5], [31.5, -14.6, DZ + 4.5], [31.5, -19.4, DZ + 22.5], [2.5, -19.4, DZ + 22.5]].map((p) => P(...p))) }, g);
  const base = box(0, -14, 34, 10, DZ, DZ + 2, 1.6, 0.8);
  mk("path", { class: "nf lo", d: poly([[3, -11], [31, -11], [31, -1], [3, -1]].map(([x, y]) => P(x, y, DZ + 2))) + poly([[12, 2], [22, 2], [22, 8], [12, 8]].map(([x, y]) => P(x, y, DZ + 2))) }, base.g);

  // the letter tray: three tiers on corner posts
  TZ.forEach((z, k) => {
    if (k) for (const [x, y] of [[64, -12], [90, -12], [64, 10], [90, 10]]) put(solid(g), prism(P, front, circ(0.8, 10).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), null, z - 6, z));
    box(62, -14, 92, 12, z, z + 4, 2, 0.9);
    mk("path", { class: "nf lo", d: poly([[64, -12], [90, -12], [90, 10], [64, 10]].map(([x, y]) => P(x, y, z + 1))) }, g);
  });

  const eg = mk("g", {}, g);
  const envs = [];
  for (let i = 0; i < N; i++) {
    const s = solid(eg);
    envs.push({ i, s, flap: mk("path", { class: "nf lo" }, s.g), t: tween(REST[i]), last: NaN, z: 0 });
  }
  let order = "";

  function draw(e, t) {
    const zs = DZ + 2 + (N - 1 - e.i) * 1.4, ze = TOPZ + e.i * 1.4;
    e.z = lerp(zs, ze, t) + Math.sin(Math.PI * t) * ARC;
    if (t === e.last) return;
    e.last = t;
    const x = lerp(SX, EX, t), y = lerp(SY, EY, t), z = e.z;
    const [o, n] = rings(x - 8.5, y - 6, x + 8.5, y + 6, 1.2, 0.6);
    put(e.s, prism(P, front, o, n, z, z + 1.2));
    e.flap.setAttribute("d", open([P(x - 8, y - 5.5, z + 1.2), P(x, y + 1.5, z + 1.2), P(x + 8, y - 5.5, z + 1.2)]));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    envs.forEach((e) => { draw(e, tval(e.t, now)); if (!tdone(e.t, now)) m = true; });
    const sorted = envs.slice().sort((a, b) => a.z - b.z), key = sorted.map((e) => e.i).join("");
    if (key !== order) { order = key; sorted.forEach((e) => eg.appendChild(e.s.g)); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: a fixed plane over the desk; how far along from laptop to tray is the count
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DZ + 12);
    if (x < DX0 - 6 || x > DX1 + 6 || y < DY0 - 30 || y > DY1 + 10) return -1;
    return clamp(Math.round(((x - SX) / (EX - SX)) * N), 0, N);
  }

  let act = -2;
  function setActive(c) {
    if (c === act) return;
    const now = performance.now(), from = c >= 0 ? c : act;
    act = c;
    const bright = c < 0 ? 3 : Math.min(c, N - 1);
    envs.forEach((e, i) => {
      const t = c < 0 ? REST[i] : i < c ? 1 : i === c ? 0.5 : 0;
      tset(e.t, t, now, from < 0 ? 0 : Math.abs(i - from) * stag);
      e.s.sil.classList.toggle("hi", i === bright);
    });
    read.textContent = c < 0 ? "rest" : "sent " + c;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "newsletterlaptop",
  means: "A desk with a laptop and a letter tray: the envelopes before the pointer have flown to the tray, one is mid-air, the rest wait.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[172, 118], [227, 145], [282, 174], null],
  mount,
});
