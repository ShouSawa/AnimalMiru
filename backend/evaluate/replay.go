// evaluate/replay.go
package evaluate

import (
	"math"
	"sort"
	"time"

	"github.com/ShouSawa/AnimalMiru/backend/estimator"
	"github.com/ShouSawa/AnimalMiru/backend/runner"
	"github.com/ShouSawa/AnimalMiru/backend/samples"
)

// run は1試行の計算結果
type run struct {
	trial Trial
	way   [][3]int
	grid  estimator.Grid
	secs  []Second
}

// span は評価表にする窓の開始の範囲を，開始時刻からの秒 [from, to) で返す
func span(t Trial, way [][3]int) (from, to int) {
	return way[0][2] - t.MarginSec, way[len(way)-1][2] + t.MarginSec
}

// RowRange は1試行の計算に必要な sensor_reading の node_timestamp の範囲を返す
func RowRange(t Trial, way [][3]int, p estimator.Params) (time.Time, time.Time) {
	from, to := span(t, way)
	start := time.Unix(t.Start+int64(from)-runner.PastWarmupSec, 0)
	end := time.Unix(t.Start+int64(to)+int64(p.WindowSec), 0)
	return samples.QueryRange(start, end)
}

// mapQ は信念を地図表示用の 0〜255 の配列にする（確率がすべて0なら nil）．
// []uint8 だとJSONがbase64になるので []int にする
func mapQ(bel []float64) []int {
	q, err := estimator.QuantizeMap(bel)
	if err != nil {
		return nil
	}
	values := make([]int, len(q))
	for i, v := range q {
		values[i] = int(v)
	}
	return values
}

// replay は範囲経路計算と同じく，少し前から一様な信念で1秒ずつ進めて評価表を作る
func replay(in Input) run {
	exp := estimator.Expected(in.Grid, in.Params)
	centroids := fovCentroids(in.Grid, in.Params)
	filter := estimator.NewFilter(in.Grid, in.Params)
	window := time.Duration(in.Params.WindowSec) * time.Second
	from, to := span(in.Trial, in.Waypoints)
	r := run{trial: in.Trial, way: in.Waypoints, grid: in.Grid}

	for k := from - runner.PastWarmupSec; k < to; k++ {
		T := time.Unix(in.Trial.Start+int64(k), 0)
		lo, hi := samples.QueryRange(T, T.Add(window))
		// NodeTs が昇順なので，二分探索で [lo, hi) の行を切り出す
		i := sort.Search(len(in.Rows), func(i int) bool { return !in.Rows[i].NodeTs.Before(lo) })
		j := sort.Search(len(in.Rows), func(i int) bool { return !in.Rows[i].NodeTs.Before(hi) })
		samps := samples.Collect(samples.DropDuplicates(in.Rows[i:j]), T, T.Add(window))
		ft := estimator.BuildFeatures(runner.ToStats(samps), in.Cal, in.Params)
		bel, saved := filter.Step(ft)
		if k < from {
			continue
		}

		// 推定の1行は窓の結果なので，正解は窓の中央の時刻と比べる
		tau := float64(k) + float64(in.Params.WindowSec)/2
		s := newSecond(k, T.Unix(), tau)
		truth, inside := truthAt(in.Grid, in.Waypoints, tau)
		s.Inside, s.Saved = inside, saved
		if inside {
			s.GX, s.GY, s.Speed = Num(truth.X), Num(truth.Y), Num(truth.Speed)
			s.DirX, s.DirY = Num(truth.DirX), Num(truth.DirY)
			s.NCover = coverCount(in.Params, truth.X, truth.Y)
			s.ZoneTrue = zoneOf(truth.X, truth.Y)
		}
		if saved {
			sum := estimator.Summarize(bel, in.Grid)
			s.EstX, s.EstY, s.MeanX, s.MeanY = Num(sum.EstX), Num(sum.EstY), Num(sum.MeanX), Num(sum.MeanY)
			s.Radius90 = Num(estimator.Radius90(bel, in.Grid, sum.EstX, sum.EstY))
			s.Entropy = Num(estimator.Entropy(bel))
			s.ZoneEst = bestZone(bel, in.Grid)
			noPred := estimator.Update(in.Grid.Uniform(), ft.Obs, exp, in.Params)
			addBaselines(&s, in.Grid, ft, noPred, centroids)
			if inside {
				s.ErrEst = Num(math.Hypot(sum.EstX-truth.X, sum.EstY-truth.Y))
				s.ErrMean = Num(math.Hypot(sum.MeanX-truth.X, sum.MeanY-truth.Y))
				addProbability(&s, in.Grid, bel, noPred)
				s.MapQ, s.NpMapQ = mapQ(bel), mapQ(noPred)
			}
		}
		r.secs = append(r.secs, s)
	}
	return r
}
