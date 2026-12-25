/**
 * Lavender field: seven rows of lavender bending round a slope, behind them a
 * stone farmhouse between a round tree and a cypress. The pointer raises a
 * swell under itself: clumps near it stand tall, farther ones less, with a
 * ripple beyond. At rest a low swell waits off centre. The row under the
 * swell is bright. The slider is how high the swell stands.
 *
 * The pattern: a continuous place (terrain); the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const L = 124, ROWS = 7, PITCH = 12, Y0 = 46, CL = 11, CW = L / CL, BEND = 15;
const bend = (x) => BEND * Math.sin((Math.PI * clamp(x, 0, L)) / L);
const rowY = (k, x) => Y0 + k * PITCH + bend(x) * (0.35 + 0.65 * (k / (ROWS - 1)));
const REST = { x: 84, y: 92, a: 0.62 };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 1.72), Y1 = Y0 + ROWS * PITCH - 3;
  fit(C, [[-5, 0, 0], [L + 5, 0, 0], [-5, Y1, -5], [L + 5, Y1, -5], [L / 2 + 10, Y1 + BEND, -5], [26, 18, 52], [116, 18, 46]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const shape = (pts, cls = "", par = g) => mk("path", { class: cls, d: poly(pts.map((p) => P(...p))) }, par);

  // the ground: straight behind the house, bowed along the last row
  const edge = [];
  for (let i = 0; i <= 24; i++) { const x = -5 + ((L + 10) * i) / 24; edge.push([x, Y1 + BEND * Math.sin((Math.PI * i) / 24)]); }
  const near = [[L + 5, Y1 - 9], [L + 4.3, Y1 - 4.5], [L + 2.4, Y1 - 1], ...edge.slice(2, -2).reverse(), [-3.4, Y1 - 0.5], [-5, Y1 - 5]];
  const ring = [[-5, 4], [-3.5, 1], [0, 0], [L, 0], [L + 3.5, 1], [L + 5, 4], ...near];
  mk("path", { class: "sil", d: poly(hull([...ring.map(([x, y]) => P(x, y, 0)), ...ring.map(([x, y]) => P(x, y, -5))])) }, g);
  mk("path", { class: "nf lo", d: open([[L + 3.6, 6], ...near.slice(0, -2).map(([x, y]) => [x > L ? x - 1.4 : x, y - 1.6])].map(([x, y]) => P(x, y, 0))) }, g);

  // the round tree, the farmhouse, the cypress
  const blob = (x, y, z, prof, cls) => {
    const [px] = P(x, y, 0), pts = [];
    for (const [r, h] of prof) { const q = P(x, y, z + h); pts.push([px + r * 1.72, q[1]]); pts.unshift([px - r * 1.72, q[1]]); }
    return mk("path", { class: cls, d: poly(pts) }, g);
  };
  shape([[20, 16, 0], [21, 16, 20], [24, 18, 20], [25, 18, 0]]);
  const crown = []; for (let i = 0; i <= 20; i++) { const t = (i / 20) * Math.PI; crown.push([15 * Math.sin(t) * (1 + 0.05 * Math.cos(t * 9)), 15 - 15 * Math.cos(t)]); }
  blob(22, 17, 13, crown, "sil");
  const [hx0, hx1, hy0, hy1, hw, hr] = [46, 92, 8, 31, 17, 11], hm = (hy0 + hy1) / 2;
  const body = [[hx0, hy1, 0], [hx1, hy1, 0], [hx1, hy0, 0], [hx1, hy0, hw], [hx1, hm, hw + hr], [hx0, hm, hw + hr], [hx0, hy1, hw]];
  mk("path", { class: "sil", d: poly(hull(body.map((p) => P(...p)))) }, g);
  shape([[hx1 + 2, hm, hw + hr + 1], [hx1 + 2, hy1 + 2.5, hw - 1.5], [hx0 - 2, hy1 + 2.5, hw - 1.5], [hx0 - 2, hm, hw + hr + 1]], "sil");
  mk("path", { class: "nf", d: open([P(hx1 + 2, hm, hw + hr + 1), P(hx1 + 2, hy0 - 2, hw - 1)]) }, g);
  const tiles = []; for (const t of [0.35, 0.68]) tiles.push(seg(P(hx0, hm + (hy1 - hm) * t, hw + hr * (1 - t) + 0.6), P(hx1, hm + (hy1 - hm) * t, hw + hr * (1 - t) + 0.6)));
  mk("path", { class: "nf lo", d: tiles.join("") }, g);
  mk("path", { d: poly(hull([[56, 20], [62, 20], [62, 25], [56, 25]].flatMap(([x, y]) => [P(x, y, 24), P(x, y, 34)]))) }, g);
  const onX = (y0, y1, z0, z1) => shape([[hx1, y0, z0], [hx1, y0, z1], [hx1, y1, z1], [hx1, y1, z0]], "nf");
  onX(16, 23, 0, 12); onX(17.5, 21.5, 16.5, 21.5);
  for (const x of [52, 66, 80]) shape([[x, hy1, 6], [x, hy1, 12.5], [x + 6, hy1, 12.5], [x + 6, hy1, 6]], "nf lo");
  blob(112, 17, 0, [[1.4, 0], [1.4, 4], [5.5, 7], [6.2, 14], [5.2, 26], [3, 37], [0.6, 44]], "sil");

  const rows = [];
  for (let k = 0; k < ROWS; k++) rows.push({ k, el: mk("path", { class: "sil" }, g), st: mk("path", { class: "nf lo" }, g) });
  const sx = spring(REST.x), sy = spring(REST.y), sa = spring(REST.a);
  let last = "";
  function draw() {
    const key = [sx.x, sy.x, sa.x, high].join();
    if (key === last) return;
    last = key;
    for (const { k, el, st } of rows) {
      const top = [], foot = [], stems = [];
      for (let j = 0; j < CL; j++) {
        const cx = (j + 0.5) * CW, d = Math.hypot(cx - sx.x, rowY(k, cx) - sy.x);
        const h = 8 + sa.x * high * (Math.exp(-(d * d) / 900) + 0.16 * Math.exp(-d / 60) * (Math.cos(d / 8) - 1) * (d > 12 ? 1 : 0));
        // a clump is a fan of three flower spikes
        for (const [o, f, w] of [[-0.33, 0.84, 0.17], [0, 1, 0.17], [0.33, 0.84, 0.16]]) {
          const x = cx + o * CW, e = h * f * (0.55 + 0.45 * Math.min(1, x / 12, (L - x) / 12));
          for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; top.push(P(x + u * w * CW, rowY(k, x), e * (0.6 + 0.4 * Math.sqrt(Math.max(0, 1 - u * u))))); }
          stems.push(seg(P(cx + o * CW * 0.5, rowY(k, cx) + 2, h * 0.16), P(x, rowY(k, x), e * 0.66)));
        }
      }
      for (let i = 0; i <= 20; i++) { const x = L - 1.5 - ((L - 3) * i) / 20; foot.push(P(x, rowY(k, x) + 3, 0)); }
      el.setAttribute("d", poly([...top, ...foot]));
      st.setAttribute("d", stems.join(""));
    }
  }
  const B = register(stage, (dt) => { const m = [sx, sy, sa].map((s) => stepS(s, dt)).some(Boolean); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sx.t = p ? clamp(p[0], 4, L - 4) : REST.x;
    const x = sx.t, far = rowY(0, x), near = rowY(ROWS - 1, x);
    sy.t = p ? clamp(p[1], far, near) : REST.y;
    sa.t = p ? 1 : REST.a;
    const on = clamp(Math.round(((sy.t - far) / (near - far)) * (ROWS - 1)), 0, ROWS - 1);
    for (const q of rows) q.el.classList.toggle("hi", q.k === on);
    read.textContent = p ? "row " + (on + 1) : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(x < -20 || x > L + 20 || y < -12 || y > Y1 + BEND + 20 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null); draw();
  return { set: (v) => { high = v; draw(); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "lavenderfield",
  means: "Curving rows of lavender below a stone farmhouse: the flowers swell under the pointer, and less the farther they stand.",
  rules: [1, 3, 5, 6],
  range: [8, 17, 24],
  tour: [[153, 178], [245, 195], [165, 232], null],
  mount,
});
