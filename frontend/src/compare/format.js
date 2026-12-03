// サーバーは値が無いこと（推定が1秒も無いなど）を null で返す
export const num = (v, digits = 2) => (v === null ? "—" : v.toFixed(digits));

export const percent = (v) => (v === null ? "—" : `${(100 * v).toFixed(1)}%`);
