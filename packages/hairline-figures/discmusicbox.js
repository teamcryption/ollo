/**
 * Disc music box: a square cabinet with a punched steel disc lying on it,
 * a spindle through its middle and a pressure bar over it on a post. The
 * pointer turns the disc: its angle round the spindle is where the disc's
 * start mark goes, on a spring, the punched holes wheeling under the bar. At
 * rest the start mark sits left of the bar and is bright. The slider is how
 * quickly the disc follows.
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the disc's plane, which never moves.
 */
const {
  Cam, circ, fit, facing, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const B0 = 48, DZ = 24, DR = 42, REST = 2.2;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
// the punched holes: radius and angle, uneven like a tune
const HOLES = [];
for (let i = 0; i < 40; i++) HOLES.push([10 + ((i * 7) % 9) * 3.2, i * 0.55 + ((i * 13) % 5) * 0.21]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-B0, -B0, 0], [B0, B0, 0], [B0, -B0, 0], [-B0, B0, 0], [0, 0, DZ + 8]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-B0, -B0, B0, B0, 7, 2);
  put(solid(g), prism(P, front, cr, ci, 0, DZ));
  const disc = solid(g);
  put(disc, prism(P, front, circ(DR, 80), circ(DR - 2, 80), DZ, DZ + 1.4));
  const slots = mk("path", { class: "nf" }, g);
  const mark = flatDot(g, C, 2, "dot");
  put(solid(g), prism(P, front, circ(4, 24), circ(3, 24), DZ + 1.4, DZ + 6));
  const [pr, pi] = rings(42, -4.5, 48, 4.5, 2, 0.8);
  put(solid(g), prism(P, front, pr, pi, DZ, DZ + 6));
  const [br, bi] = rings(7, -3, 47, 3, 1.5, 0.8);
  put(solid(g), prism(P, front, br, bi, DZ + 6, DZ + 9));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    let d = "";
    for (const [r, t] of HOLES) { const c = Math.cos(t + a), s = Math.sin(t + a); d += seg(P(r * c, r * s, DZ + 1.5), P((r + 3.5) * c, (r + 3.5) * s, DZ + 1.5)); }
    slots.setAttribute("d", d);
    place(mark, P((DR - 5) * Math.cos(a), (DR - 5) * Math.sin(a), DZ + 1.5));
  }
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(L.unregister);

  function set(target) {
    sp.t = sp.t + wrap(target - sp.t);
    disc.sil.classList.toggle("hi", over);
    mark.setAttribute("class", over ? "dot m" : "dot");
    const deg = ((target * 180 / Math.PI) % 360 + 360) % 360;
    read.textContent = over ? Math.round(deg / 6) + " rpm" : "rest";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DZ), r = Math.hypot(x, y);
      over = r > 6 && r < B0 + 20;
      set(over ? Math.atan2(y, x) : REST);
    },
    leave: () => { over = false; set(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  set(REST);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "discmusicbox",
  means: "A disc music box: the pointer's angle round the spindle turns the punched disc under its bar, and the read-out gives the pace.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[271, 127], [208, 190], [140, 120], null],
  mount,
});
