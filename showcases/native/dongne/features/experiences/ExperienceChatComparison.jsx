const labels = { durationMinutes: '체험 시간', preparations: '준비물', trialDays: '체험 기간', price: '비용', sessions: '횟수', distance: '직선거리', eligibility: '신청 조건', schedule: '일정', application: '신청 방법' }

export default function ExperienceChatComparison({ comparison }) {
  if (!comparison) return null
  return <div className="assistant-comparison">
    <table aria-label="체험 비교"><thead><tr><th scope="col">체험</th>{comparison.columns.map(field => <th scope="col" key={field}>{labels[field] || field}</th>)}</tr></thead>
      <tbody>{comparison.rows.map(row => <tr key={row.experienceId}><th scope="row">{row.title}</th>{row.cells.map((cell, index) => <td key={comparison.columns[index]}>{cell}</td>)}</tr>)}</tbody>
    </table><p>{comparison.conclusion}</p>
  </div>
}
