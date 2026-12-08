import styles from "./CompareArea.module.css";
import Table from "./Table";
import LineChart from "./LineChart";
import GroupChart from "./GroupChart";
import { niceMax } from "./scale";
import { num, percent } from "./format";
import { METHODS } from "./methods";

const BLUE = "#2a78d6"; // 事後平均（mean）
const ORANGE = "#eb6834"; // 最大点（est）
const CDF_STEP_M = 0.25; // サーバーの累積分布の横軸の刻み

// E(Δ) が最小になる Δ
const bestDelta = (delay, key) =>
  delay.reduce((best, d) => (d[key] !== null && (best === null || d[key] < best[key]) ? d : best), null)?.delta ?? null;

// 手法の比較、偏り、時刻ずれ、視野の数ごとの誤差（A1〜A7とベースライン）。
// method はフィールドに推定位置を表示する手法で、「適用」のチェックで onMethod に伝える
export default function PointSection({ report, method, onMethod }) {
  const { methods, bias, delay, by_cover: byCover } = report;
  // フィールドに経路を表示できるのは、1秒1行の表がある1試行の結果だけ
  const selectable = Boolean(report.rows);
  const cdf = (method, key, color, label) => ({
    label,
    color,
    dashed: key === "cdf_all",
    points: method[key].map((v, i) => [i * CDF_STEP_M, v]),
  });

  return (
    <div className={styles.section}>
      <div className={styles.heading}>手法の比較（ユークリッド誤差）</div>
      <Table
        head={["手法", ...(selectable ? ["適用"] : []), "中央値[m]", "平均[m]", "RMSE[m]", "90%点[m]", "最大[m]", "平均IG[bit]", "区画正解率", "隣まで許す", "κ", "説明"]}
        rows={methods.map((m) => [
          m.name,
          // 常にどれか1つだけがチェックされる
          ...(selectable
            ? [<input type="checkbox" aria-label={`${m.name}を適用`} checked={m.name === method} onChange={() => onMethod(m.name)} />]
            : []),
          num(m.error.median),
          num(m.error.mean),
          num(m.error.rmse),
          num(m.error.p90),
          num(m.error.max),
          num(m.mean_ig),
          percent(m.zone.accuracy),
          percent(m.zone.adjacent),
          num(m.zone.kappa),
          <div className={styles.explain}>{METHODS[m.name].note}</div>,
        ])}
      />

      <div className={styles.heading}>偏りと追従の遅れ</div>
      <Table
        head={["推定位置", "平均誤差x[m]", "平均誤差y[m]", "中心への引き寄せ[m]", "進行方向[m]", "横方向[m]", "横方向の大きさ[m]", "遅れ[秒]", "Δ*[秒]"]}
        rows={bias.map((b) => [
          b.name,
          num(b.x),
          num(b.y),
          num(b.pull),
          num(b.along),
          num(b.cross),
          num(b.abs_cross),
          num(b.lag_sec),
          num(bestDelta(delay, b.name), 1),
        ])}
      />
      <p className={styles.note}>
        引き寄せと進行方向は負なら「中心寄り」「後ろ（遅れ）」。Δ* は時刻をずらしたときに誤差の中央値が最小になる Δ。主結果は Δ=0 です。
      </p>

      <div className={styles.charts}>
        <LineChart
          title="誤差の累積分布"
          xLabel="誤差 r [m]"
          yLabel="r 以内の割合"
          xDomain={[0, 15]}
          xTicks={[0, 3, 6, 9, 12, 15].map((v) => ({ value: v, label: v }))}
          yMax={1}
          caption="誤差が r m以内に収まった秒の割合。曲線が左上にあるほど高精度で、高さ0.5の位置の r が中央値、0.9の位置が90%点。実線は推定が出た秒、破線は全秒が分母（破線の上限は検出率）。"
          series={[
            cdf(methods[0], "cdf_saved", BLUE, "mean（推定がある秒）"),
            cdf(methods[1], "cdf_saved", ORANGE, "est（推定がある秒）"),
            cdf(methods[0], "cdf_all", BLUE, "mean（全秒）"),
            cdf(methods[1], "cdf_all", ORANGE, "est（全秒）"),
          ]}
        />
        <LineChart
          title="時刻ずれの感度"
          xLabel="Δ [秒]（正は推定が遅れていると仮定）"
          yLabel="誤差の中央値 [m]"
          xDomain={[delay[0].delta, delay.at(-1).delta]}
          xTicks={delay.filter((d) => Number.isInteger(d.delta)).map((d) => ({ value: d.delta, label: d.delta }))}
          yMax={niceMax(delay.flatMap((d) => [d.mean, d.est]))}
          caption="推定が Δ 秒遅れていると仮定し、推定位置を Δ 秒前の正解位置と比べたときの誤差の中央値。谷が0より右にあれば、推定はその秒数ほど遅れている。比べる相手が正解経路の時間外になる秒は除く。主結果は Δ=0。"
          series={[
            { label: "mean", color: BLUE, points: delay.map((d) => [d.delta, d.mean]) },
            { label: "est", color: ORANGE, points: delay.map((d) => [d.delta, d.est]) },
          ]}
        />
        <GroupChart
          box
          title="視野の数ごとの誤差（mean）"
          xLabel="正解位置を視野に入れているセンサの数"
          yLabel="誤差 [m]"
          groups={byCover}
          caption="正解位置を視野に入れているセンサの数で秒を分けた、誤差の分布。箱の下端が25%点、太線が中央値、上端が75%点、ひげが最小と最大。数字はその区分の秒数。"
        />
      </div>
      <Table
        head={["視野の数", "秒数", "中央値[m]", "90%点[m]"]}
        rows={byCover.map((g) => [g.label, g.error.n, num(g.error.median), num(g.error.p90)])}
      />
    </div>
  );
}
