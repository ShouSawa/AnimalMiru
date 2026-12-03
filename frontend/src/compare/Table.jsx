import styles from "./CompareArea.module.css";

// head は見出しの配列、rows は1列目を行の見出しにした文字列の2次元配列
export default function Table({ head, rows }) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...cells], i) => (
            <tr key={i}>
              <th>{label}</th>
              {cells.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
