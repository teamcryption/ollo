/**
 * Galileo thermometer: a tall glass column on a round foot under a cap, five
 * glass bulbs in it, each with a weight tag hanging under it. The pointer's
 * height along the column is the room's temperature: every bulb rated below
 * it sinks to the foot, the rest float to the top, spreading from the bulb
 * nearest the change. The lowest floating bulb, the reading, is bright. The
 * slider is how wide a span of temperature the column covers.
 *
 * The pattern: a discrete state per part (tween, staggered by distance); the
 * hit is the column's rest screen box, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, circ,
  disposer, mk, pointer, put, register, solid, tween, tset, tval, tdone,
} = HL;

const N = 5, RG = 13, Z0 = 12, Z1 = 120, RBU = 5.2, GAP = 13.5, OFF = [-3, 2.5, -1.5, 3, -2.5], REST = 21.5;
const T = (i) => 18 + i * 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [0, 0, Z1 + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(20, 56), circ(18.4, 56), 0, 6));
  put(solid(g), prism(P, front, circ(RG + 2, 48), circ(RG + 0.6, 48), 6, Z0));
  mk("path", { class: "nf sil", d: prism(P, front, circ(RG, 48), null, Z0, Z1).sil }, g);
  const bulbs = Array.from({ length: N }, (_, i) => ({
    i, x: OFF[i] * Math.SQRT1_2, y: -OFF[i] * Math.SQRT1_2, tw: tween(0),
    tag: mk("path", { class: "nf lo" }, g), el: mk("path", { class: "sil" }, g),
  }));
  put(solid(g), prism(P, front, circ(RG + 2, 48), circ(RG + 0.6, 48), Z1, Z1 + 8));
  const rpx = Math.hypot(...[0, 1].map((k) => P(0, 0, RBU)[k] - P(0, 0, 0)[k])) / 0.866;
  const zs = (temp) => {
    const sunk = bulbs.filter((b) => T(b.i) < temp), up = bulbs.filter((b) => T(b.i) >= temp);
    const z = {};
    sunk.forEach((b, r) => { z[b.i] = Z0 + RBU + 3 + r * GAP; });
    up.slice().reverse().forEach((b, r) => { z[b.i] = Z1 - RBU - 10 - r * GAP; });
    return z;
  };
  let temp = REST, last = "";
  const z0 = zs(REST);
  bulbs.forEach((b) => { b.tw = tween(z0[b.i]); });
  function draw(now) {
    const key = bulbs.map((b) => tval(b.tw, now).toFixed(2)).join();
    if (key === last) return;
    last = key;
    for (const b of bulbs) {
      const z = tval(b.tw, now), [cx, cy] = P(b.x, b.y, z);
      b.el.setAttribute("d", poly(Array.from({ length: 32 }, (_, k) => { const t = (k / 32) * Math.PI * 2; return [cx + rpx * Math.cos(t), cy + rpx * Math.sin(t)]; })));
      const [tx, ty] = P(b.x, b.y, z - RBU - 4);
      b.tag.setAttribute("d", seg([cx, cy + rpx], [tx, ty]) + poly([[tx - 3, ty], [tx + 3, ty], [tx + 2.4, ty + 3.6], [tx - 2.4, ty + 3.6]]));
    }
  }
  draw(0);
  const B = register(stage, (dt, now) => { draw(now); return bulbs.some((b) => !tdone(b.tw, now)); });
  bag.add(B.unregister);

  const top = P(0, 0, Z1), bot = P(0, 0, Z0);
  function aim(pt) {
    const on = pt && Math.abs(pt[0] - top[0]) < 60 && pt[1] > top[1] - 20 && pt[1] < bot[1] + 30;
    temp = on ? 22 + (clamp((bot[1] - pt[1]) / (bot[1] - top[1]), 0, 1) - 0.5) * 12 * span : REST;
    const z = zs(temp), now = performance.now();
    const a = clamp(Math.round((temp - 18) / 2), 0, N - 1);
    bulbs.forEach((b) => tset(b.tw, z[b.i], now, Math.abs(b.i - a) * 45));
    const lead = bulbs.find((b) => T(b.i) >= temp);
    bulbs.forEach((b) => b.el.classList.toggle("hi", b === lead));
    read.textContent = on ? Math.round(temp) + "°C" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "galileothermo",
  means: "A Galileo thermometer: the pointer's height is the temperature, and the glass bulbs sink or float in the column to match.",
  rules: [1, 2, 5, 8],
  range: [0.5, 1, 1],
  tour: [[200, 61], [200, 88], [200, 230], null],
  mount,
});
