import styles from "./CompareArea.module.css";
import Table from "./Table";
import LineChart from "./LineChart";
import GroupChart from "./GroupChart";
import { niceMax } from "./scale";
import { num, percent } from "./format";

const BLUE = "#2a78d6"; // 事後平均（mean）
const ORANGE = "#eb6834"; // 最大点（est）
const CDF_STEP_M = 0.25; // サーバーの累積分布の横軸の刻み

// E(Δ) が最小になる Δ
const bestDelta = (delay, key) =>
  delay.reduce((best, d) => (d[key] !== null && (best === null || d[key] < best[key]) ? d : best), null)?.delta ?? null;

// 手法の比較、偏り、時刻ずれ、視野の数ごとの誤差（A1〜A7とベースライン）
export default function PointSection({ report }) {
  const { methods, bias, delay, by_cover: byCover } = report;
  const cdf = (method, key, color, label) => ({
    label,
    color,
    dashed: key === "cdf_all",
    points: method[key].map((v, i) => [i * CDF_STEP_M, v]),
  });

  return (
    <div className={styles.section}>
      <div className={styles.heading}>手法の比較（点の誤差）</div>
      <Table
        head={["手法", "中央値[m]", "平均[m]", "RMSE[m]", "90%点[m]", "最大[m]", "平均IG[bit]", "区画正解率", "隣まで許す", "κ"]}
        rows={methods.map((m) => [
          m.name,
          num(m.error.median),
          num(m.error.mean),
          num(m.error.rmse),
          num(m.error.p90),
          num(m.error.max),
          num(m.mean_ig),
          percent(m.zone.accuracy),
          percent(m.zone.adjacent),
          num(m.zone.kappa),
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
          xDomain={[-3, 3]}
          xTicks={[-3, -2, -1, 0, 1, 2, 3].map((v) => ({ value: v, label: v }))}
          yMax={niceMax(delay.flatMap((d) => [d.mean, d.est]))}
          series={[
            { label: "mean", color: BLUE, points: delay.map((d) => [d.delta, d.mean]) },
            { label: "est", color: ORANGE, points: delay.map((d) => [d.delta, d.est]) },
          ]}
        />
        <GroupChart box title="視野の数ごとの誤差（mean）" xLabel="正解位置を視野に入れているセンサの数" yLabel="誤差 [m]" groups={byCover} />
      </div>
      <Table
        head={["視野の数", "秒数", "中央値[m]", "90%点[m]"]}
        rows={byCover.map((g) => [g.label, g.error.n, num(g.error.median), num(g.error.p90)])}
      />
    </div>
  );
}
