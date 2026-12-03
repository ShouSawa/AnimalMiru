// 値の最大以上で、目盛りが切りのよい値になる軸の上限を返す（値がなければ 5）
export function niceMax(values) {
  const max = Math.max(0, ...values.filter((v) => v !== null));
  if (max === 0) return 5;
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].find((m) => m * unit >= max) * unit;
}
