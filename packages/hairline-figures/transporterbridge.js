/**
 * Transporter bridge: two tall towers on their quays carry a high girder,
 * and a gondola platform hangs from a trolley on cables, just above the
 * water. The pointer's place along the bridge is where the gondola goes: it
 * runs across under the girder on a spring. At rest it waits a third of the
 * way over, bright. The slider is how far it reaches toward the pointer.
 *
 * The pattern: one part following the pointer along a line; the hit reads
 * the pointer's screen x only, against the fixed span.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 112, TW = 10, TH = 80, GH = 10, YC = 12, QZ = 8, SMIN = 22, SMAX = L - 26, REST = 38;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-TW - 10, -8, 0], [L + TW + 10, 32, 0], [-TW - 10, 32, 0], [L + TW + 10, -8, 0], [-TW - 2, 3, TH + GH + 3], [L + TW + 2, 21, TH + GH + 3]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s) => { const [ring, inner] = rings(x0, y0, x1, y1, r, b); s = s || solid(g); put(s, prism(P, front, ring, inner, z0, z1)); return s; };

  // back to front: far quay and tower, near quay, gondola, cables, near tower, girder, trolley
  box(-TW - 10, -8, 6, 32, 3, 1.4, 0, QZ);
  box(-TW, 0, 0, 24, 2, 1, QZ, TH);
  box(L - 6, -8, L + TW + 10, 32, 3, 1.4, 0, QZ);
  const deck = solid(g), cabin = solid(g);
  deck.sil.classList.add("hi");
  const cab = mk("path", { class: "nf lo" }, g);
  box(L, 0, L + TW, 24, 2, 1, QZ, TH);
  box(-TW - 2, 3, L + TW + 2, 21, 2, 1, TH, TH + GH);
  let t = "";
  const n = 14, dx = (L + 2 * TW) / n;
  for (let i = 0; i < n; i++) {
    const x = -TW + i * dx;
    t += seg(P(x, 21, i % 2 ? TH + 1.5 : TH + GH - 1.5), P(x + dx, 21, i % 2 ? TH + GH - 1.5 : TH + 1.5));
  }
  mk("path", { class: "nf lo", d: t }, g);
  const trolley = solid(g);

  const pos = spring(REST);
  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    box(s - 10, -4, s + 10, 28, 2, 1, QZ - 3, QZ, deck);
    box(s - 5, -2, s + 5, 5, 1.5, 0.8, QZ, QZ + 8, cabin);
    let c = "";
    for (const [ax, ay, bx, by] of [[-5, 8, -10, -4], [5, 8, 10, -4], [-5, 16, -10, 28], [5, 16, 10, 28], [0, 16, 0, 28]]) c += seg(P(s + ax, ay, TH), P(s + bx, by, QZ));
    cab.setAttribute("d", c);
    box(s - 7, 6, s + 7, 18, 1.5, 0.8, TH + GH, TH + GH + 3, trolley);
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);

  function rest() { pos.t = REST; read.textContent = "rest"; B.wake(); }
  // the hit: x - y is fixed by the screen x alone, so the span never moves under the pointer
  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, 0), s = wx - wy + YC;
    if (s < -TW - 10 || s > L + TW + 10 || sy < P(s, YC, TH + GH + 10)[1] || sy > P(s, YC, 0)[1] + 30) return rest();
    pos.t = REST + (clamp(s, SMIN, SMAX) - REST) * reach;
    read.textContent = Math.round(pos.t * 1.5) + " m";
    B.wake();
  }
  rest();
  bag.add(pointer(stage, { move, leave: rest }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "transporterbridge",
  means: "A transporter bridge: the gondola hanging from the high girder runs across the water to where the pointer is along the span.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[180, 206], [230, 231], [205, 218], null],
  mount,
});
