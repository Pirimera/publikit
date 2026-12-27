/** Finish-to-start elbow: out from the predecessor end, vertical, into the successor start. */
export function elbowPath(x1: number, y1: number, x2: number, y2: number, stub = 1.5): string {
  if (Math.abs(y1 - y2) < 0.01 && x2 >= x1) {
    return `M ${x1} ${y1} H ${x2}`;
  }
  const bend = x2 >= x1 + stub ? x1 + stub : Math.max(x1, x2) + stub;
  return `M ${x1} ${y1} H ${bend} V ${y2} H ${x2}`;
}
