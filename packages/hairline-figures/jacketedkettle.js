/**
 * Jacketed kettle: a round-bottomed steam kettle with a pouring lip, hung on
 * trunnions between two pillars on a base, a hand wheel on the near pillar.
 * The pointer is where it should pour: the further it goes toward the lip's
 * side, the further the kettle tips that way, the wheel turning with it, and
 * past a point a stream runs from the lip. At rest it leans a little, its
 * rim bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value from the floor's plane, which never moves
 * (spotlights' spring, on one angle).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, H = 46, PY = R + 6, MAX = 62, REST = 16;
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-30, -PY - 8, 0], [44, PY + 8, 0], [44, -PY - 8, 0], [-30, PY + 8, 0], [0, 0, H + 14], [-R, 0, H + 18], [R + 18, 0, H + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-12, -PY - 8, 12, PY + 8, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const pillar = (y0, y1) => { const [a, b] = rings(-6, y0, 6, y1, 2.5, 1); put(solid(g), prism(P, front, a, b, 5, H + 6)); };
  pillar(-PY - 6, -PY);
  const body = mk("path", { class: "sil" }, g), mouth = mk("path", {}, g), lip = mk("path", { class: "nf lo" }, g);
  const stream = mk("path", { class: "nf lo" }, g);
  pillar(PY, PY + 6);
  const wheel = mk("path", { class: "nf" }, g), spokes = mk("path", { class: "nf lo" }, g), hub = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  // rim ring with a lip on +x
  const RIM = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, r = R + 7 * Math.pow(Math.max(0, Math.cos(a)), 10); return [r * Math.cos(a), r * Math.sin(a)]; });

  function draw(deg) {
    const d = Math.round(deg * 10) / 10;
    if (d === last) return;
    last = d;
    const t = rad(d), c = Math.cos(t), s = Math.sin(t);
    const W = (lx, ly, lz) => P(lx * c + lz * s, ly, H - lx * s + lz * c);
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const b = (i / 6) * (Math.PI / 2), r = R * Math.sin(b) + 0.01, z = -R * 0.85 * Math.cos(b);
      for (let j = 0; j < 32; j++) { const a = (j / 32) * Math.PI * 2; pts.push(W(r * Math.cos(a), r * Math.sin(a), z)); }
    }
    const rim = RIM.map(([x, y]) => W(x, y, 2));
    body.setAttribute("d", poly(hull(pts.concat(rim))));
    mouth.setAttribute("d", poly(rim));
    lip.setAttribute("d", poly(RIM.map(([x, y]) => W(x * 0.88, y * 0.88, 2))));
    const tip = W(R + 7, 0, 2);
    stream.setAttribute("d", d > 34 ? open([tip, P(R + 7 + 4 * s, 0, Math.max(5, H - 30 - 30 * (s - 0.6)))]) : "");
    const ring = [], sk = [], cy = PY + 9;
    for (let j = 0; j <= 32; j++) { const a = (j / 32) * Math.PI * 2; ring.push(P(11 * Math.cos(a), cy, H + 11 * Math.sin(a))); }
    for (let j = 0; j < 3; j++) { const a = t * 3 + (j / 3) * Math.PI * 2; sk.push(seg(P(0, cy, H), P(11 * Math.cos(a), cy, H + 11 * Math.sin(a)))); }
    wheel.setAttribute("d", poly(ring));
    spokes.setAttribute("d", sk.join(""));
    put(hub, prism(P, front, circ(2.4, 16).map((q) => ({ ...q, u: q.u, v: q.v + PY + 9 })), null, H - 2.4, H + 2.4));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  mouth.classList.add("hi");

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x, y) > 140 ? null : clamp((x + y * 0.3 + 10) / 70, 0, 1) * MAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "jacketedkettle",
  means: "A jacketed kettle on trunnions: it tips toward the pointer to pour, the hand wheel turning as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[278, 256], [148, 183], [296, 265], null],
  mount,
});
