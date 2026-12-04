import { cellIndexAt } from "../estimate/geometry";

// 1試行の結果から、正解経路の時間内の比較範囲 [from, to)（UNIX秒）と、正解・推定の各秒のセルを取り出す。
// 1秒1行の表がないまとめの結果は null
export default function compareSpan(report) {
  const rows = report?.rows?.filter((r) => r.inside) ?? [];
  if (!rows.length) return null;
  const toSeconds = (list, x, y) => list.map((r) => ({ ts: r.ts, cells: [cellIndexAt(r[x], r[y])] }));
  return {
    from: rows[0].ts,
    to: rows.at(-1).ts + 1,
    truth: toSeconds(rows, "gx", "gy"),
    est: toSeconds(rows.filter((r) => r.saved), "est_x", "est_y"),
  };
}
