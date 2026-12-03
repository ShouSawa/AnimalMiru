// evaluate/evaluate_test.go
package evaluate

import (
	"encoding/json"
	"math"
	"testing"
	"time"

	"github.com/ShouSawa/AnimalMiru/backend/estimator"
	"github.com/ShouSawa/AnimalMiru/backend/samples"
)

func near(t *testing.T, name string, got, want float64) {
	t.Helper()
	if math.Abs(got-want) > 1e-9 {
		t.Errorf("%s: got %v, want %v", name, got, want)
	}
}

// 0秒・4秒・8秒の通過点．τ=7.5 は2点目と3点目の間の 0.875 の位置
var way = [][3]int{{30, 30, 0}, {38, 30, 4}, {38, 38, 8}}

func TestTruthAt(t *testing.T) {
	p, ok := truthAt(estimator.DefaultGrid(), way, 7.5)
	if !ok {
		t.Fatal("通過点の時間内なのに ok=false")
	}
	near(t, "x", p.X, 4.25)
	near(t, "y", p.Y, 0.25+0.875*4)
	near(t, "dir_y", p.DirY, 1)
	near(t, "speed", p.Speed, 1)
	if _, ok := truthAt(estimator.DefaultGrid(), way, 8.5); ok {
		t.Error("通過点の時間外は ok=false にする")
	}
}

func TestStats(t *testing.T) {
	s := summarizeValues([]float64{10, 1, 9, 2, 8, 3, 7, 4, 6, 5})
	near(t, "mean", float64(s.Mean), 5.5)
	near(t, "median", float64(s.Median), 5.5)
	near(t, "p90", float64(s.P90), 9)
	near(t, "rmse", float64(s.RMSE), math.Sqrt(38.5))
	near(t, "spearman", spearman([]float64{1, 2, 3, 4}, []float64{1, 4, 9, 16}), 1)
}

func TestZoneAndCompass(t *testing.T) {
	if zoneOf(-14, -14) != 0 || zoneOf(0, 0) != 4 || zoneOf(14, 14) != 8 {
		t.Error("区画の番号が違う")
	}
	if compass(1, 0) != "東" || compass(0, 1) != "北" || compass(-1, 0) != "西" || compass(0, -1) != "南" {
		t.Error("方向が違う")
	}
	s := scoreZones([][2]int{{0, 0}, {0, 1}, {8, 8}, {8, 0}})
	near(t, "accuracy", float64(s.Accuracy), 0.5)
	near(t, "adjacent", float64(s.Adjacent), 0.75)
	// 偶然の一致は 0.5×0.5 + 0.5×0.25 = 0.375
	near(t, "kappa", float64(s.Kappa), (0.5-0.375)/(1-0.375))
}

func input(rows []samples.Row) Input {
	var cal [12]estimator.SensorCal
	for k := range cal {
		cal[k] = estimator.SensorCal{Noise: 20, Upper: 120}
	}
	return Input{
		Trial:     Trial{Title: "t", ConfigID: 1, Start: 1_800_000_000, MarginSec: 5},
		Waypoints: way, Grid: estimator.DefaultGrid(), Params: estimator.DefaultParams(), Cal: cal, Rows: rows,
	}
}

func TestRunWithoutData(t *testing.T) {
	result := Run([]Input{input(nil), input(nil)})
	rep := result.Trials[0]
	if rep.Seconds != 8 || rep.EmptySeconds != 10 || rep.Saved != 0 || len(rep.Rows) != 18 || len(result.Pooled) != 1 {
		t.Errorf("秒数が違う: %+v", rep)
	}
	// 推定が1秒も無くても NaN は null になり，JSONにできる
	if _, err := json.Marshal(result); err != nil {
		t.Fatal(err)
	}
}

func TestRunWithData(t *testing.T) {
	in := input(nil)
	// 開始から2秒の間，0002の3センサに反応がある
	for ms := 315; ms < 2000; ms += 350 {
		for _, id := range []string{"A1", "A2", "A3"} {
			in.Rows = append(in.Rows, samples.Row{
				NodeID: "0002", SensorID: id, NodeTs: time.UnixMilli(in.Trial.Start*1000 + int64(ms)),
				Values: []int{50, 50, 50, 50, 50, 150, 150, 150, 150, 50 + ms%7},
			})
		}
	}
	rep := Run([]Input{in}).Trials[0]
	if rep.Saved == 0 || rep.FalseSeconds != 0 {
		t.Fatalf("saved=%d false=%d", rep.Saved, rep.FalseSeconds)
	}
	near(t, "detection", float64(rep.Detection), float64(rep.Saved)/8)
	if rep.Methods[0].Error.N != rep.Saved || !finite(float64(rep.Methods[0].Error.Median)) {
		t.Errorf("誤差が求まらない: %+v", rep.Methods[0].Error)
	}
	if rep.MeanP1m <= 0 || rep.UniformP1m <= 0 || rep.UniformP1m > 0.005 {
		t.Errorf("P1m=%v uniform=%v", rep.MeanP1m, rep.UniformP1m)
	}
	if _, err := json.Marshal(rep); err != nil {
		t.Fatal(err)
	}
}
