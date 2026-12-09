/**
 * Fire piston: a round foot, a tall barrel with a slit near its base where
 * the tinder sits, and a plunger rod with a knob on top. The pointer near the
 * piston slams the plunger down on a spring, harder the closer it is, and the
 * tinder in the slit glows. At rest the plunger stands part way out, its knob
 * bright. The slider is how hard the slam is.
 *
 * The pattern: one continuous value (a spring); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, flatDot, place, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 32, RB = 10, H = 66, ROD = 2.4, KR = 9, STROKE = 34, REST = 0.22, Z0 = 6;
const TOP = Z0 + H;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pow = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-RF, -RF, 0], [RF, RF, 0], [RF, -RF, 0], [-RF, RF, 0], [0, 0, TOP + 2 + STROKE + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the foot and the barrel
  put(solid(g), prism(P, front, circ(RF, 64), circ(RF - 1.8, 64), 0, Z0));
  put(solid(g), prism(P, front, circ(RB, 40), circ(RB - 1.4, 40), Z0, TOP));
  // the slit on the near side, low, where the tinder sits
  const sp = (a, z) => P(RB * Math.cos(a), RB * Math.sin(a), z);
  const a0 = Math.PI / 4 - 0.32, a1 = Math.PI / 4 + 0.32;
  const slit = fillet([sp(a0, Z0 + 5), sp(a0, Z0 + 19), sp(a1, Z0 + 19), sp(a1, Z0 + 5)], [1.6, 1.6, 1.6, 1.6], 4);
  mk("path", { class: "nf lo", d: poly(slit) }, g);
  const ember = flatDot(g, C, 1.6, "dot off");
  place(ember, sp(Math.PI / 4, Z0 + 9));

  // the plunger: rod, then knob
  const rod = solid(g), knob = solid(g);
  const p = spring(REST);
  let last = NaN, over = -1;

  function draw() {
    const v = Math.round(p.x * 400) / 400;
    if (v === last) return;
    last = v;
    const kz = TOP + 2 + (1 - v) * STROKE;
    put(rod, prism(P, front, circ(ROD, 20), null, TOP, kz));
    put(knob, prism(P, front, circ(KR, 32), circ(KR - 1.4, 32), kz, kz + 7));
  }

  const B = register(stage, (dt) => { const m = stepS(p, dt); draw(); return m; });
  bag.add(B.unregister);

  function setOver(o) {
    over = o;
    p.t = o < 0 ? REST : clamp(o * pow, REST, 1);
    knob.sil.classList.toggle("hi", o < 0);
    ember.setAttribute("class", o < 0 ? "dot off" : "dot");
    read.textContent = o < 0 ? "rest" : Math.round(20 + p.t * 380) + "°C";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), r = Math.hypot(x, y);
      setOver(r > RF + 24 ? -1 : clamp(1.2 - r / (RF + 10), 0.35, 1));
    },
    leave: () => setOver(-1),
  }));
  bag.add(() => svg.replaceChildren());
  setOver(-1);
  draw();
  return { set: (v) => { pow = v; if (over >= 0) setOver(over); }, destroy: bag.dispose };
}

hairline({
  name: "firepiston",
  means: "A fire piston: the pointer slams the plunger down, harder the closer it is, and the tinder in the slit glows.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1],
  tour: [[259, 218], [200, 266], [150, 250], null],
  mount,
});
