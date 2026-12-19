/**
 * Pier: a long boarded deck on piles over the water, with an arcaded
 * pavilion under a hipped roof at its near end and a small wheel of eight
 * cabins standing at its far one. The pointer's place along the pier turns
 * the wheel on a spring, the cabins hanging level as they go round; the one
 * bright cabin shows how far. The slider is how far it turns.
 *
 * The pattern: one continuous value from the pointer (spring).
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 150, D = 40, Z = 15, DK = 4, TOP = Z + DK, R = 33, CX = 42, CZ = TOP + R + 9, CY = 20, HW = 4, NP = 8, REST = 0.22;
const disc = (x, y, r, n = 18) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[-8, D + 10, -3], [L + 8, -10, -3], [L + 8, D + 10, -3], [CX, CY, CZ + R + 4], [-8, -10, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);

  // the water, its ripples, and the piles standing in it
  box(-8, -10, L + 8, D + 10, -3, 0, 8, 1.8);
  let rip = "";
  for (const [x, y, w] of [[6, 46, 16], [40, 45, 20], [84, 46, 14], [118, 45, 18], [153, 6, 0], [154, 24, 0]]) {
    const o = [];
    for (let i = 0; i <= 12; i++) { const s = 0.8 * Math.sin((i / 12) * Math.PI * 4); o.push(w ? P(x + (w * i) / 12, y + s, 0) : P(x + s, y + i, 0)); }
    rip += open(o);
  }
  line(rip);
  for (const y of [6, D - 4]) for (let x = 6; x < L; x += 23) put(solid(g), prism(P, front, disc(x, y, 2.2), null, 0, Z));
  let br = "";
  for (let x = 6; x < L - 23; x += 46) br += seg(P(x + 2, D - 2, 2), P(x + 21, D - 2, Z - 1));
  line(br);
  box(0, 0, L, D, Z, TOP, 1.6, 1.2);
  let bd = "";
  for (let x = 10; x < L - 4; x += 10) bd += seg(P(x, 1.4, TOP), P(x, D - 1.4, TOP));
  line(bd);

  // the wheel: far frame, far rim, cabins, near rim, near frame
  const loop = (y, r) => { const o = []; for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2; o.push(P(CX + r * Math.cos(a), y, CZ + r * Math.sin(a))); } return poly(o); };
  const frame = (y) => open([P(CX - 21, y, TOP), P(CX, y, CZ), P(CX + 21, y, TOP)]);
  box(CX - 27, 5, CX + 27, D - 5, TOP, TOP + 2.4, 2, 1.2);
  line(frame(CY - HW - 4), "nf");
  line(loop(CY - HW, R));
  const farSp = line(""), cabs = [], hang = line("");
  for (let k = 0; k < NP; k++) cabs.push(solid(g));
  cabs[0].sil.classList.add("hi");
  line(loop(CY + HW, R), "nf sil"); line(loop(CY + HW, R - 5), "nf");
  const nearSp = line("", "nf");
  line(frame(CY + HW + 4), "nf sil");
  const hub = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; hub.push(P(CX + 3.6 * Math.cos(a), CY + HW + 5, CZ + 3.6 * Math.sin(a))); }
  line(poly(hub), "sil");

  // the pavilion: an arcade on both open sides, a hipped roof with its eaves, a lantern on top
  const X0 = 98, X1 = 142, Y0 = 5, Y1 = 35, E = TOP + 17;
  box(X0, Y0, X1, Y1, TOP, E, 1.2, 1);
  const arch = (at, a, b) => { const c = (a + b) / 2, r = (b - a) / 2, o = [at(a, TOP + 0.5)]; for (let i = 0; i <= 10; i++) { const t = Math.PI * (1 - i / 10); o.push(at(c + r * Math.cos(t), TOP + 9 + r * Math.sin(t))); } o.push(at(b, TOP + 0.5)); return poly(o); };
  let ar = "";
  for (let i = 0; i < 4; i++) ar += arch((u, z) => P(u, Y1, z), X0 + 3 + i * 10, X0 + 11 + i * 10);
  for (let i = 0; i < 3; i++) ar += arch((u, z) => P(X1, u, z), Y0 + 2 + i * 9.3, Y0 + 9.4 + i * 9.3);
  line(ar, "");
  const roof = (x0, y0, x1, y1, z0, h, ix, iy, r) => {
    const foot = rrect(x0, y0, x1, y1, r, 4), top = rrect(x0 + ix, y0 + iy, x1 - ix, y1 - iy, 0.8, 4), s = solid(g);
    put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, foot, z0 + 1.6), ringAt(P, top, z0 + h)))), crease: open(ringAt(P, run(foot, front), z0 + 1.6)) + seg(P(x1 - 0.6, y1 - 0.6, z0 + 1.6), P(x1 - ix, y1 - iy, z0 + h)) });
  };
  roof(X0 - 4, Y0 - 4, X1 + 4, Y1 + 4, E, 15, 18, 15, 2);
  box(114, 14, 126, 26, E + 13, E + 21, 1, 0.8);
  roof(112, 12, 128, 28, E + 21, 10, 7.4, 7.4, 1);
  // the railing along the open side
  let rl = seg(P(2, D - 1, TOP + 7), P(90, D - 1, TOP + 7));
  for (let x = 2; x <= 90; x += 11) rl += seg(P(x, D - 1, TOP), P(x, D - 1, TOP + 7));
  line(rl, "nf");

  const sp = spring(REST);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    let f = "", n = "", h = "";
    for (let k = 0; k < NP; k++) {
      const a = t + (k / NP) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = CX + R * c, z = CZ + R * s;
      f += seg(P(CX, CY - HW, CZ), P(x, CY - HW, z));
      n += seg(P(CX + 4 * c, CY + HW, CZ + 4 * s), P(x, CY + HW, z));
      h += seg(P(x, CY - HW, z), P(x, CY + HW, z));
      const [r, i] = rings(x - 4.6, CY - 3.6, x + 4.6, CY + 3.6, 3, 1);
      put(cabs[k], prism(P, front, r, i, z - 8, z - 0.5));
    }
    farSp.setAttribute("d", f); nearSp.setAttribute("d", n); hang.setAttribute("d", h);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function move([sx]) {
    const u = clamp((sx - 60) / 280, 0, 1) * Math.PI * 2 * reach;
    sp.t = REST - u;
    read.textContent = Math.round((u * 180) / Math.PI) + "°";
    B.wake();
  }
  const leave = () => { sp.t = REST; read.textContent = "rest"; B.wake(); };
  bag.add(pointer(stage, { move, leave }));
  leave();
  draw(REST);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "waterfrontpier",
  means: "A pier on piles with a pavilion and a small wheel: the pointer's place along the pier turns the wheel, its cabins hanging level.",
  rules: [3, 5, 8, 6],
  range: [0.4, 0.7, 1],
  tour: [[135, 160], [235, 200], [185, 180], null],
  mount,
});
