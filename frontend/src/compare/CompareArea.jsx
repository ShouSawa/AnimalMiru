import { useCallback, useEffect, useState } from "react";
import styles from "./CompareArea.module.css";
import TrialForm from "./TrialForm";
import Report from "./Report";
import useTrials from "./useTrials";
import { postEvaluation } from "./api";
import { fetchRoutes } from "../correctRoute/routeApi";
import { fetchConfigs } from "../estimate/configApi";

// 正解経路と推定経路の比較。試行を登録して計算し、試行ごとと config_id ごとのまとめを表示する
export default function CompareArea({ startSec }) {
  const [routes, setRoutes] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [trials, setTrials] = useTrials();
  // 計算結果の一覧（まとめを先に並べる）と、表示中の番号
  const [reports, setReports] = useState([]);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const reload = useCallback(() => {
    Promise.all([fetchRoutes(), fetchConfigs()])
      .then(([r, c]) => {
        setRoutes(r.routes);
        setConfigs(c.configs);
      })
      .catch((err) => console.error("経路比較の一覧取得失敗:", err));
  }, []);

  useEffect(reload, [reload]);

  const compare = async () => {
    setBusy(true);
    setMessage("計算中…");
    try {
      const result = await postEvaluation(trials);
      setReports([...result.pooled, ...result.trials]);
      setShown(0);
      setMessage("");
    } catch (err) {
      setMessage(`計算できませんでした: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const routeTitle = (id) => routes.find((r) => r.route_id === id)?.title ?? "（削除された経路）";

  return (
    <div className={styles.panel}>
      <div className={styles.title}>経路比較エリア</div>
      <TrialForm
        routes={routes}
        configs={configs}
        startSec={startSec}
        onFocusList={reload}
        onAdd={(trial) => setTrials((prev) => [...prev, trial])}
      />

      <ul className={styles.trials}>
        {trials.map((t, i) => (
          <li key={i}>
            <span>
              <b>{t.title}</b>：経路 {routeTitle(t.route_id)} ／ config_id {t.config_id} ／ 開始{" "}
              {new Date(t.start * 1000).toLocaleString("ja-JP")} ／ 余白 {t.margin_sec}秒
            </span>
            <button className={styles.subButton} onClick={() => setTrials((prev) => prev.filter((_, j) => j !== i))}>
              削除
            </button>
          </li>
        ))}
      </ul>

      <button className={styles.button} disabled={busy || !trials.length} onClick={compare}>
        比較を計算
      </button>
      {message && <div className={styles.message}>{message}</div>}

      {reports.length > 0 && (
        <div className={styles.results}>
          <label className={styles.field}>
            表示する結果
            <select value={shown} onChange={(e) => setShown(Number(e.target.value))}>
              {reports.map((r, i) => (
                <option key={i} value={i}>
                  {r.title}
                </option>
              ))}
            </select>
          </label>
          <Report report={reports[shown]} />
        </div>
      )}
    </div>
  );
}
