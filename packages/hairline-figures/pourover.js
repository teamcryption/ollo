/**
 * Pour-over dripper: a cone dripper on its flat foot ring, spiral ribs inside
 * and a loop handle on its side. The pointer's height is the water's: the
 * water line rises and falls inside the cone to meet it, and the ribs above
 * it stay dry. At rest the cone is a little under half full, the water line
 * bright. The slider is how quickly the water follows (a stiffer or softer
 * spring).
 *
 * The pattern: a continuous level (one spring); the hit reads the pointer's
 * height against the cone's rest pose on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 6, RB = 9, ZT = 40, RT = 30, HMIN = 9, HMAX = 37, REST = 20;
const HA = 135 * (Math.PI / 180);
const rad = (z) => RB + ((RT - RB) * (z - ZB)) / (ZT - ZB);
const vol = (h) => (h - ZB) * (RB * RB + RB * rad(h) + rad(h) * rad(h));
const area = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3);
  const hx = Math.cos(HA), hy = Math.sin(HA);
  fit(C, [[-24, -24, 0], [24, 24, 0], [RT, -RT, ZT], [-RT, RT, ZT], [-RT, -RT, ZT], [RT, RT, ZT], [hx * 40, hy * 40, 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(24, 64), circ(22.4, 64), 0, 2));
  put(solid(g), prism(P, front, circ(RB + 1, 40), null, 2, ZB));
  const cone = solid(g);
  const rimR = circ(RT, 72), rim = rimR.map((q) => P(q.u, q.v, ZT));
  put(cone, { sil: poly(hull(rim.concat(circ(RB, 40).map((q) => P(q.u, q.v, ZB))))), crease: "" });
  mk("path", { class: "nf", d: poly(rim) }, g);
  mk("path", { class: "nf lo", d: open(run(circ(RT - 1.6, 72), (q) => !front(q)).map((q) => P(q.u, q.v, ZT - 0.6))) }, g);
  const inside = ([x, y]) => {
    let c = false;
    for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
      const [xi, yi] = rim[i], [xj, yj] = rim[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const ribs = mk("path", { class: "nf lo" }, g);
  const water = mk("path", { class: "nf hi" }, g);

  // the loop handle, seen side-on, a thin plate with a hole
  const hp = (d, z, t) => P(hx * d - hy * t, hy * d + hx * t, z);
  const outer = [[20, 33], [39, 33], [39, 15], [16, 15]], hole = [[26, 29.5], [35.5, 29.5], [35.5, 18.5], [24, 18.5]];
  const round = (q, r) => { const pts = []; const n = q.length; for (let i = 0; i < n; i++) pts.push(q[i]); return HL.fillet(pts, q.map(() => r)); };
  const o2 = round(outer, 4), h2 = round(hole, 3);
  const sil = hull(o2.map(([d, z]) => hp(d, z, 1.6)).concat(o2.map(([d, z]) => hp(d, z, -1.6))));
  let hl = h2.map(([d, z]) => hp(d, z, 1.6));
  if (Math.sign(area(hl)) === Math.sign(area(sil))) hl = hl.reverse();
  mk("path", { class: "sil", d: poly(sil) + poly(hl) }, g);

  const lv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  const RIBS = [];
  for (let k = 0; k < 9; k++) RIBS.push(((180 + 45 - 64 + k * 16) * Math.PI) / 180);

  function draw() {
    const h = lv.x;
    if (Math.abs(h - drawn) < 0.01) return;
    drawn = h;
    const r = rad(h) - 0.8;
    water.setAttribute("d", open(run(circ(r, 72), (q) => inside(P(q.u, q.v, h))).map((q) => P(q.u, q.v, h))));
    ribs.setAttribute("d", RIBS.map((a) => {
      const b = a + 0.35, p0 = P((RT - 2) * Math.cos(a), (RT - 2) * Math.sin(a), ZT - 1.5);
      const t = (ZT - 1.5 - h) / (ZT - 1.5 - ZB - 2), c = a + 0.35 * t, rr = lerp(RT - 2, RB + 1, t);
      const p1 = P(rr * Math.cos(c), rr * Math.sin(c), h + 0.4);
      return t > 0.05 && b ? "M" + p0.join(",") + "L" + p1.join(",") : "";
    }).join(""));
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], y0 = P(0, 0, ZB)[1], y1 = P(0, 0, ZT)[1];
  function retarget(h) {
    lv.t = h;
    read.textContent = over ? Math.round((400 * vol(h)) / vol(HMAX) / 5) * 5 + " ml" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inX = Math.abs(p[0] - cx) < RT * 3 + 20, inY = p[1] > y1 - 30 && p[1] < y0 + 40;
      over = inX && inY;
      retarget(over ? clamp(ZB + ((y0 - p[1]) / (y0 - y1)) * (ZT - ZB), HMIN, HMAX) : REST);
    },
    leave: () => { over = false; retarget(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(REST);
  return {
    set: (v) => { lv.k = 100 * v; lv.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pourover",
  means: "A cone dripper with a loop handle: the water line inside the cone rises or falls to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 180], [200, 146], [200, 125], null],
  mount,
});
