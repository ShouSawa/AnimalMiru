// evaluate/truth.go
package evaluate

import (
	"math"

	"github.com/ShouSawa/AnimalMiru/backend/estimator"
)

// pose は正解の位置[m]，進行方向の単位ベクトル（停止中は0），速さ[m/s]
type pose struct {
	X, Y, DirX, DirY, Speed float64
}

// cellCenter は通過点のセルの中心座標[m]を返す
func cellCenter(g estimator.Grid, w [3]int) (x, y float64) {
	return g.Center(w[1]*g.Nx + w[0])
}

// truthAt は開始から tau 秒の正解位置を，前後の通過点の間を等速直線運動とみなして補間する．
// 通過点の時間の外は ok=false
func truthAt(g estimator.Grid, way [][3]int, tau float64) (p pose, ok bool) {
	for i := 0; i+1 < len(way); i++ {
		from, to := float64(way[i][2]), float64(way[i+1][2])
		if tau < from || tau > to {
			continue
		}
		x0, y0 := cellCenter(g, way[i])
		x1, y1 := cellCenter(g, way[i+1])
		r := (tau - from) / (to - from)
		p = pose{X: x0 + r*(x1-x0), Y: y0 + r*(y1-y0)}
		if length := math.Hypot(x1-x0, y1-y0); length > 0 {
			p.DirX, p.DirY, p.Speed = (x1-x0)/length, (y1-y0)/length, length/(to-from)
		}
		return p, true
	}
	return pose{}, false
}

// cellIndex は座標を含むセルの添字を返す（格子の外は端のセル）
func cellIndex(g estimator.Grid, x, y float64) int {
	ix := min(max(int(math.Floor((x-g.X0)/g.H)), 0), g.Nx-1)
	iy := min(max(int(math.Floor((y-g.Y0)/g.H)), 0), g.Ny-1)
	return iy*g.Nx + ix
}

// coverCount は点 (x, y) を視野に入れているセンサの数を返す
func coverCount(p estimator.Params, x, y float64) int {
	n := 0
	for _, s := range estimator.Sensors(p.NodeSpacingM) {
		if _, in := estimator.InView(s, x, y, p); in {
			n++
		}
	}
	return n
}
