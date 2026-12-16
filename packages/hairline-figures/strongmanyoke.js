/**
 * Strongman yoke: an H frame of two uprights on long feet, joined at the top
 * by a round crossbar, with a plate on a peg outside each upright, standing
 * on a mat. The pointer's height lifts the whole loaded yoke off the floor on
 * a spring. At rest it hovers just off the mat, the crossbar bright. The
 * slider is the reach of the lift.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y = 34, H = 74, PR = 15, REST = 4;
const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
function axis(a, b) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d), e = d.map((x) => x / L);
  let u = cr(e, Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); const n = Math.hypot(...u); u = u.map((x) => x / n);
  return { e, u, v: cr(e, u) };
}
const ring3 = (P, c, f, r, n = 24) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * Math.PI * 2, a = r * Math.cos(t), b = r * Math.sin(t);
  return P(c[0] + a * f.u[0] + b * f.v[0], c[1] + a * f.u[1] + b * f.v[1], c[2] + a * f.u[2] + b * f.v[2]);
});
const tube = (P, a, b, r, n = 24) => { const f = axis(a, b); return poly(hull(ring3(P, a, f, r, n).concat(ring3(P, b, f, r, n)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-34, -Y - 16, -3], [34, Y + 16, -3], [34, -Y - 16, -3], [-34, Y + 16, -3], [0, -Y, H + 44], [0, Y, H + 44]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [a, i] = rings(-34, -Y - 16, 34, Y + 16, 6, 2); put(solid(g), prism(P, front, a, i, -3, 0)); }

  // per side, far (s = -1) to near: far side plate outermost first, near side plate last
  const side = (s) => {
    const o = { s, foot: solid(g), post: solid(g) };
    o.plate = mk("path", { class: "sil" }, g); o.hub = mk("path", { class: "nf lo" }, g); o.peg = mk("path", { class: "sil" }, g);
    if (s > 0) { g.appendChild(o.plate); g.appendChild(o.hub); g.appendChild(o.peg); }
    else { g.insertBefore(o.peg, o.foot.g); g.insertBefore(o.plate, o.peg); g.insertBefore(o.hub, o.peg); }
    return o;
  };
  const far = side(-1);
  const bar = mk("path", { class: "sil" }, g);
  const near = side(1);

  const lift = spring(REST);
  let last = NaN;
  function draw() {
    const L = lift.x;
    if (Math.abs(L - last) < 0.005) return;
    last = L;
    for (const o of [far, near]) {
      const yc = o.s * Y;
      let [a, i] = rings(-26, yc - 3, 26, yc + 3, 2.5, 1); put(o.foot, prism(P, front, a, i, L, L + 6));
      [a, i] = rings(-3.5, yc - 3, 3.5, yc + 3, 2.4, 0.9); put(o.post, prism(P, front, a, i, L + 6, L + H));
      const z = L + PR, y0 = o.s * (Y + 4), y1 = o.s * (Y + 10);
      o.plate.setAttribute("d", tube(P, [0, y0, z], [0, y1, z], PR, 40));
      const f = axis([0, y0, z], [0, y1, z]);
      o.hub.setAttribute("d", poly(ring3(P, [0, o.s > 0 ? y1 : y0, z], f, 4.5, 20)));
      o.peg.setAttribute("d", tube(P, [0, o.s * (Y + 3), z], [0, o.s * (Y + 15), z], 2, 16));
    }
    bar.setAttribute("d", tube(P, [0, -Y - 6, L + H - 4], [0, Y + 6, L + H - 4], 3.4, 24));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);
  bar.classList.add("hi");

  const top = P(0, 0, H + 40)[1], base = P(0, 0, H)[1] + 60;
  function move([, sy]) {
    const f = clamp((base - sy) / (base - top), 0, 1);
    lift.t = REST + f * reach;
    read.textContent = Math.round(lift.t) + " cm";
    B.wake();
  }
  function leave() { lift.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "strongmanyoke",
  means: "A loaded strongman yoke on a mat: the pointer's height lifts the whole frame and its plates off the floor.",
  rules: [3, 5, 6, 8],
  range: [10, 30, 40],
  tour: [[200, 128], [200, 60], [146, 261], null],
  mount,
});
