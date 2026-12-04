import { cellIndexAt } from "../estimate/geometry";
import { METHODS } from "./methods";

// 1試行の結果から、正解経路の時間内の比較範囲 [from, to)（UNIX秒）と、正解・推定（method の手法）の各秒のセルを取り出す。
// 推定の各秒には、手法にあれば確率地図 mapQ と90%の範囲 circle も付ける。1秒1行の表がないまとめの結果は null
export default function compareSpan(report, method) {
  const rows = report?.rows?.filter((r) => r.inside) ?? [];
  if (!rows.length) return null;
  const toSecond = (ts, [x, y]) => ({ ts, x, y, cell: cellIndexAt(x, y) });
  const { positionOf, mapKey, hasCircle } = METHODS[method];
  return {
    from: rows[0].ts,
    to: rows.at(-1).ts + 1,
    truth: rows.map((r) => toSecond(r.ts, [r.gx, r.gy])),
    est: rows
      .filter((r) => r.saved)
      .map((r) => ({
        ...toSecond(r.ts, positionOf(r)),
        mapQ: r[mapKey],
        circle: hasCircle ? { x: r.est_x, y: r.est_y, radius: r.radius90 } : undefined,
      })),
  };
}
