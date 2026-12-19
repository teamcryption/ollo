/**
 * Spray dryer: a lab spray dryer, a glass drying chamber with a conical
 * foot standing on its cabinet, a lid and the atomizer's motor on top, and
 * inside, under the lid, the vaned atomizer wheel throwing a spray cone.
 * The pointer's place across the dryer is the wheel's speed: the vanes turn
 * on a spring and the bright spray cone widens and flattens as it speeds
 * up. At rest it turns slowly, a narrow cone. The slider is how wide the
 * cone can open.
 *
 * The pattern: a continuous value on a spring, read from a fixed band.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RC = 28, ZB = 20, ZK = 50, ZT = 104, ZW = 82, REST = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-38, -38, 0], [38, 38, 0], [38, -38, 0], [-38, 38, 0], [0, 0, 132], [-32, 32, 110], [32, -32, 110]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = (r, z, n = 40, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return P(r * Math.cos(a), r * Math.sin(a), z); });
  const cyl = (r, z0, z1, b) => { const [a, i] = rings(-r, -r, r, r, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  const [c0, c1] = rings(-38, -38, 38, 38, 9, 2);
  const cab = solid(g);
  put(cab, prism(P, front, c0, c1, 0, ZB));
  mk("path", { class: "nf lo", d: seg(P(-26, 38, 14), P(-8, 38, 14)) + poly(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return P(38, 22 + 4 * Math.cos(a), 10 + 4 * Math.sin(a)); })) }, cab.g);
  cyl(6, ZB, ZB + 3, 1);
  // inside the glass: the spray cone, then the wheel and its shaft
  const spray = mk("path", { class: "nf hi" }, g);
  mk("path", { class: "nf lo", d: seg(P(0, 0, ZW + 3), P(0, 0, ZT)) }, g);
  const wheel = solid(g), vanes = mk("path", { class: "nf lo" }, g);
  const [w0, w1] = rings(-8, -8, 8, 8, 8, 1);
  put(wheel, prism(P, front, w0, w1, ZW - 3, ZW));
  // the glass: no fill, so the wheel shows through it
  mk("path", { class: "nf sil", d: poly(hull(ring(5, ZB + 3).concat(ring(RC, ZK), ring(RC, ZT)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(RC, ZK)) }, g);
  cyl(RC + 4, ZT, ZT + 6, 1.5);
  cyl(12, ZT + 6, ZT + 24, 1.2);
  cyl(7, ZT + 24, ZT + 28, 1);
  const s = spring(REST);
  let last = NaN;

  function draw() {
    const v = Math.round(s.x * 400) / 400;
    if (v === last) return;
    last = v;
    const w = lerp(7, 12 + 15 * reach, v), L = lerp(44, 6, v);
    spray.setAttribute("d", poly(hull(ring(7.5, ZW - 2, 24).concat(ring(w, ZW - 2 - L, 40)))));
    const rot = v * Math.PI * 3;
    let d = "";
    for (let k = 0; k < 6; k++) { const a = rot + (k / 6) * Math.PI * 2; d += seg(P(2.5 * Math.cos(a), 2.5 * Math.sin(a), ZW), P(6.5 * Math.cos(a + 0.4), 6.5 * Math.sin(a + 0.4), ZW)); }
    vanes.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    s.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(lerp(8, 30, v)) + "k rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZK);
      if (Math.abs(x) > 70 || Math.abs(y) > 70 || sy < 10 || sy > 310) aim(null);
      else aim(Math.round(clamp((x - y + 50) / 100, 0, 1) * 40) / 40);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "spraydryer",
  means: "A lab spray dryer: the atomizer wheel speeds up toward the pointer and its spray cone widens inside the glass chamber.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[150, 170], [200, 170], [262, 163], null],
  mount,
});
