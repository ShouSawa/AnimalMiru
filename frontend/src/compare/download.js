import { downloadCsv } from "../components/sensorCsv";

// 1秒1行の評価表をCSVで保存する（1列目はタイトル。値の無い欄は空にする。確率地図は出力しない）
export function saveRows(title, rows) {
  const keys = Object.keys(rows[0]).filter((k) => !k.endsWith("map_q"));
  const quoted = `"${title.replaceAll('"', '""')}"`;
  const lines = rows.map((row) => [quoted, ...keys.map((k) => row[k] ?? "")].join(","));
  downloadCsv([["title", ...keys].join(","), ...lines].join("\r\n") + "\r\n", `${title}_seconds.csv`);
}

// 画面のグラフ（SVG要素）をファイルに保存する
export function saveSvg(svg, fileName) {
  const text = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
