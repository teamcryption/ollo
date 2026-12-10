/**
 * Malaise trap: a tent of mesh standing on two poles, a low one and a tall
 * one, its ridge rising to a collecting head, a round bottle on the tall
 * pole, with guy lines pegged out behind. The pointer is the breeze: the mesh
 * panel billows toward it, fullest at its x, and the collecting head tilts to
 * it, both on springs. The read-out counts insects in the head. At rest the
 * panel sags a little and the head is bright. The slider is how far it gives.
 *
 * The pattern: a continuous billow and tilt on springs; the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, open, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -42, X1 = 42, Z0 = 40, Z1 = 64, HEM = 5, NU = 16, HL_ = 15, HR = 5.5;
const V = [0.612, 0.612, 0.5];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const topZ = (x) => Z0 + ((x - X0) / (X1 - X0)) * (Z1 - Z0);

function tube(P, a, b, r, n = 24) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  const ra = ring(a), rb = ring(b), face = e[0] * V[0] + e[1] * V[1] + e[2] * V[2] > 0 ? rb : ra;
  return { sil: poly(hull(ra.concat(rb))), end: poly(face) };
}

function mount({ stage, svg, read }, value) {
  let give = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[X0 - 6, -30, 0], [X1 + 6, 30, 0], [X0 - 6, 30, 0], [X1 + 6, -30, 0], [X0, 0, Z0], [X1 + 10, 0, Z1 + 20], [X1, -10, Z1 + 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // guy lines out behind, pegged with dim dots
  for (const [x, z] of [[X0, Z0], [X1, Z1]]) {
    mk("path", { class: "nf dash", d: seg(P(x, 0, z), P(x, -28, 0)) }, g);
    mk("circle", { class: "dot off", r: 1.3, cx: P(x, -28, 0)[0], cy: P(x, -28, 0)[1] }, g);
  }
  put(solid(g), prism(P, front, disc(X0, 0, 1.6), null, 0, Z0));
  const panel = mk("path", { class: "sil" }, g), mesh = mk("path", { class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(X1, 0, 1.6), null, 0, Z1));
  const head = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g);
  const amp = spring(5), px = spring(-6), hx = spring(0.3), hy = spring(0.35);
  let key = "", over = null;

  function draw() {
    const k = [amp, px, hx, hy].map((s) => s.x.toFixed(2)).join();
    if (k === key) return;
    key = k;
    const bil = (x, z) => {
      const u = (x - X0) / (X1 - X0), w = Math.sin(Math.PI * u) * (0.35 + 0.65 * Math.exp(-(((x - px.x) / 26) ** 2)));
      return amp.x * w * (1 - (z - HEM) / (topZ(x) - HEM)) ** 0.7;
    };
    const top = [], hem = [], lines = [];
    for (let i = 0; i <= NU; i++) {
      const x = X0 + ((X1 - X0) * i) / NU;
      top.push(P(x, 0, topZ(x)));
      hem.push(P(x, bil(x, HEM), HEM));
      if (i % 2 === 0 && i > 0 && i < NU) {
        const pts = [];
        for (let j = 0; j <= 6; j++) { const z = topZ(x) - ((topZ(x) - HEM) * j) / 6; pts.push(P(x, bil(x, z), z)); }
        lines.push(open(pts));
      }
    }
    panel.setAttribute("d", poly(top.concat(hem.reverse())));
    mesh.setAttribute("d", lines.join(""));
    const n = Math.hypot(hx.x, hy.x, 1), b = [X1, 0, Z1], e = [X1 + (hx.x / n) * HL_, (hy.x / n) * HL_, Z1 + HL_ / n];
    const t = tube(P, b, e, HR);
    head.setAttribute("d", t.sil); cap.setAttribute("d", t.end);
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of [amp, px, hx, hy]) if (stepS(s, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let cnt = 0;
    if (over) {
      const [x, y] = over;
      amp.t = clamp(y * 0.5, -14, 14) * give; px.t = clamp(x, X0 + 10, X1 - 10);
      const dx = x - X1, dy = y, d = Math.hypot(dx, dy) || 1;
      hx.t = (dx / d) * 0.7 * give; hy.t = (dy / d) * 0.7 * give;
      cnt = 3 + Math.round(Math.abs(amp.t) * 1.6);
    } else { amp.t = 5; px.t = -6; hx.t = 0.3; hy.t = 0.35; }
    panel.classList.toggle("hi", !!over);
    head.classList.toggle("hi", !over);
    read.textContent = over ? `${cnt} ins` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > X1 + 24 || Math.abs(y) > 50 || Math.abs(y) < 3 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { give = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "malaisetrap",
  means: "A Malaise trap: the mesh panel billows toward the pointer and the collecting head tilts to it; the read-out counts the catch.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[152, 231], [234, 281], [166, 133], null],
  mount,
});
