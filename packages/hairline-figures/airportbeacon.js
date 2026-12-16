/**
 * Airport beacon: a rotating aerodrome beacon on its mast, a round base, the
 * turntable and hub, and the twin lamp head, two flared lamps back to back.
 * The pointer is where the beam should sweep: the head turns on a spring to
 * face it, the lamp facing it bright, and the read-out gives how fast it is
 * turning. At rest the head stands across the view, the finial bright.
 * The slider is how quickly the head follows.
 *
 * The pattern: a continuous aim (an angle on a spring, unwrapped the short
 * way); the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const HZ = 46, OFF = 6, LEN = 14, RB = 5.5, RF = 8.5, REST = -0.5;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  const ext = [];
  for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2; ext.push([16 * Math.cos(t), 16 * Math.sin(t), 0], [24 * Math.cos(t), 24 * Math.sin(t), HZ + 9], [24 * Math.cos(t), 24 * Math.sin(t), HZ - 9]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(15, 48), circ(13.8, 48), 0, 4));
  put(solid(g), prism(P, front, circ(3.5, 24), null, 4, HZ - 10));
  put(solid(g), prism(P, front, circ(10, 40), circ(8.8, 40), HZ - 10, HZ - 7));
  const slotA = mk("g", {}, g), hub = solid(g), slotB = mk("g", {}, g);
  put(hub, prism(P, front, circ(6, 32), circ(5, 32), HZ - 7, HZ + 7));
  const finial = flatDot(g, C, 1.8, "dot");
  place(finial, P(0, 0, HZ + 7));
  const lamps = [1, -1].map((sgn) => ({ sgn, body: mk("path", { class: "sil" }), lens: mk("path", { class: "nf" }) }));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function can(l, a) {
    const dx = Math.cos(a) * l.sgn, dy = Math.sin(a) * l.sgn, ux = -dy, uy = dx;
    const ring = (off, r) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
      return P(dx * off + ux * c, dy * off + uy * c, HZ + s);
    });
    const back = ring(OFF, RB), lens = ring(OFF + LEN, RF);
    l.body.setAttribute("d", poly(hull(back.concat(lens))));
    l.lens.setAttribute("d", poly(lens));
    return dx + dy;
  }

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    for (const l of lamps) {
      const near = can(l, a) > 0, slot = near ? slotB : slotA;
      if (l.body.parentNode !== slot) { slot.append(l.body, l.lens); }
    }
  }

  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    draw();
    if (over) read.textContent = (m ? Math.round(Math.abs(sp.v) * 60 / (Math.PI * 2)) : 0) + " rpm";
    return m;
  });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r < 75;
      if (over && r > 3) sp.t = sp.t + wrap(Math.atan2(y, x) - sp.t);
      if (!over) sp.t = sp.t + wrap(REST - sp.t);
      sync();
    },
    leave: () => { over = false; sp.t = sp.t + wrap(REST - sp.t); sync(); },
  }));
  function sync() {
    lamps[0].body.classList.toggle("hi", over);
    lamps[0].lens.classList.toggle("hi", over);
    finial.setAttribute("class", over ? "dot m" : "dot");
    if (!over) read.textContent = "rest";
    B.wake();
  }
  bag.add(() => svg.replaceChildren());
  draw();
  sync();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "airportbeacon",
  means: "An airport beacon: the twin lamp head turns on its mast to face the pointer, the lamp facing it bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 250], [300, 120], [330, 260], null],
  mount,
});
