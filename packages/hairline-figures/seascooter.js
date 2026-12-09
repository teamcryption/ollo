/**
 * Sea scooter: a diver propulsion vehicle, a torpedo body with a carry handle
 * on its back and a shrouded propeller at its tail, the shroud's mouth toward
 * the viewer. The nearer the pointer, the further the three blades turn, on a
 * spring. At rest the shroud's rim is bright; when the pointer comes, the
 * blades take the bright. The slider is the top speed.
 *
 * The pattern: one continuous value, the pointer's screen distance from the
 * shroud's rest centre (aeolipile's spin).
 */
const {
  Cam, clamp, fit, hull, open, poly, spring, stepS, proj,
  disposer, mk, pointer, register,
} = HL;

const ZC = 0, RS = 13, XT = 26, REST = 0.4;

function mount({ stage, svg, read }, value) {
  let top = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 4.2);
  const P = (() => { fit(C, [[-36, -RS, -RS], [XT, RS, RS], [XT, -RS, -RS], [-36, RS, RS], [-10, 0, 20]], 200, 166); return proj(C); })();
  const g = mk("g", {}, svg);
  // a ring across the body's axis (x), at x, of radius r
  const ring = (x, r, n = 32, a0 = 0) => Array.from({ length: n }, (_, i) => { const t = a0 + (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const handle = [];
  for (let i = 0; i <= 12; i++) { const f = i / 12; handle.push(P(-16 + f * 20, 0, ZC + 9 + 9 * Math.sin(f * Math.PI))); }
  mk("path", { class: "nf sil", d: open(handle) }, g);
  mk("path", { class: "sil", d: poly(hull([...ring(-36, 2), ...ring(-32, 6.5), ...ring(-26, 9.5), ...ring(16, 9.5)])) }, g);
  mk("path", { class: "nf lo", d: open(ring(-24, 9.5, 32).slice(24).concat(ring(-24, 9.5, 32).slice(0, 9))) }, g);
  const shroud = mk("path", { class: "sil hi", d: poly(hull([...ring(12, RS), ...ring(XT, RS)])) }, g);
  mk("path", { class: "lo", d: poly(ring(XT, RS - 1.6, 48)) }, g);
  mk("path", { class: "nf lo", d: poly(ring(XT - 3, RS - 3, 48)) }, g);
  const blades = mk("path", { class: "nf" }, g);
  mk("path", { class: "", d: poly(ring(XT - 2, 2.6, 16)) }, g);

  const sp = spring(REST);
  let drawn = NaN;
  function draw(a) {
    const r = Math.round(a * 1000) / 1000;
    if (r === drawn) return;
    drawn = r;
    let d = "";
    for (let k = 0; k < 3; k++) {
      const b = r + (k / 3) * Math.PI * 2, pts = [];
      for (let i = 0; i <= 6; i++) { const f = i / 6, w = 0.12 + 0.28 * Math.sin(f * Math.PI * 0.9); pts.push([3 + f * 6.5, b - w]); }
      for (let i = 6; i >= 0; i--) { const f = i / 6; pts.push([3 + f * 6.5, b + 0.12 * (1 - f) + 0.05]); }
      d += poly(pts.map(([rr, t]) => P(XT - 2, rr * Math.cos(t), ZC + rr * Math.sin(t))));
    }
    blades.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const [cx, cy] = P(XT, 0, ZC);
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * 4 * Math.PI;
    shroud.classList.toggle("hi", p < 0);
    blades.classList.toggle("hi", p >= 0);
    read.textContent = p < 0 ? "rest" : Math.round(p * top / 50) * 50 + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const d = Math.hypot(sx - cx, sy - cy); set(d > 180 ? -1 : clamp(1 - (d - 20) / 150, 0, 1)); },
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  set(-1);
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "seascooter",
  means: "A sea scooter: its shrouded propeller turns further and faster as the pointer comes near the tail.",
  rules: [1, 3, 5, 8],
  range: [1000, 2000, 3000],
  tour: [[292, 215], [200, 170], [330, 260], null],
  mount,
});
