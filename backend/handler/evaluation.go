// handler/evaluation.go
package handler

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"slices"

	"github.com/ShouSawa/AnimalMiru/backend/evaluate"
	"github.com/ShouSawa/AnimalMiru/backend/repository"
)

const (
	maxTrials    = 20
	maxMarginSec = 600
)

// ServeEvaluation は POST /api/evaluation（本文 {"trials": [...]}）のHTTPハンドラを返す。
// 正解経路と推定経路を比較した結果を返す。DBは読むだけで何も書かない
func ServeEvaluation() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Trials []evaluate.Trial `json:"trials"`
		}
		if r.Method != http.MethodPost || json.NewDecoder(r.Body).Decode(&body) != nil ||
			len(body.Trials) == 0 || len(body.Trials) > maxTrials {
			http.Error(w, fmt.Sprintf("試行は1〜%d件で指定してください", maxTrials), http.StatusBadRequest)
			return
		}
		routes, err := repository.ListRoutes()
		if err != nil {
			log.Printf("正解経路の取得失敗: %v", err)
			http.Error(w, "internal server error", http.StatusInternalServerError)
			return
		}

		inputs := make([]evaluate.Input, 0, len(body.Trials))
		for _, t := range body.Trials {
			in, err := loadInput(t, routes)
			if err != nil {
				log.Printf("経路比較の準備失敗 title=%s: %v", t.Title, err)
				http.Error(w, fmt.Sprintf("「%s」: %v", t.Title, err), http.StatusBadRequest)
				return
			}
			inputs = append(inputs, in)
		}

		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(evaluate.Run(inputs)); err != nil {
			log.Printf("経路比較の結果の送信失敗: %v", err)
		}
	}
}

// loadInput は試行の正解経路，推定の設定，センサの生データを読む
func loadInput(t evaluate.Trial, routes []repository.Route) (evaluate.Input, error) {
	in := evaluate.Input{Trial: t}
	i := slices.IndexFunc(routes, func(r repository.Route) bool { return r.RouteID == t.RouteID })
	if i < 0 {
		return in, fmt.Errorf("正解経路（route_id=%d）がありません", t.RouteID)
	}
	in.Waypoints = routes[i].Waypoints
	if len(in.Waypoints) < 2 {
		return in, fmt.Errorf("正解経路の通過点は2点以上必要です")
	}
	duration := in.Waypoints[len(in.Waypoints)-1][2] - in.Waypoints[0][2]
	if t.MarginSec < 0 || t.MarginSec > maxMarginSec || duration+2*t.MarginSec > maxRecalcRangeSec {
		return in, fmt.Errorf("余白は0〜%d秒，全体は%d秒以内にしてください", maxMarginSec, maxRecalcRangeSec)
	}

	var err error
	if in.Params, in.Grid, in.Cal, err = repository.LoadEstimator(t.ConfigID); err != nil {
		return in, err
	}
	in.Rows, err = repository.GetRows(evaluate.RowRange(t, in.Waypoints, in.Params))
	return in, err
}
