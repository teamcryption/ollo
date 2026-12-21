/**
 * Hospital pharmacy carousel: a round rotating drug cabinet on a plinth, a
 * central post through three shelves, each shelf ringed with six medicine
 * bins, a crown on top. The pointer is where the pharmacist stands: the
 * carousel turns on a spring until the marked bin on the middle shelf faces
 * it. At rest the marked bin sits just left of front, bright. The slider is
 * the twist: how far each shelf above lags behind the one below.
 *
 * The pattern: a continuous aim (one spring on an angle) across the front
 * arc; the hit reads the pointer's screen x inside the carousel's rest box.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, RB = 21, NB = 6, LV = [8, 31, 54], TOPZ = 77, BH = 13, REST = 72, FAV = 1;
const disc = (r, n = 48) => circ(r, n);
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const D2R = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let twist = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], [0, 0, TOPZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const BIN = rings(-5, -6.5, 5, 6.5, 2.2, 1);
  const rot = spring(REST - twist);
  let drawn = NaN, drawnTw = NaN;

  function draw() {
    const a0 = rot.x;
    if (Math.abs(a0 - drawn) < 0.01 && twist === drawnTw) return;
    drawn = a0; drawnTw = twist;
    g.replaceChildren();
    put(solid(g), prism(P, front, disc(R + 4), disc(R + 2.6), 0, 5));
    put(solid(g), prism(P, front, disc(6, 24), null, 5, LV[0]));
    LV.forEach((z, i) => {
      put(solid(g), prism(P, front, disc(R), disc(R - 1.6), z, z + 2));
      const bins = [];
      for (let j = 0; j < NB; j++) {
        const a = (a0 + i * twist + j * 60) * D2R, cx = RB * Math.cos(a), cy = RB * Math.sin(a);
        bins.push({ j, a, cx, cy, d: cx + cy });
      }
      bins.sort((p, q) => p.d - q.d);
      const drawBin = (b) => {
        const s = solid(g);
        put(s, prism(P, front, turn(BIN[0], b.a, b.cx, b.cy), turn(BIN[1], b.a, b.cx, b.cy), z + 2, z + 2 + BH));
        if (i === FAV && b.j === 0) s.sil.classList.add("hi");
      };
      bins.filter((b) => b.d < 0).forEach(drawBin);
      const zn = i < LV.length - 1 ? LV[i + 1] : TOPZ;
      put(solid(g), prism(P, front, disc(4, 24), null, z + 2, zn));
      bins.filter((b) => b.d >= 0).forEach(drawBin);
    });
    put(solid(g), prism(P, front, disc(R + 2), disc(R + 0.4), TOPZ, TOPZ + 3));
    put(solid(g), prism(P, front, disc(5, 24), disc(3.8, 24), TOPZ + 3, TOPZ + 6));
  }

  const B = register(stage, (dt) => { const m = stepS(rot, dt); draw(); return m; });
  bag.add(B.unregister);

  let on = false;
  const mid = P(0, 0, LV[1]), topY = P(0, 0, TOPZ + 6)[1] - 30, botY = P(0, 0, 0)[1] + 50;
  function aim(p) {
    const dx = p[0] - mid[0];
    if (Math.abs(dx) > 95 || p[1] < topY || p[1] > botY) return leave();
    on = true;
    let t = 45 - clamp(dx / 70, -1, 1) * 85 - twist;
    t += 360 * Math.round((rot.t - t) / 360);
    rot.t = t;
    show();
  }
  function leave() {
    on = false;
    rot.t = REST - twist + 360 * Math.round((rot.t - REST + twist) / 360);
    show();
  }
  function show() {
    read.textContent = on ? (((Math.round(rot.t + twist) % 360) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move: aim, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { twist = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "hospitalcafe",
  means: "A rotating pharmacy carousel: three shelves of medicine bins turn on their post until the marked bin faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 12, 24],
  tour: [[150, 150], [250, 150], [200, 200], null],
  mount,
});
