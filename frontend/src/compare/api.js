import { checkOk } from "../estimate/configApi";

// 試行の一覧の正解経路と推定経路を比較する: { trials: [結果], pooled: [config_id ごとのまとめ] }
export async function postEvaluation(trials) {
  const res = await fetch("/api/evaluation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trials }),
  });
  return (await checkOk(res)).json();
}
