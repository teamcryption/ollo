/**
 * Shopping arcade: a covered passage between two rows of shops, each shop
 * with a door and a display window, under a glass barrel roof in five bays
 * with a fanlit end arch. The pointer opens the glass: the bay over it
 * lifts highest, its neighbours less the farther they are. At rest the
 * middle bay stands a little open, bright. The slider is how far it spreads.
 *
 * The pattern: a row answering distance (terrain), one spring a bay, picked
 * on the plane of the roof's crown, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, D = 24, PW = 30, Y1 = D, Y2 = D + PW, YT = 2 * D + PW, H = 30, R = PW / 2, YC = D + R;
const N = 5, BAY = L / N, LIFT = 22, FAV = 2, REST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-6, -6, -4], [L + 6, YT + 6, -4], [L + 6, -6, -4], [-6, YT + 6, -4], [0, YC, H + R + LIFT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);

  // the pavement, the far row of shops facing the passage, the passage's paving, the near row facing the street
  box(-6, -6, L + 6, YT + 6, -4, 0, 4, 1.4);
  box(0, 0, L, D, 0, H, 1.2, 1);
  const fronts = (y, sgn) => {
    let d = "";
    for (let k = 0; k < 4; k++) {
      const a = k * 30 + 3, rect = (u0, u1, z0, z1) => poly([P(u0, y, z0), P(u1, y, z0), P(u1, y, z1), P(u0, y, z1)]);
      d += rect(a, a + 8, 0, 17) + rect(a + 11, a + 26, 5, 19) + seg(P(a + 18.5, y, 5), P(a + 18.5, y, 19)) + seg(P(a - 2, y, 23), P(a + 28, y, 23));
    }
    line(d, sgn ? "nf" : "nf lo");
  };
  fronts(Y1, 1);
  let pave = "";
  for (let x = 12; x < L; x += 12) pave += seg(P(x, Y1 + 1, 0), P(x, Y2 - 1, 0));
  line(pave);
  box(0, Y2, L, YT, 0, H, 1.2, 1);
  fronts(YT, 0);

  // the glass bays: the hull of two arches, glazing bars on the faces turned to us, the near arch as crease
  const arc = (x, r, z) => { const o = []; for (let k = 0; k <= 14; k++) { const t = (Math.PI * k) / 14; o.push(P(x, YC + r * Math.cos(t), z + r * Math.sin(t))); } return o; };
  const bays = [];
  for (let k = 0; k < N; k++) {
    const el = solid(g), bars = mk("path", { class: "nf lo" }, el.g);
    bays.push({ k, el, bars, x0: k * BAY + 0.6, x1: (k + 1) * BAY - 0.6, s: spring(k === FAV ? REST : 0), last: -1 });
  }
  const fan = mk("path", { class: "nf lo" }, g);
  function draw(b) {
    const z = H + b.s.x;
    if (Math.abs(z - b.last) < 0.01) return; b.last = z;
    b.el.sil.setAttribute("d", poly(hull(arc(b.x0, R, z).concat(arc(b.x1, R, z)))));
    b.el.cr.setAttribute("d", open(arc(b.x1, R - 1.4, z)));
    let d = "";
    for (const t of [0.6, 1.2, 1.8]) d += seg(P(b.x0, YC + R * Math.cos(t), z + R * Math.sin(t)), P(b.x1, YC + R * Math.cos(t), z + R * Math.sin(t)));
    if (b.k === N - 1) {
      let f = ""; const c = P(b.x1, YC, z);
      for (let i = 1; i < 6; i++) { const t = (Math.PI * i) / 6; f += seg(c, P(b.x1, YC + (R - 1.4) * Math.cos(t), z + (R - 1.4) * Math.sin(t))); }
      fan.setAttribute("d", f + open(arc(b.x1, 4, z)));
    }
    b.bars.setAttribute("d", d);
  }
  g.appendChild(fan);

  const B = register(stage, (dt) => {
    let moving = false;
    for (const b of bays) { if (stepS(b.s, dt)) moving = true; draw(b); }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function aim(p) {
    let x = null;
    if (p) { const [wx, wy] = unproj(C, p[0], p[1], H + R); if (wx > -8 && wx < L + 8 && wy > -10 && wy < YT + 10) x = clamp(wx, 0, L); }
    const a = x === null ? -1 : clamp(Math.floor(x / BAY), 0, N - 1);
    for (const b of bays) {
      const d = x === null ? 0 : Math.abs((b.x0 + b.x1) / 2 - x) / (BAY * (0.6 + reach));
      b.s.t = x === null ? (b.k === FAV ? REST : 0) : LIFT * Math.max(0.08, Math.exp(-d * d));
      b.el.sil.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    if (a !== act) { act = a; read.textContent = a < 0 ? "rest" : Math.round((bays[a].s.t / LIFT) * 60) + "°"; }
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "glassroofarcade",
  means: "A shopping arcade under a glass barrel roof: the bay over the pointer opens highest, its neighbours less.",
  rules: [1, 2, 3, 5, 8],
  range: [0, 0.6, 1.4],
  tour: [[168, 113], [200, 128], [234, 144], null],
  mount,
});
