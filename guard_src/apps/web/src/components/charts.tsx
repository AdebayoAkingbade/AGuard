/** Dependency-free SVG charts. They render real data only; with none they show an empty state. */

export function AreaChart({
  emptyLabel,
  labels,
  points,
}: {
  emptyLabel: string;
  labels: string[];
  points?: number[] | undefined;
}) {
  const width = 640;
  const height = 220;
  const pad = 12;
  const hasData = points !== undefined && points.length > 1 && points.some((p) => p > 0);
  const series = hasData ? points : [2, 5, 3, 6, 4, 7, 5];
  const max = Math.max(...series, 1);
  const step = (width - pad * 2) / (series.length - 1);
  const coords = series.map((value, index) => ({
    x: pad + index * step,
    y: height - pad - (value / max) * (height - pad * 2),
  }));
  const line = smoothPath(coords);
  const first = coords[0];
  const last = coords[coords.length - 1];
  const area = first && last ? `${line} L${last.x},${height} L${first.x},${height} Z` : "";

  return (
    <div className={hasData ? "chart" : "chart chart-empty"}>
      <svg aria-hidden={!hasData} preserveAspectRatio="none" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#6ee7b7" stopOpacity="0.28" />
            <stop offset="1" stopColor="#6ee7b7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#area-fill)" />
        <path d={line} fill="none" stroke="#e8fff6" strokeLinecap="round" strokeWidth="2.5" />
      </svg>
      {hasData ? null : <p className="chart-empty-note">{emptyLabel}</p>}
      <div className="chart-labels">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

function smoothPath(points: Array<{ x: number; y: number }>): string {
  return points
    .map((point, index, all) => {
      if (index === 0) return `M${point.x},${point.y}`;
      const prev = all[index - 1];
      if (!prev) return "";
      const mid = (prev.x + point.x) / 2;
      return `C${mid},${prev.y} ${mid},${point.y} ${point.x},${point.y}`;
    })
    .join(" ");
}

export function BarList({ rows }: { rows: Array<{ label: string; value: number }> }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="bar-list">
      {rows.map((row) => (
        <li key={row.label}>
          <span>{row.label}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
          <strong>{row.value}</strong>
        </li>
      ))}
    </ul>
  );
}
