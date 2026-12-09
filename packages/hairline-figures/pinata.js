/**
 * Pinata: a five-pointed star with rounded points, a thick paper plate, hung
 * from a rope. The pointer pulls it: the star swings toward the side the
 * pointer is on, farther the farther out, and sweets spill from it to the
 * ground, more the harder it swings. At rest it hangs with a slight lean and
 * two sweets already on the ground, one bright. The slider is the widest
 * swing, in degrees.
 *
 * The pattern: a continuous swing (spotlights' spring, on one angle); the
 * spill is a count, each sweet on its own tween; the hit is on a fixed plane
 * through the star's resting middle.
 */
const { Cam, clamp, fillet, fit, poly, proj, rad, seg, unproj, spring, stepS, tset, tval, tween, tdone, disposer, mk, pointer, place, register } = HL;

const ZA = 98, L = 42, RO = 21, RI = 10, TH = 3, PN = rad(20), NS = 7, REST = rad(6);
const NV = [Math.cos(PN), Math.sin(PN)], EV = [Math.sin(PN), -Math.cos(PN)];
const SPOT = [[-4, 3], [5, -2], [-13, -4], [13, 4], [-21, 2], [21, -3], [1, 8]];
const STAR = fillet(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? RI : RO; return [r * Math.cos(a), r * Math.sin(a)]; }), Array(10).fill(2.4), 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = rad(value);
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[EV[0] * -40, EV[1] * -40, 0], [EV[0] * 40, EV[1] * 40, 0], [NV[0] * 12, NV[1] * 12, 0], [0, 0, ZA + 4]], 200, 162);
  const P = proj(C), g = mk("g", {}, svg);
  const sweets = SPOT.map((s, j) => ({ j, s, el: mk("circle", { class: "dot off", r: 2.6 }, g), e: tween(j < 2 ? 1 : 0), last: "" }));
  const rope = mk("path", { class: "nf sil" }, g), back = mk("path", {}, g), face = mk("path", { class: "sil" }, g);
  const sw = spring(REST);
  let last = NaN, spilled = 2, over = false;

  // a point of the star's plane (u across, w up from its middle, t through it), swung by a about the hook
  const W = (u, w, t, a) => {
    const dw = w - L, u1 = u * Math.cos(a) - dw * Math.sin(a), w1 = u * Math.sin(a) + dw * Math.cos(a);
    return [EV[0] * u1 + NV[0] * t, EV[1] * u1 + NV[1] * t, ZA + w1];
  };
  function drawStar(a) {
    if (a === last) return;
    last = a;
    back.setAttribute("d", poly(STAR.map(([u, w]) => P(...W(u, w, -TH, a)))));
    face.setAttribute("d", poly(STAR.map(([u, w]) => P(...W(u, w, TH, a)))));
    rope.setAttribute("d", seg(P(0, 0, ZA + 4), P(...W(0, RO, 0, a))) + seg(P(-8, 0, ZA + 4), P(8, 0, ZA + 4)));
  }
  function drawSweet(s, a, e) {
    const key = a.toFixed(3) + "," + e.toFixed(3);
    if (key === s.last) return;
    s.last = key;
    const from = W(0, 0, 0, a), to = [EV[0] * s.s[0] + NV[0] * s.s[1], EV[1] * s.s[0] + NV[1] * s.s[1], 0];
    const h = Math.sin(Math.PI * e) * 6;
    place(s.el, P(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e * e + h));
  }

  const B = register(stage, (dt, now) => {
    let moving = stepS(sw, dt);
    drawStar(sw.x);
    sweets.forEach((s) => { drawSweet(s, sw.x, tval(s.e, now)); if (!tdone(s.e, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function pull(a) {
    over = a !== null;
    sw.t = over ? a : REST;
    const n = over ? clamp(Math.round((Math.abs(a) / maxA) * NS), 1, NS) : 2, now = performance.now();
    sweets.forEach((s) => {
      tset(s.e, s.j < n ? 1 : 0, now, Math.abs(s.j - spilled) * 45);
      s.el.setAttribute("class", !over && s.j === 0 ? "dot" : s.j < n ? "dot m" : "dot off");
    });
    spilled = n;
    face.classList.toggle("hi", over);
    read.textContent = over ? String(n).padStart(2, "0") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], ZA - L), u = x * EV[0] + y * EV[1];
      pull(Math.hypot(x, y) > 80 ? null : clamp(u / 40, -1, 1) * maxA);
    },
    leave: () => pull(null),
  }));
  bag.add(() => svg.replaceChildren());
  pull(null);
  return { set: (v) => { maxA = rad(v); }, destroy: bag.dispose };
}

hairline({
  name: "pinata",
  means: "A star pinata on a rope: it swings toward the pointer, farther the farther out, and sweets spill to the ground.",
  rules: [1, 2, 5, 8],
  range: [15, 30, 40],
  tour: [[267, 121], [307, 112], [93, 162], null],
  mount,
});
