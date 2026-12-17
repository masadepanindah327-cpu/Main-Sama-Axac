// Hand-written Lottie animation: two players pass a ball back and forth.
const still = (k) => ({ a: 0, k });
const ease = { i: { x: [0.6], y: [1] }, o: { x: [0.4], y: [0] } };
const move = (frames) => ({ a: 1, k: frames.map(([t, s], n) => (n < frames.length - 1 ? { t, s, ...ease } : { t, s })) });

const dot = (ind, name, position, size, color) => ({
  ty: 4, ind, nm: name, ip: 0, op: 120, st: 0,
  ks: { o: still(100), r: still(0), a: still([0, 0, 0]), s: still([100, 100, 100]), p: position },
  shapes: [{ ty: "gr", it: [
    { ty: "el", p: still([0, 0]), s: still([size, size]) },
    { ty: "fl", c: still(color), o: still(100) },
    { ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100) },
  ] }],
});

const pertandingan = {
  v: "5.7.4", fr: 30, ip: 0, op: 120, w: 320, h: 160,
  layers: [
    dot(1, "bola", move([[0, [88, 80, 0]], [30, [160, 34, 0]], [60, [232, 80, 0]], [90, [160, 126, 0]], [120, [88, 80, 0]]]), 26, [1, 1, 1, 1]),
    dot(2, "kiri", move([[0, [56, 80, 0]], [15, [44, 80, 0]], [60, [56, 70, 0]], [120, [56, 80, 0]]]), 56, [0.22, 0.74, 0.97, 1]),
    dot(3, "kanan", move([[0, [264, 80, 0]], [60, [264, 80, 0]], [75, [276, 80, 0]], [120, [264, 80, 0]]]), 56, [1, 0.48, 0.1, 1]),
  ],
};

export default pertandingan;
