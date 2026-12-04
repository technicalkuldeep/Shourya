export function DailyProductivity({ academicDone, academicTotal, personalDone, personalTotal }: {
  academicDone: number; academicTotal: number; personalDone: number; personalTotal: number
}) {
  const done = academicDone + personalDone
  const total = academicTotal + personalTotal
  const percent = total ? Math.round(done / total * 100) : 0
  return <section className="surface prep-panel daily-productivity" aria-labelledby="daily-productivity-heading">
    <div className="prep-heading"><div><h2 id="daily-productivity-heading">Today’s Productivity</h2><p>{done} completed · {total - done} pending</p></div><strong>{percent}%</strong></div>
    <progress max={100} value={percent} aria-label={percent + "% of daily targets completed"} />
    <div className="productivity-breakdown"><span>Academic <strong>{academicDone} / {academicTotal}</strong></span><span>Personal <strong>{personalDone} / {personalTotal}</strong></span></div>
  </section>
}
