/**
 * Cloud machine: a theatre lantern cabinet with a painted glass disc turning
 * on its top, three clouds painted on the glass. The pointer turns the disc:
 * it follows the pointer's angle round the hub on a spring. At rest the lead
 * cloud is bright. The slider is how quickly the disc follows.
 *
 * The pattern: a continuous aim (officechairs); the hit is on the disc's
 * resting plane, which never moves.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, unproj, spring, stepS, open,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 42, ZT = 30, ZD = ZT + 6, REST = 0.35;
const CLOUDS = [[26, 0, 8], [24, 2.2, 6], [14, 4.1, 5]];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-R, -R, ZD + 2], [R, R, ZD + 2], [-R, R, 0], [R, -R, 0], [32, 26, 0], [-32, -26, ZD]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the cabinet, its lens hood on the near side, the spindle, then the glass disc
  block(-32, -26, 32, 26, 6, 1.6, 0, ZT);
  block(-12, 26, 12, 32, 3, 1, 8, 22);
  put(solid(g), prism(P, front, circ(3, 24), null, ZT, ZD));
  const disc = solid(g);
  put(disc, prism(P, front, circ(R, 72), circ(R - 1.8, 72), ZD, ZD + 1.6));
  const clouds = CLOUDS.map(() => mk("path", { class: "nf lo", d: "" }, g));
  put(solid(g), prism(P, front, circ(4, 24), circ(3, 24), ZD + 1.6, ZD + 3));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    CLOUDS.forEach(([d, f, s], i) => {
      const cx = d * Math.cos(a + f), cy = d * Math.sin(a + f), pts = [];
      for (let k = 0; k <= 40; k++) {
        const t = (k / 40) * Math.PI * 2, r = s * (1 + 0.22 * Math.sin(5 * t + i));
        pts.push(P(cx + r * Math.cos(t) * 1.4, cy + r * Math.sin(t) * 0.8, ZD + 1.6));
      }
      clouds[i].setAttribute("d", open(pts));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(aim) {
    over = aim !== null;
    sp.t = sp.t + wrap((over ? aim : REST) - sp.t);
    disc.sil.classList.toggle("hi", over);
    clouds[0].classList.toggle("hi", !over);
    clouds[0].classList.toggle("lo", over);
    const deg = Math.round(((sp.t * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZD + 1.6), r = Math.hypot(x, y);
      retarget(r > R + 14 || r < 3 ? null : Math.atan2(y, x));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cloudmachine",
  means: "A theatre cloud machine: the painted glass disc on the lantern turns to follow the pointer round its hub.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[129, 173], [225, 166], [288, 165], null],
  mount,
});
