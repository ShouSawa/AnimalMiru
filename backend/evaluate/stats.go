// evaluate/stats.go
package evaluate

import (
	"math"
	"slices"
	"sort"
)

// Stats は値の要約．Q1，Q3，Min は箱ひげ図に使う
type Stats struct {
	N      int `json:"n"`
	Mean   Num `json:"mean"`
	RMSE   Num `json:"rmse"`
	Min    Num `json:"min"`
	Q1     Num `json:"q1"`
	Median Num `json:"median"`
	Q3     Num `json:"q3"`
	P90    Num `json:"p90"`
	Max    Num `json:"max"`
}

func mean(v []float64) float64 {
	sum := 0.0
	for _, x := range v {
		sum += x
	}
	return sum / float64(len(v)) // 空なら NaN
}

// quantile は昇順の値の q 分位点を，隣り合う値の線形補間で返す
func quantile(sorted []float64, q float64) float64 {
	if len(sorted) == 0 {
		return math.NaN()
	}
	pos := q * float64(len(sorted)-1)
	i := int(pos)
	if i+1 >= len(sorted) {
		return sorted[i]
	}
	return sorted[i] + (pos-float64(i))*(sorted[i+1]-sorted[i])
}

// summarizeValues は値の要約を返す．90%点は小さい順で ⌈0.9N⌉ 番目の値
func summarizeValues(v []float64) Stats {
	s := Stats{N: len(v), Mean: Num(mean(v)), RMSE: none, Min: none, Q1: none, Median: none, Q3: none, P90: none, Max: none}
	if len(v) == 0 {
		return s
	}
	sorted := slices.Clone(v)
	slices.Sort(sorted)
	squares := 0.0
	for _, x := range sorted {
		squares += x * x
	}
	s.RMSE = Num(math.Sqrt(squares / float64(len(v))))
	s.Min, s.Max = Num(sorted[0]), Num(sorted[len(v)-1])
	s.Q1, s.Median, s.Q3 = Num(quantile(sorted, 0.25)), Num(quantile(sorted, 0.5)), Num(quantile(sorted, 0.75))
	s.P90 = Num(sorted[(9*len(v)+9)/10-1])
	return s
}

// ranks は順位（同じ値は平均順位）を返す
func ranks(v []float64) []float64 {
	order := make([]int, len(v))
	for i := range order {
		order[i] = i
	}
	sort.Slice(order, func(a, b int) bool { return v[order[a]] < v[order[b]] })
	r := make([]float64, len(v))
	for i := 0; i < len(order); {
		j := i
		for j < len(order) && v[order[j]] == v[order[i]] {
			j++
		}
		for _, k := range order[i:j] {
			r[k] = float64(i+j+1) / 2
		}
		i = j
	}
	return r
}

// spearman は順位相関係数を返す（3点未満や値が一定のときは NaN）
func spearman(x, y []float64) float64 {
	if len(x) < 3 {
		return math.NaN()
	}
	rx, ry := ranks(x), ranks(y)
	mx, my := mean(rx), mean(ry)
	var xy, xx, yy float64
	for i := range rx {
		xy += (rx[i] - mx) * (ry[i] - my)
		xx += (rx[i] - mx) * (rx[i] - mx)
		yy += (ry[i] - my) * (ry[i] - my)
	}
	return xy / math.Sqrt(xx*yy)
}
