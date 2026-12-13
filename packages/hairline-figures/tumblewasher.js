/**
 * Tumble washer: a bulging wooden barrel lying on its axle between two
 * A-frame legs, staves and two hoops round it, a loading hatch on its side
 * and a crank on the near end. The pointer along the barrel sets the crank:
 * the barrel turns on a spring, its staves, hatch and crank rolling round,
 * and the read-out gives the speed set. At rest the hatch faces up, bright.
 * The slider is how quickly the barrel follows.
 *
 * The pattern: a continuous turn (a spring on one angle); the hit is the
 * barrel's fixed outline, which never moves as it turns.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, rad, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const ZA = 42, L = 34, R0 = 25, REST = 30, A0 = -40, A1 = 170;
const rr = (x) => R0 - 5 * (x / L) ** 2;
const vis = (p) => 0.612 * Math.cos(p) + 0.5 * Math.sin(p);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.0, C = Cam(45, 0.5, S);
  fit(C, [[-44, -28, 0], [44, 28, 0], [44, -28, 0], [-44, 28, 0], [0, 0, ZA + R0], [56, 0, ZA + 16], [56, 0, ZA - 16]], 200, 166);
  const P = proj(C);
  const cap = (a, b, r) => { const pts = []; for (const q of [a, b]) { const [x, y] = P(...q); for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push([x + r * S * Math.cos(t), y + r * S * Math.sin(t)]); } } return poly(hull(pts)); };
  const at = (x, p, d = 0) => P(x, (rr(x) + d) * Math.cos(p), ZA + (rr(x) + d) * Math.sin(p));
  const g = mk("g", {}, svg);
  const frame = (x) => {
    mk("path", { d: cap([x, -28, 1.5], [x, 28, 1.5], 2), class: "sil" }, g);
    mk("path", { d: cap([x, -26, 2], [x, 0, ZA], 2.2) + cap([x, 26, 2], [x, 0, ZA], 2.2), class: "sil" }, g);
    mk("path", { d: cap([x * 0.8, 0, ZA], [x * 1.08, 0, ZA], 2.4), class: "sil" }, g);
  };
  frame(-42);
  // the barrel: its outline, then the near end, hoops, staves and hatch
  const sil = [];
  for (let x = -L; x <= L; x += L / 4) for (let i = 0; i < 36; i++) sil.push(at(x, (i / 36) * Math.PI * 2));
  mk("path", { d: poly(hull(sil)), class: "sil" }, g);
  const endRing = [];
  for (let i = 0; i < 48; i++) endRing.push(at(L, (i / 48) * Math.PI * 2));
  mk("path", { d: poly(endRing), class: "nf lo" }, g);
  let hoops = "";
  for (const x of [-25, 25]) { const pts = []; for (let a = -50; a <= 128; a += 6) pts.push(at(x, rad(a), 0.3)); hoops += open(pts); }
  mk("path", { d: hoops, class: "nf" }, g);
  const staves = mk("path", { class: "nf lo" }, g), hatch = mk("path", { class: "nf hi" }, g);
  frame(42);
  const crank = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = Math.round(th.x * 10) / 10;
    if (a === last) return;
    last = a;
    let d = "";
    for (let k = 0; k < 12; k++) {
      const p = rad(a + 15 + k * 30);
      if (vis(p) < 0.08) continue;
      const pts = [];
      for (let x = -L; x <= L; x += L / 6) pts.push(at(x, p, 0.2));
      d += open(pts);
    }
    staves.setAttribute("d", d);
    const p = rad(a);
    if (vis(p) > 0.3) {
      const pts = [];
      for (let x = -12; x <= 12; x += 4) pts.push(at(x, p - 0.3, 0.4));
      for (let s = -0.3; s <= 0.3; s += 0.1) pts.push(at(12, p + s, 0.4));
      for (let x = 12; x >= -12; x -= 4) pts.push(at(x, p + 0.3, 0.4));
      for (let s = 0.3; s >= -0.3; s -= 0.1) pts.push(at(-12, p + s, 0.4));
      hatch.setAttribute("d", poly(pts));

    } else hatch.setAttribute("d", "");
    const end = [50, 15 * Math.cos(p + Math.PI), ZA + 15 * Math.sin(p + Math.PI)];
    crank.setAttribute("d", cap([48, 0, ZA], end, 2));
    knob.setAttribute("d", cap(end, [end[0] + 8, end[1], end[2]], 2.6));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = hull(sil), x0 = Math.min(...box.map((q) => q[0])), x1 = Math.max(...box.map((q) => q[0]));
  const y0 = Math.min(...box.map((q) => q[1])), y1 = Math.max(...box.map((q) => q[1]));
  function retarget(p) {
    let f = -1;
    if (p && p[0] > x0 - 8 && p[0] < x1 + 8 && p[1] > y0 - 8 && p[1] < y1 + 8) f = clamp((p[0] - x0) / (x1 - x0), 0, 1);
    th.t = f < 0 ? REST : lerp(A0, A1, f);
    read.textContent = f < 0 ? "rest" : Math.round(lerp(10, 60, f)) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tumblewasher",
  means: "A barrel washer on its stand: the pointer along the barrel sets the crank, and the barrel rolls round with its hatch.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[152, 70], [214, 95], [248, 115], null],
  mount,
});
