/**
 * Mine locomotive: a squat mine loco on a narrow-gauge track of sleepers and
 * two rails, a tall cab at the back, a low bonnet in front with a headlamp,
 * and four wheels joined by a coupling rod. The pointer is where
 * it should stop: the loco rolls along the rails toward it on a spring. At
 * rest it stands left of centre with its headlamp lit. The slider is how
 * quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position (spotlights' spring, on one axis); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const TL = 84, XMAX = 56, REST = -24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-TL, -12, -1.5], [TL, 12, -1.5], [TL, -12, -1.5], [-TL, 12, -1.5], [-TL + 10, 0, 31], [TL - 10, 0, 31]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the track: sleepers far to near, then the far rail and the near rail
  for (let x = -TL + 4; x <= TL - 4; x += 10) {
    const [r, i] = rings(x - 2.2, -11, x + 2.2, 11, 0.8, 0.5);
    put(solid(g), prism(P, front, r, i, -1.5, 0));
  }
  for (const y of [-7, 5.6]) { const [r, i] = rings(-TL, y, TL, y + 1.4, 0.5, 0.3); put(solid(g), prism(P, front, r, i, 0, 2)); }

  const loco = mk("g", {}, g);
  const chassis = solid(loco), cab = solid(loco), bonnet = solid(loco);
  const wheels = [-12, -3, 6, 15].map(() => mk("path", { class: "" }, loco));
  const rod = mk("path", { class: "nf lo" }, loco), roof = mk("path", { class: "nf lo" }, loco);
  const lamp = mk("circle", { r: 2.4, class: "dot" }, loco);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";

  const disc = (cx, y, cz, r) => Array.from({ length: 22 }, (_, k) => {
    const t = (k / 22) * Math.PI * 2;
    return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t));
  });

  function draw() {
    const x = sp.x, key = x.toFixed(2);
    if (key === last) return;
    last = key;
    let [r, i] = rings(x - 21, -10, x + 21, 10, 2, 1);
    put(chassis, prism(P, front, r, i, 6, 12));
    [r, i] = rings(x - 21, -10, x - 5, 10, 2, 1);
    put(cab, prism(P, front, r, i, 12, 31));
    [r, i] = rings(x - 4, -8, x + 20, 8, 2.5, 1);
    put(bonnet, prism(P, front, r, i, 12, 22));
    roof.setAttribute("d", seg(P(x - 21, 10, 26), P(x - 5, 10, 26)) + seg(P(x - 5, -10, 26), P(x - 5, 10, 26)));
    [-12, -3, 6, 15].forEach((dx, k) => wheels[k].setAttribute("d", poly(disc(x + dx, 10.6, 6.5, 4.5))));
    rod.setAttribute("d", seg(P(x - 12, 10.8, 6.5), P(x + 15, 10.8, 6.5)));
    place(lamp, P(x + 20, 0, 18));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let on = false;
  function set(t) {
    on = t !== null;
    sp.t = on ? t : REST;
    for (const s of [chassis, cab, bonnet]) s.sil.classList.toggle("hi", on);
    lamp.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `${Math.round(t + XMAX)} m` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      set(Math.abs(y) < 48 && Math.abs(x) < TL + 24 ? clamp(x, -XMAX, XMAX) : null);
    },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "mineloco",
  means: "A mine locomotive on a narrow track: it rolls along the rails toward the pointer and stops beneath it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 150], [258, 213], [200, 185], null],
  mount,
});
