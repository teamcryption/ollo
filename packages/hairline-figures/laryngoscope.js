/**
 * Laryngoscope: a round handle standing upright with a hinge block on top,
 * and a curved blade folding out from the hinge, a bulb near its tip. The
 * pointer's reach to the right is how far the blade should swing open: it
 * turns on its hinge on a spring, and once it locks out past 75° the bulb
 * lights. The read-out gives the angle. At rest the blade stands half open,
 * bright, the bulb dark. The slider is the widest swing.
 *
 * The pattern: a hinged part on one angle, mapped from a fixed screen line.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const HR = 7.5, HZ = 60, HX = 9, HZT = 64, L = 52, W = 5, T = 1.8, REST = 36, LIT = 75;

/** A point on the blade at angle a (deg): s along it, y across, o below its face. */
const blade = (a, s, y, o = 0) => {
  const r = a * Math.PI / 180, b = -8 * (s / L) ** 2 - o;
  return [HX + Math.sin(r) * s + Math.cos(r) * b, y, HZT - Math.cos(r) * s + Math.sin(r) * b];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 3.5);
  const ext = [[-HR, -HR, 0], [HR, HR, 0], [HR, -HR, 0], [-HR, HR, 0], [-7, 0, HZT + 3]];
  for (const a of [20, 60, 112]) for (const s of [0, L / 2, L]) ext.push(blade(a, s, W), blade(a, s, -W));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(HR, 36), circ(HR - 1.4, 36), 0, HZ));
  mk("path", { d: open(ringAt(P, run(circ(HR, 36), front), HZ - 12)), class: "nf lo" }, g);
  mk("path", { d: open(ringAt(P, run(circ(HR, 36), front), 8)), class: "nf lo" }, g);
  const [kr, ki] = rings(-7, -6, HX + 2, 6, 2.5, 1);
  put(solid(g), prism(P, front, kr, ki, HZ, HZT + 3));
  const edge = mk("path", { class: "nf lo" }, g), body = mk("path", { class: "sil hi" }, g);
  const bulb = flatDot(g, C, 1.8, "dot off");
  const sp = spring(REST, { k: 100, c: 18 });
  let last = NaN, over = false;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const a = sp.x, l = [], r = [], th = [];
    for (let i = 0; i <= 14; i++) {
      const s = (L * i) / 14, w = W * (1 - 0.3 * i / 14);
      l.push(P(...blade(a, s, -w))); r.push(P(...blade(a, s, w))); th.push(P(...blade(a, s, w, T)));
    }
    body.setAttribute("d", poly(l.concat(r.reverse())));
    edge.setAttribute("d", open(th));
    place(bulb, P(...blade(a, L * 0.72, 0, -1.2)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const hs = P(HX, 0, HZT);
  function aim(p) {
    over = !!p && Math.abs(p[1] - hs[1]) < 150;
    sp.t = over ? clamp(20 + (p[0] - hs[0] + 10) * 0.9, 20, amax) : REST;
    bulb.setAttribute("class", over && sp.t >= LIT ? "dot" : "dot off");
    read.textContent = over ? `${Math.round(sp.t)}°` : "rest";
    B.wake();
  }
  let lastP = null;
  bag.add(pointer(stage, { move: (p) => { lastP = p; aim(p); }, leave: () => { lastP = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { amax = v; aim(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "laryngoscope",
  means: "A laryngoscope: its curved blade swings open on the hinge toward the pointer, and the bulb lights once it locks out.",
  rules: [1, 3, 4, 5, 8],
  range: [60, 90, 110],
  tour: [[200, 150], [249, 124], [300, 130], null],
  mount,
});
