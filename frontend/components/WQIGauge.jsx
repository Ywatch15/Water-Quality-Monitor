'use client';

function getNeedlePosition(wqi) {
  if (!Number.isFinite(Number(wqi))) return 0;
  return Math.min(Math.max((Number(wqi) / 350) * 100, 0), 100);
}

export default function WQIGauge({ reading, mlResult }) {
  const wqi = mlResult?.wqi ?? reading?.wqi;
  const label = mlResult?.consensus || reading?.label || 'Offline';
  const position = getNeedlePosition(wqi);

  return (
    <section className={`panel quality-panel status-${label.toLowerCase()}`}>
      <div className="panel-kicker">Weighted Arithmetic WQI</div>
      <div className="wqi-readout">{Number.isFinite(Number(wqi)) ? Number(wqi).toFixed(2) : '--'}</div>

      <div className="gauge-zone-labels">
        <span>Excellent</span>
        <span>Good</span>
        <span>Poor</span>
        <span>Very Poor</span>
        <span>Unsuitable</span>
      </div>
      <div className="gauge-track segmented-gauge" aria-label="Water quality index gauge">
        <span className="gauge-needle" style={{ left: `${position}%` }} />
      </div>
      <div className="gauge-ranges">
        <span>0-50</span>
        <span>50-100</span>
        <span>100-200</span>
        <span>200-300</span>
        <span>300+</span>
      </div>

      <div className={`quality-badge badge-${label.toLowerCase()}`}>{label}</div>
    </section>
  );
}
