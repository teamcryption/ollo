/**
 * Home EV charger: a garage wall on a driveway slab with a wall box, its
 * cable coiled on a holster beside it, and a car parked alongside. The
 * pointer over the car sends the plug across to the charge port on the car's
 * flank, the cable draping round the rear; over the box it stays coiled. At
 * rest the box is bright. The slider is the cable's slack.
 *
 * The pattern: two places to point at; the hit is on the ground plane, which
 * never moves.
 */
const { Cam, facing, fit, lerp, open, poly, prism, proj, rings, unproj, tdone, tset, tval, tween, disposer, mk, place, pointer, put, register, solid } = HL;

const A = [28, 7, 50], HOME = [41, 5, 54], PORT = [16, 49, 14];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let slack = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-6, -6, -3], [92, 56, -3], [92, -6, -3], [-6, 56, -3], [-4, -6, 78], [60, -6, 78]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -6, -6, 92, 56, -3, 0, 4, 1.6);
  box(solid(g), -4, -6, 60, -1, 0, 78, 2, 1);
  const wb = solid(g);
  box(wb, 20, -1, 36, 7, 46, 70, 2.4, 1);
  place(mk("circle", { class: "dot m", r: 1.4 }, g), P(28, 7, 64));
  box(solid(g), 38, -1, 44, 3, 50, 58, 1, 0.5);
  const lowCab = mk("g", {}, g);
  // the car: a body, a cabin with its side windows, and two near wheels
  box(solid(g), 10, 22, 84, 46, 5, 17, 7, 1.2);
  box(solid(g), 26, 24, 66, 44, 17, 29, 6, 1.2);
  mk("path", { class: "nf lo", d: poly([P(30, 44, 19), P(45, 44, 19), P(45, 44, 27), P(31, 44, 27)]) + poly([P(48, 44, 19), P(62, 44, 19), P(61, 44, 27), P(48, 44, 27)]) }, g);
  for (const wx of [24, 72]) {
    const pts = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(P(wx + 6.5 * Math.cos(a), 46, 6.5 + 6.5 * Math.sin(a))); }
    mk("path", { class: "sil", d: poly(pts) }, g);
    place(mk("circle", { class: "dot off", r: 1.2 }, g), P(wx, 46, 6.5));
  }
  mk("path", { class: "nf lo", d: poly([P(14, 46, 11), P(18, 46, 11), P(18, 46, 16), P(14, 46, 16)]) }, g);
  const top = mk("g", {}, g);
  const cg = mk("g", {}, top), cable = mk("path", { class: "nf sil" }, cg), plug = solid(cg);
  const t = tween(0);
  let last = NaN;

  function draw(v) {
    const key = v.toFixed(3) + slack;
    if (key === last) return;
    last = key;
    const end = HOME.map((h, i) => lerp(h, PORT[i], v));
    const c1 = [lerp(34, 0, v), lerp(7, 30, v), lerp(40 - slack * 6, -22 - slack * 4, v)];
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 24, u = 1 - s;
      pts.push(P(...[0, 1, 2].map((j) => u * u * A[j] + 2 * u * s * c1[j] + s * s * end[j])));
    }
    cable.setAttribute("d", open(pts));
    box(plug, end[0] - 2, end[1] - 2 + v * 2, end[0] + 2, end[1] + 2 + v * 2, end[2] - 2, end[2] + 2, 0.8, 0.4);
    (v > 0.5 ? top : lowCab).appendChild(cg);
  }

  const B = register(stage, (_dt, now) => { draw(tval(t, now)); return !tdone(t, now); });
  bag.add(B.unregister);

  const bx = P(28, 7, 58);
  function hit([sx, sy]) {
    if (Math.abs(sx - bx[0]) < 22 && Math.abs(sy - bx[1]) < 26) return 0;
    const [x, y] = unproj(C, sx, sy, 17);
    return x > 4 && x < 90 && y > 8 && y < 54 ? 1 : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    tset(t, a === 1 ? 1 : 0, performance.now(), 0);
    wb.sil.classList.toggle("hi", a !== 1);
    cable.classList.toggle("hi", a === 1);
    plug.sil.classList.toggle("hi", a === 1);
    read.textContent = a < 0 ? "rest" : a === 1 ? "7 kW" : "0 kW";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { slack = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "evwallbox",
  means: "A home wall charger beside a parked car: point at the car and the plug reaches across to its charge port.",
  rules: [1, 4, 5, 8],
  range: [0, 1, 2],
  tour: [[200, 200], [230, 180], null],
  mount,
});
