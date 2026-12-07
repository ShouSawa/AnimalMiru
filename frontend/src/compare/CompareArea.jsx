import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./CompareArea.module.css";
import TrialForm from "./TrialForm";
import Report from "./Report";
import useTrials from "./useTrials";
import compareSpan from "./span";
import { DEFAULT_METHOD } from "./methods";
import TimeSlider from "../components/TimeSlider";
import { postEvaluation } from "./api";
import { fetchRoutes } from "../correctRoute/routeApi";
import { fetchConfigs } from "../estimate/configApi";

const formatDateTime = (sec) => new Date(sec * 1000).toLocaleString("ja-JP");

// 正解経路と推定経路の比較。試行を登録して計算し、試行ごとと config_id ごとのまとめを表示する。
// onRoute: フィールドに表示する比較範囲と経路（compareSpan の値）に、バーの秒の推定位置 point を加えて伝える。
// 推定が無い秒の point は undefined。表示しないときは null。
// routeVisible は「フィールドに経路を表示」のON/OFFで、変えるときは onRouteVisible に伝える。
// onShowSpan: 計算したときと表示する結果を変えたときに、比較範囲 from, to（UNIX秒）を伝える
export default function CompareArea({ startSec, routeVisible, onRouteVisible, onRoute, onShowSpan }) {
  const [routes, setRoutes] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [trials, setTrials] = useTrials();
  // 計算結果の一覧（まとめを先に並べる）と、表示中の番号
  const [reports, setReports] = useState([]);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  // フィールドに推定位置を表示する手法
  const [method, setMethod] = useState(DEFAULT_METHOD);
  const span = useMemo(() => compareSpan(reports[shown], method), [reports, shown, method]);

  const [sliderTs, setSliderTs] = useState(0);
  // 表示する結果を切り替えても、バーの位置は比較範囲の中に収める
  const ts = span && Math.min(Math.max(sliderTs, span.from), span.to - 1);

  useEffect(() => {
    onRoute(routeVisible && span ? { ...span, point: span.est.find((s) => s.ts === ts) } : null);
  }, [onRoute, routeVisible, span, ts]);

  const reload = useCallback(() => {
    Promise.all([fetchRoutes(), fetchConfigs()])
      .then(([r, c]) => {
        setRoutes(r.routes);
        setConfigs(c.configs);
      })
      .catch((err) => console.error("経路比較の一覧取得失敗:", err));
  }, []);

  useEffect(reload, [reload]);

  // list の i 番目の結果を表示する。まとめの結果には比較範囲がないので、範囲は伝えない
  const showReport = (list, i) => {
    setShown(i);
    const next = compareSpan(list[i], method);
    if (next) onShowSpan(next.from, next.to);
  };

  const compare = async (targets) => {
    setBusy(true);
    setMessage("計算中…");
    try {
      const result = await postEvaluation(targets);
      const list = [...result.pooled, ...result.trials];
      setReports(list);
      // 経路をすぐフィールドに表示できるよう、まとめではなく最初の試行を選ぶ
      showReport(list, result.pooled.length);
      onRouteVisible(true);
      setSliderTs(0);
      setMessage("");
    } catch (err) {
      setMessage(`計算できませんでした: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  // 全試行の推定の設定を configId に書き換えて計算し直す
  const recalc = (configId) => {
    const next = trials.map((t) => ({ ...t, config_id: configId }));
    setTrials(next);
    compare(next);
  };

  const routeTitle =(id) => routes.find((r) => r.route_id === id)?.title ?? "（削除された経路）";

  return (
    <div className={styles.panel}>
      <div className={styles.title}>経路比較エリア</div>
      <TrialForm
        routes={routes}
        configs={configs}
        startSec={startSec}
        onFocusList={reload}
        onAdd={(trial) => setTrials((prev) => [...prev, trial])}
        onRecalc={recalc}
        recalcDisabled={busy || !trials.length}
      />

      <details className={styles.trials}>
        <summary>追加した試行（{trials.length}件）</summary>
        <ul>
          {trials.map((t, i) => (
            <li key={i}>
              <span>
                <b>{t.title}</b>：経路 {routeTitle(t.route_id)} ／ config_id {t.config_id} ／ 開始{" "}
                {formatDateTime(t.start)} ／ 余白 {t.margin_sec}秒
              </span>
              <button className={styles.subButton} onClick={() => setTrials((prev) => prev.filter((_, j) => j !== i))}>
                削除
              </button>
            </li>
          ))}
        </ul>
      </details>

      <div className={styles.actions}>
        <button className={styles.button} disabled={busy || !trials.length} onClick={() => compare(trials)}>
          比較を計算
        </button>
        {span && <TimeSlider from={span.from} to={span.to} value={ts} onChange={setSliderTs} />}
      </div>
      {message && <div className={styles.message}>{message}</div>}

      {reports.length > 0 && (
        <div className={styles.results}>
          <div className={styles.form}>
            <label className={styles.field}>
              表示する結果
              <select value={shown} onChange={(e) => showReport(reports, Number(e.target.value))}>
                {reports.map((r, i) => (
                  <option key={i} value={i}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>
            {span && (
              <>
                <span>比較開始：{formatDateTime(span.from)}</span>
                <span>比較終了：{formatDateTime(span.to)}</span>
                <label>
                  <input type="checkbox" checked={routeVisible} onChange={(e) => onRouteVisible(e.target.checked)} />
                  フィールドに経路を表示（青：正解／マゼンタ：{method}）
                </label>
              </>
            )}
          </div>
          <Report report={reports[shown]} method={method} onMethod={setMethod} />
        </div>
      )}
    </div>
  );
}
