/**
 * Airblast sprayer: an orchard sprayer, a long round tank with a filler lid on
 * two wheels, a drawbar to the hitch, and at the rear a round fan shroud ringed
 * with nozzles round a bladed fan. The pointer is the row to spray: the shroud
 * turns to aim the mist toward it and the fan spins up; the read-out gives the
 * fan speed. At rest the fan stands still, aimed a little aside, and the lid is
 * bright. The slider is the top fan speed.
 *
 * The pattern: a continuous aim and a spin-up (springs on the yaw and on the
 * speed); the hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, circ, seg, unproj, spring, stepS, facing,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const FX = 44, FZ = 26, RF = 20, REST = 0.35, NB = 5;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-64, -26, 0], [56, 26, 0], [-64, 26, 0], [56, -26, 0], [FX, -16, FZ + RF + 2], [FX, 16, FZ + RF + 2], [0, 0, 48]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // a ring of radius r round c, in the plane across the unit axis a (horizontal or y)
  const ring = (c, a, r, n = 28) => {
    const u = [-a[1], a[0], 0], v = a[2] ? [1, 0, 0] : [0, 0, 1];
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  };
  const wheel = (y) => {
    mk("path", { class: "sil", d: poly(hull(ring([4, y - 2.5, 11], [0, 1, 0], 11).concat(ring([4, y + 2.5, 11], [0, 1, 0], 11)))) }, g);
    mk("path", { class: "nf lo", d: poly(ring([4, y + 2.6, 11], [0, 1, 0], 4, 16)) }, g);
  };

  mk("path", { class: "nf sil", d: seg(P(-60, 0, 14), P(-30, -6, 16)) + seg(P(-60, 0, 14), P(-30, 6, 16)) }, g);
  mk("path", { class: "nf sil", d: poly(ring([-62, 0, 14], [0, 0, 1], 2.4, 16)) }, g);
  wheel(-20);
  const X = [1, 0, 0];
  mk("path", { class: "sil", d: poly(hull([...ring([-36, 0, FZ], X, 13), ...ring([-32, 0, FZ], X, 18), ...ring([34, 0, FZ], X, 18), ...ring([38, 0, FZ], X, 13)])) }, g);
  mk("path", { class: "nf lo", d: open((r => r.slice(21).concat(r.slice(0, 8)))(ring([-6, 0, FZ], X, 18, 28))) }, g);
  const lid = solid(g);
  put(lid, prism(P, front, disc(-4, 0, 5), disc(-4, 0, 4), FZ + 16, FZ + 21));
  wheel(20);

  const fan = mk("g", {}, g);
  const shroud = mk("path", { class: "sil" }, fan), inner = mk("path", { class: "nf lo" }, fan), blades = mk("path", { class: "nf" }, fan);
  const hub = mk("path", { class: "nf" }, fan);
  const nozzles = Array.from({ length: 8 }, () => flatDot(fan, C, 1, "dot off"));

  const yaw = spring(REST), spd = spring(0);
  let rot = 0.4, key = "", over = null;
  function draw() {
    const k = yaw.x.toFixed(3) + "," + rot.toFixed(3);
    if (k === key) return;
    key = k;
    const a = [Math.cos(yaw.x), Math.sin(yaw.x), 0], at = (o) => [FX + a[0] * o, a[1] * o, FZ];
    shroud.setAttribute("d", poly(hull(ring(at(0), a, RF + 1).concat(ring(at(8), a, RF)))));
    inner.setAttribute("d", poly(ring(at(7.5), a, RF - 4)));
    hub.setAttribute("d", poly(ring(at(8), a, 3, 14)));
    const u = [-a[1], a[0], 0], c = at(6);
    let d = "";
    for (let i = 0; i < NB; i++) {
      const t = rot + (i / NB) * Math.PI * 2, pt = (r, dt) => P(c[0] + r * Math.cos(t + dt) * u[0], c[1] + r * Math.cos(t + dt) * u[1], c[2] + r * Math.sin(t + dt));
      d += poly([pt(3, -0.5), pt(15, -0.12), pt(15, 0.18), pt(3, 0.4)]);
    }
    blades.setAttribute("d", d);
    nozzles.forEach((n, i) => {
      const t = (i / 8) * Math.PI * 2 + 0.2, o = at(4);
      place(n, P(o[0] + (RF + 1.6) * Math.cos(t) * u[0], o[1] + (RF + 1.6) * Math.cos(t) * u[1], o[2] + (RF + 1.6) * Math.sin(t)));
    });
  }

  const B = register(stage, (dt) => {
    const m = stepS(yaw, dt), s = stepS(spd, dt);
    rot += spd.x * dt * 9;
    draw();
    return m || s || spd.x > 1e-3;
  });
  bag.add(B.unregister);

  function retarget() {
    yaw.t = over ? clamp(Math.atan2(over[1], over[0] - FX), -0.9, 0.9) : REST;
    spd.t = over ? top : 0;
    lid.sil.classList.toggle("hi", !over);
    shroud.classList.toggle("hi", !!over);
    read.textContent = over ? Math.round(spd.t * 540) + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -80 || x > 130 || Math.abs(y) > 80 ? null : [Math.max(x, FX + 10), y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { top = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "airblastsprayer",
  means: "An orchard airblast sprayer: the rear fan spins up and its shroud turns to aim the mist toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[300, 240], [250, 290], [340, 215], null],
  mount,
});
