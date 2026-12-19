/**
 * Pet dryer: a stand dryer, a rounded motor box with a dial on top and a
 * ribbed hose rising to a swivel nozzle. The nozzle swings round to blow
 * toward the pointer, following on a spring, and a dashed stream leaves its
 * mouth. At rest the nozzle points front-right and the dial is bright. The
 * slider is how far the nozzle tips down.
 *
 * The pattern: a continuous aim (spotlights), the hit on the floor plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = [-6, -2, 62], REST = [20, 30], NL = 30, AIR = 16;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function tube(P, a, b, r0, r1, n = 24) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  return [ring(a, r0), ring(b, r1)];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pitch = value;
  const C = Cam(45, 0.5, 3.2);
  const ext = [[-20, -16, 0], [20, 16, 0], [20, -16, 0], [-20, 16, 0]];
  for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; ext.push([H[0] + 50 * Math.cos(t), H[1] + 50 * Math.sin(t), H[2] - 10]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-20, -16, 20, 16, 7, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 32));
  const dial = solid(g);
  put(dial, prism(P, front, disc(10, 7, 4.5), disc(10, 7, 3), 32, 35));
  // the hose: ribbed, rising from the box to the swivel
  const [ha, hb] = tube(P, [H[0], H[1], 32], [H[0], H[1], H[2]], 4, 4);
  mk("path", { d: poly(hull(ha.concat(hb))), class: "sil" }, g);
  for (let k = 1; k < 6; k++) { const z = 32 + k * 5; mk("path", { d: poly(tube(P, [H[0], H[1], z], [H[0], H[1], z + 1], 4, 4)[0]), class: "nf lo" }, g); }
  const stream = mk("path", { class: "nf dash" }, g);
  const nz = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf" }, g);
  const tx = spring(H[0] + REST[0]), ty = spring(H[1] + REST[1]);
  let last = "";

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2) + "," + pitch;
    if (key === last) return;
    last = key;
    const hx = tx.x - H[0], hy = ty.x - H[1], hn = Math.hypot(hx, hy) || 1;
    const dn = Math.sin((pitch * Math.PI) / 180), cs = Math.cos((pitch * Math.PI) / 180);
    const e = [(cs * hx) / hn, (cs * hy) / hn, -dn];
    const end = [0, 1, 2].map((j) => H[j] + e[j] * NL), far = [0, 1, 2].map((j) => end[j] + e[j] * AIR);
    const [a, b] = tube(P, H, end, 5.5, 3.5);
    nz.setAttribute("d", poly(hull(a.concat(b))));
    mouth.setAttribute("d", poly(b));
    stream.setAttribute("d", seg(P(...end), P(...far)));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p, r = 0) {
    const on = !!p;
    const [x, y] = p ?? [H[0] + REST[0], H[1] + REST[1]];
    tx.t = x; ty.t = y;
    nz.classList.toggle("hi", on);
    dial.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(lerp(42, 14, clamp(r / 100, 0, 1))) + " m/s" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), dx = x - H[0], dy = y - H[1], r = Math.hypot(dx, dy);
      if (r > 120) return aim(null);
      const k = 30 / (r || 1);
      aim([H[0] + dx * k, H[1] + dy * k], r);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pitch = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "petdryer",
  means: "A pet stand dryer: its swivel nozzle swings round on a ribbed hose to blow toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 12, 30],
  tour: [[60, 255], [330, 250], [200, 300], null],
  mount,
});
