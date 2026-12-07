import { useState } from "react";
import styles from "./CompareArea.module.css";

const DEFAULT_MARGIN_SEC = 30;

// UNIX秒を datetime-local の入力値（ブラウザの時刻の YYYY-MM-DDTHH:mm:ss）にする
const toInputValue = (sec) => {
  const d = new Date(sec * 1000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
};

// 比較する試行1件の入力欄。startSec は設定エリアで適用している表示開始時間（UNIX秒）。
// onFocusList は正解経路と設定の一覧を取り直す。
// onRecalc には「新設定で再計算」を押したときの config_id を伝える。recalcDisabled はそのボタンを押せない状態
export default function TrialForm({ routes, configs, startSec, onFocusList, onAdd, onRecalc, recalcDisabled }) {
  const [title, setTitle] = useState("");
  const [routeId, setRouteId] = useState("");
  const [configId, setConfigId] = useState("");
  const [start, setStart] = useState("");
  const [margin, setMargin] = useState(DEFAULT_MARGIN_SEC);
  const selectedConfig = configId || configs.find((c) => c.main)?.config_id || "";

  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd({
      title: title.trim(),
      route_id: Number(routeId),
      config_id: Number(selectedConfig),
      start: Math.floor(new Date(start).getTime() / 1000),
      margin_sec: Number(margin),
    });
    setTitle("");
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        タイトル
        <input value={title} required onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className={styles.field}>
        正解経路
        <select value={routeId} required onFocus={onFocusList} onChange={(e) => setRouteId(e.target.value)}>
          <option value="">選択してください</option>
          {routes.map((r) => (
            <option key={r.route_id} value={r.route_id}>
              {r.route_id}: {r.title}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        推定の設定（config_id）
        <select value={selectedConfig} required onFocus={onFocusList} onChange={(e) => setConfigId(e.target.value)}>
          {configs.map((c) => (
            <option key={c.config_id} value={c.config_id}>
              {c.config_id}: {c.name}
              {c.main ? "（main）" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        歩き始めた時刻（正解経路の 00:00）
        <input type="datetime-local" step="1" value={start} required onChange={(e) => setStart(e.target.value)} />
      </label>
      <button type="button" className={styles.subButton} onClick={() => setStart(toInputValue(startSec))}>
        表示開始時間を入れる
      </button>
      <label className={styles.field}>
        前後の誰もいない区間（秒）
        <input type="number" min="0" max="600" value={margin} required onChange={(e) => setMargin(e.target.value)} />
      </label>
      <button className={styles.button}>試行を追加</button>
      <button
        type="button"
        className={styles.button}
        disabled={recalcDisabled || !selectedConfig}
        onClick={() => onRecalc(Number(selectedConfig))}
      >
        新設定で再計算
      </button>
    </form>
  );
}
