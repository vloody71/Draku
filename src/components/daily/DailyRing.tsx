/** how much of today's daily is done, as a ring that fills, with the count in the middle */
export default function DailyRing({ done, total, size = 120 }: { done: number; total: number; size?: number }) {
  const r = 50
  const c = 2 * Math.PI * r
  return (
    <svg className="dring" viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`${done} of ${total} done today`}>
      <circle className="dring__bg" cx={60} cy={60} r={r} />
      <circle className="dring__fg" cx={60} cy={60} r={r} strokeDasharray={c} strokeDashoffset={c * (1 - done / total)} transform="rotate(-90 60 60)" />
      <text className="dring__n num" x={60} y={62}>
        {done}/{total}
      </text>
      <text className="dring__l" x={60} y={82}>
        done
      </text>
    </svg>
  )
}
