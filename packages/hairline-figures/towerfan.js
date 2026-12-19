/**
 * Tower fan: a tall rounded tower on a round foot, a grille of slits down its
 * face and a control button on its top. The pointer is where the air should
 * go: the tower turns on its foot toward the pointer's side, within its
 * oscillation range. At rest it stands a little turned, the button bright.
 * The slider is the oscillation range.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is the
 * pointer's screen x across the figure, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rrect, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const H = 92, RB = 20, CEN = Math.PI / 4, REST = CEN + 0.32;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [-12, -12, H], [12, 12, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, circ(RB, 48), circ(RB - 1.6, 48), 0, 4));
  put(solid(g), prism(P, front, circ(8, 32), null, 4, 7));
  const tower = solid(g), slits = mk("path", { class: "nf lo" }, tower.g);
  const OUT = rrect(-7, -11, 7, 11, 6.5, 8), IN = rrect(-5.8, -9.8, 5.8, 9.8, 5.3, 8);
  const btn = flatDot(g, C, 1.7, "dot");
  const sp = spring(REST);
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(tower, prism(P, front, turn(OUT, a), turn(IN, a), 8, H));
    const c = Math.cos(a), s = Math.sin(a), at = (u, v, z) => P(u * c - v * s, u * s + v * c, z);
    let d = "";
    if (front({ u: 0, v: 0, nu: c, nv: s })) for (let i = -3; i <= 3; i++) d += seg(at(7, i * 2.3, 18), at(7, i * 2.3, H - 16));
    slits.setAttribute("d", d);
    place(btn, at(-2.5, 0, H));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t === null ? REST : CEN - t * span * (Math.PI / 180);
    tower.sil.classList.toggle("hi", t !== null);
    btn.setAttribute("class", t === null ? "dot" : "dot m");
    const deg = t === null ? 0 : Math.round(t * span);
    read.textContent = t === null ? "rest" : (deg > 0 ? "+" : "") + deg + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(sx < 40 || sx > 360 || sy < 10 || sy > 310 ? null : clamp((sx - 200) / 110, -1, 1)),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "towerfan",
  means: "A tower fan on its round foot: the tower turns toward the side the pointer is on, within its oscillation range.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 60],
  tour: [[290, 150], [110, 150], [200, 120], null],
  mount,
});
