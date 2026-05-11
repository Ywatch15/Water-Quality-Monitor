'use client';

const cards = [
  {
    key: 'pH',
    label: 'pH',
    unit: '',
    decimals: 2,
    limit: 'WHO limit: 6.5 - 8.5',
    status: (value) => (value >= 6.5 && value <= 8.5 ? 'safe' : 'unsafe'),
  },
  {
    key: 'turbidity',
    label: 'Turbidity',
    unit: 'NTU',
    decimals: 2,
    limit: 'WHO limit: < 1 NTU',
    status: (value) => (value < 1 ? 'safe' : 'unsafe'),
  },
  {
    key: 'tds',
    label: 'TDS',
    unit: 'mg/L',
    decimals: 0,
    limit: 'WHO limit: < 600 mg/L',
    status: (value) => (value < 600 ? 'safe' : 'unsafe'),
  },
  {
    key: 'temperature',
    label: 'Temperature',
    unit: 'deg C',
    decimals: 1,
    limit: 'WHO limit: < 25 deg C',
    status: (value) => {
      if (value < 25) return 'safe';
      if (value <= 35) return 'moderate';
      return 'unsafe';
    },
  },
];

function formatValue(value, decimals) {
  if (value === undefined || value === null) return '--';
  return Number(value).toFixed(decimals);
}

function getTrend(current, previous) {
  if (!Number.isFinite(Number(current)) || !Number.isFinite(Number(previous))) {
    return { symbol: '—', className: 'trend-flat' };
  }

  if (Number(current) > Number(previous)) return { symbol: '▲', className: 'trend-up' };
  if (Number(current) < Number(previous)) return { symbol: '▼', className: 'trend-down' };
  return { symbol: '—', className: 'trend-flat' };
}

export default function LiveReadings({ reading, previousReading }) {
  return (
    <section className="reading-grid" aria-label="Live sensor readings">
      {cards.map((card) => {
        const value = reading?.[card.key];
        const previousValue = previousReading?.[card.key];
        const status = Number.isFinite(Number(value)) ? card.status(Number(value)) : 'offline';
        const trend = getTrend(value, previousValue);

        return (
          <article className={`instrument-card range-${status}`} key={card.key}>
            <div className="metric-label">{card.label}</div>
            <div className="metric-row">
              <div className="metric-value" key={`${card.key}-${value}`}>
                {formatValue(value, card.decimals)}
              </div>
              <span className={`trend-indicator ${trend.className}`}>{trend.symbol}</span>
            </div>
            <div className="metric-unit">{card.unit || 'sensor units'}</div>
            <div className="who-limit">{card.limit}</div>
          </article>
        );
      })}
    </section>
  );
}
