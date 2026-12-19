/**
 * Dallah: a beaked coffee pot, a round belly on a foot, a flared neck with a
 * domed lid and finial, a long crescent beak at the front and a strap handle
 * behind, with a small cup waiting in front of the beak. The pointer's place
 * along the pour sets how far the pot lifts and tips: the beak swings down
 * over the cup and a thin stream runs into it. At rest the pot leans a
 * little and the lid is bright. The slider is the deepest tip.
 *
 * The pattern: one object answering the pointer with one continuous gesture.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rad, spring, stepS, unproj,
  disposer, mk, pointer, register, solid,
} = HL;

const ring = (cx, cy, r, z, n = 28, a0 = 0, a1 = Math.PI * 2) => {
  const o = [], full = a1 - a0 > 6.28;
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (full ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); }
  return o;
};
const lathe = (cx, cy, prof) => prof.flatMap(([r, z]) => ring(cx, cy, r, z));
const half = (cx, cy, r, z) => ring(cx, cy, r, z, 16, -Math.PI / 4, (3 * Math.PI) / 4);
const REST = 12, CUP = [46, 2];

// the pot, in its own frame: belly, neck, lid, finial, beak, handle
const BODY = lathe(0, 0, [[11, 0], [14, 3], [15, 8], [13.5, 14], [9, 19], [6.5, 21]]);
const NECK = lathe(0, 0, [[6, 21], [5.5, 26], [6.5, 33], [9, 39]]);
const LID = lathe(0, 0, [[9, 39.5], [7, 43], [4, 45.5], [1.8, 47]]);
const KNOB = lathe(0, 0, [[1.2, 47], [1.2, 50], [2.6, 51.5], [0.6, 54]]);
const BEAK = [[6, 25, 3.6], [11, 29, 3], [15, 34, 2.4], [19, 39, 1.6], [22.5, 44.5, 0.7]].flatMap(([x, z, r]) => ring(x, 0, r, z, 12));
const HOUT = [[-6, 36], [-15, 35], [-19.5, 28], [-18.5, 18], [-13, 10]], HIN = [[-7, 33], [-13, 32], [-16, 27], [-15.5, 18], [-12, 13]];
const HANDLE = HOUT.concat(HIN.slice().reverse()).map(([x, z]) => [x, 0, z]);
const TIP = [22.5, 0, 44.5];
const CUPS = lathe(CUP[0], CUP[1], [[3.4, 0], [4, 1], [5.2, 6.5]]);

function tilt(th, lift) {
  const c = Math.cos(th), s = Math.sin(th);
  return ([x, y, z]) => [x * c + z * s, y, -x * s + z * c + lift];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deg = value;
  const C = Cam(45, 0.5, 3.5);
  const pose = (p) => tilt(rad(deg * p / 100), 14 * p / 100);
  const ext = [...CUPS];
  for (const p of [0, 100]) { const T = tilt(rad(60 * p / 100), 14 * p / 100); for (const q of [BODY, NECK, KNOB, BEAK, HANDLE]) ext.push(...q.map(T)); }
  fit(C, ext, 200, 164);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const handle = mk("path", { class: "sil" }, g);
  const body = solid(g), neck = solid(g), lid = solid(g), knob = solid(g), beak = solid(g);
  const stream = mk("path", { class: "nf lo" }, g);
  const cup = solid(g);
  cup.sil.setAttribute("d", poly(hull(CUPS.map((p) => P(...p)))));
  cup.cr.setAttribute("d", poly(ring(CUP[0], CUP[1], 4.4, 6.5).map((p) => P(...p))));
  const sp = spring(REST);
  let last = NaN;

  function draw(p) {
    if (p === last) return;
    last = p;
    const T = pose(p), Q = (q) => P(...T(q));
    const sil = (s, pts) => s.sil.setAttribute("d", poly(hull(pts.map(Q))));
    handle.setAttribute("d", poly(HANDLE.map(Q)));
    sil(body, BODY); body.cr.setAttribute("d", open(half(0, 0, 13.6, 3).map(Q)));
    sil(neck, NECK); neck.cr.setAttribute("d", poly(ring(0, 0, 8, 39).map(Q)));
    sil(lid, LID); sil(knob, KNOB); sil(beak, BEAK);
    const pour = clamp((p - 55) / 30, 0, 1);
    const tip = Q(TIP), into = P(CUP[0], CUP[1], 4);
    stream.setAttribute("d", pour > 0 ? open([tip, [tip[0] + (into[0] - tip[0]) * 0.3, tip[1] + (into[1] - tip[1]) * 0.2 + 3], into]) : "");
  }

  const R = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(R.unregister);

  let act = null;
  function aim(pt) {
    let t = null;
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], 25);
      if (x > -40 && x < 75 && y > -30 && y < 30) t = clamp((x + 15) / 55, 0, 1) * 100;
    }
    sp.t = t === null ? REST : t;
    const a = t !== null;
    if (a !== act) { act = a; lid.sil.classList.toggle("hi", !a); beak.sil.classList.toggle("hi", a); }
    read.textContent = a ? Math.round(clamp((t - 55) / 45, 0, 1) * 60) + " ml" : "rest";
    R.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deg = v; last = NaN; R.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "dallah",
  means: "A beaked dallah coffee pot: the pointer lifts and tips it, the beak swinging down to pour a stream into the small cup.",
  rules: [1, 3, 5, 8],
  range: [25, 40, 50],
  tour: [[170, 140], [237, 175], [281, 202], null],
  mount,
});
