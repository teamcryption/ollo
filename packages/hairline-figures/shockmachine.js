/**
 * Shock machine: the penny-arcade electricity tester, a cabinet on a plinth
 * with a crank handle on its long side and a meter window on its end, an arc
 * scale and a needle. The pointer turns the handle: the further right it is,
 * the further the crank winds round, and the needle rises with it. At rest
 * the crank waits a little past level, its knob bright, and the needle sits
 * low. The slider is how quickly the crank follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value (terrain's spring, on one winding); the hit
 * is a fixed band of the frame, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 22, BY = 16, BZ = 42, HUB = [0, BY, 22], CL = 15, REST_U = 0.1;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a); return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-BX - 4, -BY - 4, 0], [BX + 4, BY + 4, 0], [BX + 4, -BY - 4, 0], [-BX - 4, BY + 4, 0], [-BX, -BY, BZ], [BX, BY, BZ],
    [-CL, BY + 11, 22 + CL + 3], [CL, BY + 11, 22 - CL - 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-BX - 4, -BY - 4, BX + 4, BY + 4, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  const [br, bi] = rings(-BX, -BY, BX, BY, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 4, BZ));
  // the meter, on the +x end
  const onEnd = (y, z) => P(BX + 0.3, -y, z);
  mk("path", { class: "sil", d: poly(fillet([onEnd(-11, 20), onEnd(11, 20), onEnd(11, 37), onEnd(-11, 37)], [2, 2, 2, 2], 4)) }, g);
  const arcAt = (r, a) => onEnd(Math.sin(a) * r, 23 + Math.cos(a) * r);
  const arc = Array.from({ length: 21 }, (_, i) => arcAt(10, ((-55 + i * 5.5) * Math.PI) / 180));
  let ticks = "";
  for (let i = 0; i <= 5; i++) { const a = ((-55 + i * 22) * Math.PI) / 180; ticks += seg(arcAt(10, a), arcAt(11.6, a)); }
  mk("path", { class: "nf lo", d: open(arc) + ticks }, g);
  const needle = mk("path", { class: "nf sil" }, g);
  // the crank, on the +y side: hub, arm, knob, near to nearer
  const hub = solid(g), arm = solid(g), knob = solid(g);

  function tube(a, b, r, cap) {
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const u = norm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(d, u);
    const ring = (c, rr) => Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * Math.PI * 2; return P(...c.map((x, j) => x + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), crease: cap ? poly(ring(b, r - 0.7)) : "" };
  }
  put(hub, tube(HUB, [HUB[0], BY + 3, HUB[2]], 5, true));

  const sp = spring(REST_U, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const u = sp.x;
    if (Math.abs(u - drawn) < 1e-4) return;
    drawn = u;
    const th = ((20 + 300 * u) * Math.PI) / 180, y = BY + 3.6;
    const tip = [HUB[0] + CL * Math.cos(th), y, HUB[2] + CL * Math.sin(th)];
    put(arm, tube([HUB[0], y, HUB[2]], tip, 1.6, false));
    put(knob, tube(tip, [tip[0], BY + 11, tip[2]], 2.4, true));
    const a = ((-50 + 100 * u) * Math.PI) / 180;
    needle.setAttribute("d", seg(arcAt(0, 0), arcAt(9.2, a)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const on = !!p;
    sp.t = on ? clamp((p[0] - 90) / 220, 0, 1) : REST_U;
    knob.sil.classList.toggle("hi", !on);
    needle.classList.toggle("hi", on);
    read.textContent = on ? Math.round(sp.t * 240) + " V" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => aim(Math.abs(p[0] - 200) < 175 && p[1] > 20 && p[1] < 300 ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shockmachine",
  means: "An arcade shock machine: the pointer winds its crank handle round and the meter's needle rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 200], [220, 190], [300, 180], null],
  mount,
});
