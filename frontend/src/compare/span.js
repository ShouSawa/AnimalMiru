import { cellIndexAt } from "../estimate/geometry";
import { METHODS } from "./methods";

// 1試行の結果から、正解経路の時間内の比較範囲 [from, to)（UNIX秒）と、正解・推定（method の手法）の各秒のセルを取り出す。
// 1秒1行の表がないまとめの結果は null
export default function compareSpan(report, method) {
  const rows = report?.rows?.filter((r) => r.inside) ?? [];
  if (!rows.length) return null;
  const toSeconds = (list, positionOf) =>
    list.map((r) => {
      const [x, y] = positionOf(r);
      return { ts: r.ts, x, y, cell: cellIndexAt(x, y) };
    });
  return {
    from: rows[0].ts,
    to: rows.at(-1).ts + 1,
    truth: toSeconds(rows, (r) => [r.gx, r.gy]),
    est: toSeconds(rows.filter((r) => r.saved), METHODS[method].positionOf),
  };
}
