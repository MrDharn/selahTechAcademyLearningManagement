interface MonthlyBarChartProps {
  chartTitle: string;
  bars: { label: string; value: number; valueLabel: string }[];
}

/** A small, dependency-free bar chart (plain CSS). Bars are scaled to the largest value. */
export function MonthlyBarChart({ chartTitle, bars }: MonthlyBarChartProps) {
  const largestValue = Math.max(1, ...bars.map((bar) => bar.value));
  const hasAnyData = bars.some((bar) => bar.value > 0);
  return (
    <div className="card monthly-bar-chart">
      <h3>{chartTitle}</h3>
      {!hasAnyData && <p className="muted-text">Nothing in the last {bars.length} months yet.</p>}
      <div className="monthly-bar-chart__bars" role="img" aria-label={`${chartTitle}: ${bars.map((bar) => `${bar.label} ${bar.valueLabel}`).join(', ')}`}>
        {bars.map((bar) => (
          <div key={bar.label} className="monthly-bar-chart__column">
            <span className="monthly-bar-chart__value">{bar.value > 0 ? bar.valueLabel : ''}</span>
            <div className="monthly-bar-chart__bar" style={{ height: `${(bar.value / largestValue) * 100}%` }} />
            <span className="monthly-bar-chart__label">{bar.label.split(' ')[0]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
