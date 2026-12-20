/**
 * Sunflower field: twenty tall sunflowers in a block, a windpump standing
 * behind them. The pointer is the sun: every head turns on its stem to face
 * it, looking up when it is close, and the nearest head is bright. At rest
 * the field looks one way, each head a little off. The slider is how quickly
 * the heads follow.
 *
 * The pattern: a continuous aim (terrain's spring, on each head's normal);
 * the hit is on the plane the heads stand at, which never moves.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NX = 5, NY = 4, PITCH = 21, R = 10, HZ = 27, FAV = 13;
const V = [0.612, 0.612, 0.5], MX = -15, MY = -8, MZ = 66, WR = 19;
const wob = (k, m) => ((k * 7 + m * 5) % 11) / 10 - 0.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.98), X1 = (NX - 1) * PITCH, Y1 = (NY - 1) * PITCH;
  fit(C, [[-30, 0, 0], [0, -24, 0], [X1 + 12, 0, 0], [0, Y1 + 14, 0], [X1 + 8, Y1 + 10, -5], [MX, MY, MZ + WR + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const sr = rrect(-30, -25, X1 + 14, Y1 + 15, 24, 14), si = rrect(-28, -23, X1 + 12, Y1 + 13, 22, 14);
  put(solid(g), prism(P, front, sr, si, -5, 0));

  // the windpump: four splayed legs, braces, a tail vane and a many-bladed wheel
  const leg = (i, t) => { const s = 9 * (1 - t) + 1.4 * t, [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return P(MX + a * s, MY + b * s, t * (MZ - 3)); };
  const brace = [];
  for (const [a, b] of [[0.12, 0.42], [0.42, 0.7], [0.7, 0.92]]) for (const i of [1, 2]) brace.push(seg(leg(i, a), leg(i + 1, b)), seg(leg(i + 1, a), leg(i, b)), seg(leg(i, a), leg(i + 1, a)));
  mk("path", { class: "nf lo", d: brace.join("") }, g);
  mk("path", { class: "nf sil", d: [0, 1, 2, 3].map((i) => seg(leg(i, 0), leg(i, 1))).join("") }, g);
  const [wx, wy] = P(MX + 3, MY + 3, MZ), S = 1.98, at = (a, r) => [wx + r * S * Math.cos(a), wy + r * S * 0.94 * Math.sin(a)];
  mk("path", { class: "sil", d: poly([[wx, wy - 2], [wx + 42, wy - 9], [wx + 60, wy - 16], [wx + 60, wy + 9], [wx + 42, wy + 2], [wx, wy + 2]]) }, g);
  mk("path", { class: "fo", d: poly(circ(WR, 40).map((q) => [wx + q.u * S, wy + q.v * S * 0.94])) }, g);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; mk("path", { d: poly([at(a - 0.06, 5), at(a - 0.17, WR), at(a + 0.17, WR), at(a + 0.06, 5)]) }, g); }
  mk("path", { class: "sil", d: poly(circ(3.4, 24).map((q) => [wx + q.u * S, wy + q.v * S])) }, g);

  const flowers = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const k = i * NY + j;
    flowers.push({ k, x: i * PITCH + 2.4 * wob(k, 1), y: j * PITCH + 2.4 * wob(k, 2), z: HZ + 7 * wob(k, 3), rx: 0.62 + 0.3 * wob(k, 4), ry: 0.3 + 0.4 * wob(k, 5) });
  }
  flowers.sort((a, b) => a.x + a.y - b.x - b.y);
  for (const f of flowers) {
    const grp = mk("g", {}, g), [a, b] = P(f.x, f.y, 0), [, t] = P(f.x, f.y, f.z), m = (b + t) / 2 + 3;
    const leaf = (s, y) => `M${a} ${y}Q${a + s * 5} ${y - 11} ${a + s * 15} ${y - 7}Q${a + s * 10} ${y + 2} ${a} ${y}Z`;
    mk("path", { d: leaf(1, m + 6) + leaf(-1, m + 10) }, grp);
    f.stem = mk("path", { class: "nf sil", d: seg([a, b], [a, t]) }, grp);
    f.head = mk("g", {}, grp);
    f.pet = mk("path", { class: "sil" }, f.head);
    f.eye = mk("path", {}, f.head);
    f.nx = spring(f.rx, { k: 100 * value, c: 18 * Math.sqrt(value) });
    f.ny = spring(f.ry, { k: 100 * value, c: 18 * Math.sqrt(value) });
    f.last = ""; f.back = false;
  }

  function draw(f) {
    const key = f.nx.x.toFixed(4) + f.ny.x.toFixed(4);
    if (key === f.last) return;
    f.last = key;
    // the head's plane: n its normal, e across it, w up it
    const nx = f.nx.x, ny = f.ny.x, h = Math.max(1e-4, Math.hypot(nx, ny)), nz = Math.sqrt(Math.max(0.04, 1 - h * h)), q = Math.hypot(h, nz);
    const n = [nx / q, ny / q, nz / q], e = [-ny / h, nx / h, 0], w = [-n[2] * e[1], n[2] * e[0], n[0] * e[1] - n[1] * e[0]];
    const on = (r, a, o) => { const c = r * Math.cos(a), s = r * Math.sin(a); return P(f.x + n[0] * o + e[0] * c + w[0] * s, f.y + n[1] * o + e[1] * c + w[1] * s, f.z + n[2] * o + w[2] * s); };
    const pet = [], eye = [];
    for (let i = 0; i < 84; i++) { const a = (i / 84) * 6.2832; pet.push(on(R * (0.7 + 0.3 * Math.abs(Math.sin(a * 6)) ** 0.8), a, 2)); }
    const back = n[0] * V[0] + n[1] * V[1] + n[2] * V[2] < 0;
    for (let i = 0; i < 28; i++) eye.push(on(R * (back ? 0.32 : 0.48), (i / 28) * 6.2832, back ? 1 : 2.6));
    f.pet.setAttribute("d", poly(pet));
    f.eye.setAttribute("d", poly(eye));
    if (back !== f.back) { f.back = back; if (back) f.head.after(f.stem); else f.stem.after(f.head); }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const f of flowers) { if (stepS(f.nx, dt)) m = true; if (stepS(f.ny, dt)) m = true; draw(f); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let near = null, bd = Infinity;
    for (const f of flowers) {
      const dx = p ? p[0] - f.x : 0, dy = p ? p[1] - f.y : 0, d = Math.hypot(dx, dy), q = Math.hypot(d, 12);
      // half toward the pointer, half toward the viewer: no head is ever edge-on
      const t = [dx / q + 0.9 * V[0], dy / q + 0.9 * V[1], 12 / q + 0.9 * V[2]], m = Math.hypot(...t);
      f.nx.t = p ? t[0] / m : f.rx;
      f.ny.t = p ? t[1] / m : f.ry;
      if (p && d < bd) { bd = d; near = f; }
    }
    for (const f of flowers) f.pet.classList.toggle("hi", p ? f === near : f.k === FAV);
    read.textContent = p ? Math.round((Math.atan2(p[1] - Y1 / 2, p[0] - X1 / 2) * 180 / Math.PI + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], HZ); aim(x < -70 || y < -70 || x > X1 + 50 || y > Y1 + 50 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null); flowers.forEach(draw);
  return { set: (v) => { for (const f of flowers) for (const s of [f.nx, f.ny]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "sunflowerfield",
  means: "Twenty sunflowers beside a windpump: every head turns to face the pointer, and the nearest one is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[102, 190], [200, 165], [295, 200], null],
  mount,
});
