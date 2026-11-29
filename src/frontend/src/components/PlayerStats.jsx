export default function PlayerStats({ stats }) {
  if (!stats) {
    return null
  }

  let rankLabel = '-'
  if (stats.rank) {
    rankLabel = '#' + stats.rank
  }

  return (
    <div className="d-flex gap-4 mt-2">
      <div className="text-center">
        <div className="fs-5 fw-bold accent-neon">{stats.wins}</div>
        <div className="small text-body-secondary">Wins</div>
      </div>
      <div className="text-center">
        <div className="fs-5 fw-bold accent-neon">{rankLabel}</div>
        <div className="small text-body-secondary">Rank</div>
      </div>
    </div>
  )
}
