// evaluate/report.go
package evaluate

// Report は1試行，または同じ config_id の全試行をまとめた結果
type Report struct {
	Title    string `json:"title"`
	ConfigID int    `json:"config_id"`

	// 検出
	Seconds      int `json:"seconds"` // 正解区間の秒数
	Saved        int `json:"saved"`   // そのうち推定がある秒数
	Detection    Num `json:"detection"`
	EmptySeconds int `json:"empty_seconds"` // 前後の誰もいない区間の秒数
	FalseSeconds int `json:"false_seconds"` // そのうち推定が出た秒数
	FalsePerMin  Num `json:"false_per_min"`

	// 点の誤差
	Methods []Method     `json:"methods"`
	Bias    []Bias       `json:"bias"`
	Delay   []DelayPoint `json:"delay"`
	ByCover []Group      `json:"by_cover"`

	// 確率としての評価
	R90Hit          Num      `json:"r90_hit"`
	Calibration     [][2]Num `json:"calibration"` // [水準α, 的中率]
	MeanP1m         Num      `json:"mean_p1m"`
	UniformP1m      Num      `json:"uniform_p1m"`
	MeanIG          Num      `json:"mean_ig"`
	MeanLS          Num      `json:"mean_ls"`
	MeanEntropy     Num      `json:"mean_entropy"`
	SpearmanRadius  Num      `json:"spearman_radius"`
	SpearmanEntropy Num      `json:"spearman_entropy"`
	ByRadius        []Group  `json:"by_radius"`

	// 実用上の指標
	Directions []Direction `json:"directions"`

	Rows []Second `json:"rows,omitempty"` // 1試行の結果だけに入れる1秒1行の評価表
}

var calibrationLevels = []float64{0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95}

// report は runs の秒をまとめて指標を求める
func report(title string, runs []run) Report {
	rep := Report{Title: title, ConfigID: runs[0].trial.ConfigID}
	var saved []Second
	for _, r := range runs {
		for _, s := range r.secs {
			switch {
			case !s.Inside:
				rep.EmptySeconds++
				if s.Saved {
					rep.FalseSeconds++
				}
			default:
				rep.Seconds++
				if s.Saved {
					saved = append(saved, s)
				}
			}
		}
		rep.Directions = append(rep.Directions, direction(r))
	}
	rep.Saved = len(saved)
	rep.Detection = Num(float64(rep.Saved) / float64(rep.Seconds))
	rep.FalsePerMin = Num(60 * float64(rep.FalseSeconds) / float64(rep.EmptySeconds))

	rep.Methods = scoreMethods(saved, rep.Seconds)
	rep.Bias = []Bias{bias("mean", saved, methods[0].of), bias("est", saved, methods[1].of)}
	rep.Delay = delayCurve(runs)
	rep.ByCover = groupBy(saved, []string{"0", "1", "2", "3以上"},
		func(s Second) int { return s.NCover }, func(s Second) Num { return s.ErrMean })
	rep.addProbability(saved)
	return rep
}

// addProbability は確率としての評価（B1〜B6）を求める
func (rep *Report) addProbability(saved []Second) {
	column := func(of func(Second) float64) []float64 {
		v := make([]float64, len(saved))
		for i, s := range saved {
			v[i] = of(s)
		}
		return v
	}
	ratio := func(ok func(Second) bool) Num {
		return Num(mean(column(func(s Second) float64 {
			if ok(s) {
				return 1
			}
			return 0
		})))
	}
	errEst := column(func(s Second) float64 { return float64(s.ErrEst) })
	radius := column(func(s Second) float64 { return float64(s.Radius90) })
	entropy := column(func(s Second) float64 { return float64(s.Entropy) })

	rep.R90Hit = ratio(func(s Second) bool { return s.ErrEst <= s.Radius90 })
	for _, a := range calibrationLevels {
		rep.Calibration = append(rep.Calibration, [2]Num{Num(a), ratio(func(s Second) bool { return float64(s.U) <= a })})
	}
	rep.MeanP1m = Num(mean(column(func(s Second) float64 { return float64(s.P1m) })))
	rep.UniformP1m = Num(mean(column(func(s Second) float64 { return s.uniform })))
	rep.MeanIG = Num(mean(column(func(s Second) float64 { return float64(s.IG) })))
	rep.MeanLS = Num(mean(column(func(s Second) float64 { return float64(s.LS) })))
	rep.MeanEntropy = Num(mean(entropy))
	rep.SpearmanRadius = Num(spearman(radius, errEst))
	rep.SpearmanEntropy = Num(spearman(entropy, errEst))
	rep.ByRadius = groupBy(saved, []string{"0〜2", "2〜4", "4〜6", "6〜8", "8〜10", "10以上"},
		func(s Second) int { return int(s.Radius90 / 2) }, func(s Second) Num { return s.ErrEst })
}
