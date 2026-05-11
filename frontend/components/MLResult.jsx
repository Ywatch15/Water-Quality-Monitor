'use client';

const modelLabels = {
  decision_tree: 'Decision Tree',
  knn: 'KNN',
  logistic_regression: 'Logistic Reg.',
};

function formatValue(value, decimals = 2) {
  if (value === undefined || value === null) return '--';
  return Number(value).toFixed(decimals);
}

function formatTimestamp(value) {
  if (!value) return 'No reading received';
  return new Date(value).toLocaleString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: 'short',
  });
}

function getSelectedPrediction(mlResult, selectedModel, reading) {
  return (
    mlResult?.predictions?.[selectedModel] || {
      label: reading?.label || 'Offline',
      confidence: null,
    }
  );
}

export default function MLResult({ reading, mlResult, selectedModel, onModelChange }) {
  const selectedPrediction = getSelectedPrediction(mlResult, selectedModel, reading);
  const label = selectedPrediction.label || 'Offline';
  const confidence = Number.isFinite(Number(selectedPrediction.confidence))
    ? `${Number(selectedPrediction.confidence).toFixed(1)}%`
    : '--';

  return (
    <section className={`panel ml-panel status-${label.toLowerCase()}`}>
      <div className="ml-header">
        <div>
          <div className="panel-kicker">ML Prediction Engine</div>
          <div className="model-note">Consensus: {mlResult?.consensus || '--'}</div>
        </div>
        <label className="model-select">
          <span>Model</span>
          <select value={selectedModel} onChange={(event) => onModelChange(event.target.value)}>
            <option value="decision_tree">Decision Tree</option>
            <option value="knn">KNN</option>
            <option value="logistic_regression">Logistic Regression</option>
          </select>
        </label>
      </div>

      <div className="ml-badge-row">
        <div className={`ml-badge badge-${label.toLowerCase()}`}>{label.toUpperCase()}</div>
        <div className="confidence-readout">
          <span>{confidence}</span>
          confidence
        </div>
      </div>

      <div className="prediction-table">
        {Object.entries(modelLabels).map(([key, name]) => {
          const result = mlResult?.predictions?.[key];
          const rowLabel = result?.label || 'Offline';
          const rowConfidence = Number.isFinite(Number(result?.confidence))
            ? `${Number(result.confidence).toFixed(1)}%`
            : '--';

          return (
            <div className={`prediction-row badge-${rowLabel.toLowerCase()}`} key={key}>
              <span>{name}</span>
              <strong>{rowLabel}</strong>
              <em>({rowConfidence})</em>
            </div>
          );
        })}
      </div>

      <dl className="ml-details compact">
        <div>
          <dt>WQI</dt>
          <dd>{formatValue(mlResult?.wqi ?? reading?.wqi)}</dd>
        </div>
        <div>
          <dt>pH</dt>
          <dd>{formatValue(reading?.pH)}</dd>
        </div>
        <div>
          <dt>Turbidity</dt>
          <dd>{formatValue(reading?.turbidity)} NTU</dd>
        </div>
        <div>
          <dt>TDS</dt>
          <dd>{formatValue(reading?.tds, 0)} mg/L</dd>
        </div>
        <div>
          <dt>Temp</dt>
          <dd>{formatValue(reading?.temperature, 1)} deg C</dd>
        </div>
        <div>
          <dt>Timestamp</dt>
          <dd>{formatTimestamp(reading?.timestamp)}</dd>
        </div>
      </dl>
    </section>
  );
}
