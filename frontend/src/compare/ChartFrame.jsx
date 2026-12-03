import { useRef } from "react";
import styles from "./CompareArea.module.css";
import { saveSvg } from "./download";

const WIDTH = 480;
const PLOT_HEIGHT = 220;
const LEFT = 48;
const RIGHT = 16;
const LEGEND_ROW = 16;
const Y_TICKS = 5;

// グラフの共通部分（題名、凡例、軸、目盛り、解説文、SVG保存）。children は (x, y) => 座標の変換を受け取って中身を描く。
// 保存したSVGがそのまま使えるように、見た目はCSSではなく属性で指定する
export default function ChartFrame({ title, xLabel, yLabel, xDomain, xTicks, yMax, caption, legend = [], children }) {
  const svgRef = useRef(null);
  const top = 32 + Math.ceil(legend.length / 2) * LEGEND_ROW;
  const bottom = top + PLOT_HEIGHT;
  const plotWidth = WIDTH - LEFT - RIGHT;
  const x = (v) => LEFT + ((v - xDomain[0]) / (xDomain[1] - xDomain[0])) * plotWidth;
  const y = (v) => bottom - (v / yMax) * PLOT_HEIGHT;

  return (
    <div className={styles.chart}>
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${WIDTH} ${bottom + 40}`}
        fontFamily="sans-serif"
        fontSize="11"
        fill="#333"
      >
        <rect width="100%" height="100%" fill="white" />
        <text x="12" y="18" fontSize="13" fontWeight="bold">
          {title}
        </text>
        {legend.map((item, i) => (
          <g key={item.label} transform={`translate(${LEFT + (i % 2) * 210}, ${34 + Math.floor(i / 2) * LEGEND_ROW})`}>
            <line x1="0" x2="24" stroke={item.color} strokeWidth="2" strokeDasharray={item.dashed ? "5 3" : undefined} />
            <text x="30" y="4">
              {item.label}
            </text>
          </g>
        ))}
        {Array.from({ length: Y_TICKS + 1 }, (_, i) => (yMax * i) / Y_TICKS).map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(v)} y2={y(v)} stroke="#e5e5e5" />
            <text x={LEFT - 6} y={y(v) + 4} textAnchor="end">
              {Number(v.toFixed(2))}
            </text>
          </g>
        ))}
        {xTicks.map(({ value, label }) => (
          <text key={value} x={x(value)} y={bottom + 16} textAnchor="middle">
            {label}
          </text>
        ))}
        <line x1={LEFT} x2={WIDTH - RIGHT} y1={bottom} y2={bottom} stroke="#888" />
        <text x={LEFT + plotWidth / 2} y={bottom + 34} textAnchor="middle">
          {xLabel}
        </text>
        <text transform={`translate(14, ${top + PLOT_HEIGHT / 2}) rotate(-90)`} textAnchor="middle">
          {yLabel}
        </text>
        {children(x, y)}
      </svg>
      <p className={styles.note}>{caption}</p>
      <button className={styles.subButton} onClick={() => saveSvg(svgRef.current, `${title}.svg`)}>
        SVGを保存
      </button>
    </div>
  );
}
