import styles from "./CompareArea.module.css";
import PointSection from "./PointSection";
import ProbSection from "./ProbSection";
import PracticalSection from "./PracticalSection";
import Table from "./Table";
import { saveRows } from "./download";
import { num, percent } from "./format";

// 1試行、または config_id ごとのまとめの結果
export default function Report({ report, method, onMethod }) {
  return (
    <>
      <div className={styles.section}>
        <div className={styles.heading}>検出</div>
        <Table
          head={["指標", "値"]}
          rows={[
            ["検出率", `${percent(report.detection)}（${report.saved} / ${report.seconds}秒）`],
            ["誤検出（誰もいない区間）", `${report.false_seconds} / ${report.empty_seconds}秒`],
            ["誤検出（1分あたり）", `${num(report.false_per_min, 1)}秒`],
          ]}
        />
        <p className={styles.note}>以下の誤差は、推定が出た秒（active=true）についての値です。</p>
        {report.rows && (
          <button className={styles.subButton} onClick={() => saveRows(report.title, report.rows)}>
            1秒1行の表をCSVで保存
          </button>
        )}
      </div>
      <PointSection report={report} method={method} onMethod={onMethod} />
      <ProbSection report={report} />
      <PracticalSection report={report} />
    </>
  );
}
