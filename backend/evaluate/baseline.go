// evaluate/baseline.go
package evaluate

import "github.com/ShouSawa/AnimalMiru/backend/estimator"

// fovCentroids はセンサごとの視野（格子内のセル）の重心を返す
func fovCentroids(g estimator.Grid, p estimator.Params) (c [12][2]float64) {
	for k, s := range estimator.Sensors(p.NodeSpacingM) {
		n := 0
		for i := 0; i < g.N(); i++ {
			x, y := g.Center(i)
			if _, in := estimator.InView(s, x, y, p); in {
				c[k][0] += x
				c[k][1] += y
				n++
			}
		}
		if n > 0 {
			c[k][0] /= float64(n)
			c[k][1] /= float64(n)
		}
	}
	return c
}

// addBaselines は比較対象の推定位置を行に加える．
// 視野の重心は各センサの視野の重心を s_k で重み付けした点（s_k がすべて0なら中心）．
// noPred は予測ステップを使わず，その秒の観測だけで一様な信念を更新したもの
func addBaselines(s *Second, g estimator.Grid, ft estimator.Features, noPred []float64, centroids [12][2]float64) {
	var x, y, weight float64
	for _, o := range ft.Obs {
		x += o.S * centroids[o.K][0]
		y += o.S * centroids[o.K][1]
		weight += o.S
	}
	if weight > 0 {
		x, y = x/weight, y/weight
	}
	s.CentroidX, s.CentroidY = Num(x), Num(y)

	sum := estimator.Summarize(noPred, g)
	s.NpEstX, s.NpEstY, s.NpMeanX, s.NpMeanY = Num(sum.EstX), Num(sum.EstY), Num(sum.MeanX), Num(sum.MeanY)
	s.NpZone = bestZone(noPred, g)
}
