/**
 * Network security: a server rack with four switches, each a row of ports
 * and two lights, and a floor cable run leaving it through a shield-shaped
 * gate. The pointer picks a switch by height: it slides out of the rack, the
 * switches beside it ease out after it. At rest the shield gate is bright.
 * The slider is the stagger.
 */
const { Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const UZ = [12, 24, 36, 48], UH = 9, PORTS = [8, 12, 16, 24], D = 26, OUT = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-6, -6, -3], [92, 34, -3], [92, -6, -3], [-6, 34 + OUT, -3], [0, 0, 70], [30, 0, 70]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g); const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  block(-6, -6, 92, 34 + OUT, -3, 0, 3, 1.4);
  // the rack: cabinet, its front frame, vents on top
  const rack = block(0, 0, 30, D, 0, 66, 2, 0.8);
  let d = poly([P(1.5, D, 6), P(28.5, D, 6), P(28.5, D, 62), P(1.5, D, 62)]);
  for (let x = 6; x < 26; x += 3) d += seg(P(x, 5, 66), P(x, 20, 66));
  mk("path", { class: "nf lo", d }, rack.g);

  const units = UZ.map((z0, k) => {
    const s = solid(g);
    return { k, z0, s, face: mk("path", { class: "nf lo" }, s.g), y: tween(0), last: NaN };
  });
  function draw(u, off) {
    if (off === u.last) return;
    u.last = off;
    const y1 = D + 1 + off, z1 = u.z0 + UH;
    const [ri, ii] = rings(2.5, 3 + off, 27.5, y1, 1, 0.5);
    put(u.s, prism(P, front, ri, ii, u.z0, z1));
    const n = PORTS[u.k], rows = n > 12 ? 2 : 1, per = n / rows, pw = 16 / per;
    let f = "";
    for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
      const x = 4.5 + i * pw, z = u.z0 + (rows === 2 ? 1.8 + r * 3.4 : 3.2);
      f += poly([P(x, y1, z), P(x + pw * 0.7, y1, z), P(x + pw * 0.7, y1, z + 2.4), P(x, y1, z + 2.4)]);
    }
    f += poly([P(23, y1, u.z0 + 5), P(25.5, y1, u.z0 + 5), P(25.5, y1, u.z0 + 6.5), P(23, y1, u.z0 + 6.5)]);
    f += seg(P(23, y1, u.z0 + 2.5), P(25.5, y1, u.z0 + 2.5));
    u.face.setAttribute("d", f);
  }

  // the cable run in two halves, the shield gate standing in it
  const cables = (x0, x1) => [10.5, 13, 15.5].map((y) => seg(P(x0, y, 4), P(x1, y, 4))).join("");
  const t1 = block(30, 8, 61, 18, 0, 4, 1.5, 0.6);
  mk("path", { class: "nf lo", d: cables(31, 60) }, t1.g);
  const shape = fillet([[2, 36], [24, 36], [24, 18], [13, 2], [2, 18]], [3, 3, 7, 2, 7], 4);
  const shield = solid(g);
  shield.sil.setAttribute("d", poly(hull(shape.map(([y, z]) => P(58, y, z)).concat(shape.map(([y, z]) => P(61, y, z))))));
  const inner = fillet([[6, 32], [20, 32], [20, 19], [13, 8], [6, 19]], [2, 2, 5, 1.5, 5], 4);
  shield.cr.setAttribute("d", poly(shape.map(([y, z]) => P(61, y, z))) + poly(inner.map(([y, z]) => P(61, y, z))) +
    poly(Array.from({ length: 16 }, (_, i) => P(61, 13 + 3.4 * Math.cos(i * Math.PI / 8), 13 + 3.4 * Math.sin(i * Math.PI / 8)))));
  const t2 = block(61, 8, 88, 18, 0, 4, 1.5, 0.6);
  mk("path", { class: "nf lo", d: cables(62, 87) }, t2.g);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const u of units) { draw(u, tval(u.y, now)); if (!tdone(u.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the switch whose resting front is nearest the pointer
  const mids = units.map((u) => P(15, D + 1, u.z0 + UH / 2));
  function hit([sx, sy]) {
    if (Math.abs(sx - mids[0][0]) > 36) return -1;
    let best = -1, bd = 14;
    mids.forEach((m, k) => { const dd = Math.abs(m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    units.forEach((u, k) => {
      const dd = Math.abs(k - a);
      tset(u.y, a < 0 ? (k === 1 ? 3 : 0) : dd === 0 ? OUT : dd === 1 ? 5 : 1, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      u.s.sil.classList.toggle("hi", k === a);
    });
    shield.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : PORTS[a] + " ports";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 90); }, destroy: bag.dispose };
}

hairline({
  name: "networksecurity",
  means: "A server rack whose cables leave through a shield gate: the switch under the pointer slides out, its neighbours ease after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[146, 183], [146, 136], [146, 111], null],
  mount,
});
