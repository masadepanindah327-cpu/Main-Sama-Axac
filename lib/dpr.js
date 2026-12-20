// Canvas pixel ratio. Weak phones in lite mode draw at 1x, others cap at 2x.
export function dprCap() {
  const lite = typeof document !== "undefined" && document.documentElement.dataset.perf === "lite";
  return lite ? 1 : Math.min((typeof devicePixelRatio === "number" && devicePixelRatio) || 1, 2);
}
