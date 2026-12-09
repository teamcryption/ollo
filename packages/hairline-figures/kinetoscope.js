/**
 * Kinetoscope: a tall wooden peep-show cabinet on a plinth, an eyepiece hood
 * on its lid, a film window on its front and a crank on its side. The nearer
 * the pointer comes to the eyepiece, the further the film loop advances in the
 * window, the crank turns with it and the lamp over the window brightens. At
 * rest the crank is bright. The slider is the reach round the eyepiece.
 *
 * The pattern: a continuous approach (terrain's spring, on one number); the
 * hit is the screen distance to the eyepiece's rest point, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 44, Y1 = 36, Z1 = 70, HZ = 82, FR = 24, PITCH = 6;
const WX0 = 9, WX1 = 35, WZ0 = 20, WZ1 = 54, HUB = [X1, 18, 40], ARM = 11;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-4, -4, 0], [X1 + 4, Y1 + 4, 0], [X1 + 4, -4, 0], [-4, Y1 + 4, 0], [12, 10, HZ], [X1 + 9, 18, 52]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // plinth, cabinet with its lid band, then the hood on the lid
  block(-4, -4, X1 + 4, Y1 + 4, 3, 1.2, 0, 5);
  const cab = block(0, 0, X1, Y1, 3, 1.4, 5, Z1);
  mk("path", { class: "nf lo", d: seg(P(X1, 2, Z1 - 6), P(X1, Y1, Z1 - 6)) + seg(P(2, Y1, Z1 - 6), P(X1, Y1, Z1 - 6)) }, cab.g);
  const hood = block(12, 10, 30, 26, 4, 1.4, Z1, HZ);
  mk("path", { class: "nf lo", d: seg(P(16, 18, HZ), P(26, 18, HZ)) }, hood.g);

  // the film window on the front face, the strip inside it and the lamp above
  const win = mk("path", { class: "nf lo", d: poly(fillet([[WX0, WZ0], [WX1, WZ0], [WX1, WZ1], [WX0, WZ1]].map(([x, z]) => P(x, Y1, z)), [3, 3, 3, 3])) }, g);
  const strip = mk("path", { class: "nf lo" }, g);
  const lamp = mk("circle", { class: "dot off", r: 2.6 }, g);
  { const [lx, ly] = P((WX0 + WX1) / 2, Y1, WZ1 + 6); lamp.setAttribute("cx", lx); lamp.setAttribute("cy", ly); }

  // the crank on the right side: hub, arm and handle
  const hub = mk("circle", { class: "dot m", r: 2.2 }, g);
  { const [hx, hy] = P(...HUB); hub.setAttribute("cx", hx); hub.setAttribute("cy", hy); }
  const crank = mk("path", { class: "nf sil" }, g);

  const t = spring(0), ph = spring(3);
  let last = "", near = null;

  function draw() {
    const key = t.x.toFixed(3) + "," + ph.x.toFixed(3);
    if (key === last) return;
    last = key;
    const off = (((ph.x * PITCH) % PITCH) + PITCH) % PITCH;
    let d = seg(P(WX0 + 5, Y1, WZ0 + 2), P(WX0 + 5, Y1, WZ1 - 2)) + seg(P(WX1 - 5, Y1, WZ0 + 2), P(WX1 - 5, Y1, WZ1 - 2));
    for (let z = WZ1 - 2 - off; z > WZ0 + 2; z -= PITCH) d += seg(P(WX0 + 5, Y1, z), P(WX1 - 5, Y1, z));
    strip.setAttribute("d", d);
    const a = (ph.x / 8) * Math.PI * 2, tip = [X1, HUB[1] + Math.cos(a) * ARM, HUB[2] + Math.sin(a) * ARM];
    crank.setAttribute("d", seg(P(...HUB), P(...tip)) + seg(P(...tip), P(tip[0] + 7, tip[1], tip[2])));
    lamp.setAttribute("class", t.x > 0.6 ? "dot" : t.x > 0.25 ? "dot m" : "dot off");
  }

  const B = register(stage, (dt) => { const a = stepS(t, dt), b = stepS(ph, dt); draw(); return a || b; });
  bag.add(B.unregister);

  const EYE = P(21, 18, HZ);
  function retarget() {
    const v = near === null ? 0 : clamp(1 - near / reach, 0, 1);
    t.t = v; ph.t = 3 + v * FR;
    const on = v > 0;
    win.classList.toggle("hi", on); win.classList.toggle("lo", !on);
    crank.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(v * FR) + " fr" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const d = Math.hypot(p[0] - EYE[0], p[1] - EYE[1]); near = d < reach ? d : null; retarget(); },
    leave: () => { near = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "kinetoscope",
  means: "A peep-show cabinet: as the pointer nears the eyepiece the film loop runs on, the crank turns and the lamp glows.",
  rules: [1, 3, 5, 8],
  range: [80, 140, 220],
  tour: [[240, 160], [205, 105], [198, 63], null],
  mount,
});
