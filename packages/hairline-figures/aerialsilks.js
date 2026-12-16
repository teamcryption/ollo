/**
 * Aerial silks: a free-standing rig, three legs meeting at a rigging block,
 * a long doubled fabric falling from it to a round crash mat. The pointer is
 * the climber's turn: across the rig it wraps the two tails round each other,
 * one wrap at a time, on a spring. At rest the tails hang with one loose wrap
 * and the fabric is bright. The slider is how quickly it answers (a stiffer or
 * softer spring).
 *
 * The pattern: a continuous aim on one moving part; the hit is a fixed screen band.
 */
const {
  Cam, fit, proj, facing, prism, rings, circ, poly, open, hull, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 118, RF = 52, MAX = 4, REST = 1, FEET = [225, -18, 108], NSEG = 72;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  const feet = FEET.map((d) => [RF * Math.cos((d * Math.PI) / 180), RF * Math.sin((d * Math.PI) / 180), 0]);
  const box = [...feet, [0, 0, H + 6], [26, 26, 0], [-26, -26, 0]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const tube = (A, B, r, n = 16) => {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), e = d.map((v) => v / l);
    let u = Math.abs(e[2]) < 0.9 ? [e[1], -e[0], 0] : [1, 0, 0];
    const ul = Math.hypot(...u); u = u.map((v) => v / ul);
    const w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
    for (const Q of [A, B]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; pts.push(P(Q[0] + c * u[0] + s * w[0], Q[1] + c * u[1] + s * w[1], Q[2] + c * u[2] + s * w[2])); }
    return poly(hull(pts));
  };
  const leg = (f) => mk("path", { class: "sil", d: tube(f, [0, 0, H], 1.7) }, g);
  leg(feet[0]);
  put(solid(g), prism(P, front, circ(26, 64), circ(23.5, 64), 0, 3));
  const fab = mk("path", { class: "nf sil" }, g);
  leg(feet[1]); leg(feet[2]);
  const [br, bi] = rings(-4, -4, 4, 4, 2, 1);
  put(solid(g), prism(P, front, br, bi, H - 2, H + 5));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    let d = "";
    for (const i of [0, 1]) for (const off of [-1.3, 1.3]) {
      const pts = [];
      for (let k = 0; k <= NSEG; k++) {
        const s = k / NSEG, z = H - 3 - s * (H - 8), rho = 7 * Math.min(1, s * 3.5) + 1;
        const f = i * Math.PI + sp.x * Math.PI * 2 * s + 0.6;
        pts.push(P(rho * Math.cos(f) + off * 0.7, rho * Math.sin(f) - off * 0.7, z));
      }
      d += open(pts);
    }
    fab.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const pts = box.map((q) => P(...q)), bx0 = Math.min(...pts.map((p) => p[0])), bx1 = Math.max(...pts.map((p) => p[0]));
  const by0 = Math.min(...pts.map((p) => p[1])) - 10, by1 = Math.max(...pts.map((p) => p[1])) + 10;
  function set(f) {
    const n = f == null ? REST : f * MAX;
    sp.t = n;
    fab.classList.add("hi");
    read.textContent = f == null ? "rest" : "×" + Math.round(n);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => (x < bx0 - 10 || x > bx1 + 10 || y < by0 || y > by1 ? set(null) : set(clamp((x - bx0 - 20) / (bx1 - bx0 - 40), 0, 1))),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "aerialsilks",
  means: "An aerial silks rig: across it the pointer wraps the two fabric tails round each other, one wrap at a time.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[145, 200], [200, 190], [255, 183], null],
  mount,
});
