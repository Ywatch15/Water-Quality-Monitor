'use client';

function formatTime(value) {
  if (!value) return '--:--:--';
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function isLive(latest, connectionError) {
  if (!latest?.timestamp || connectionError) return false;
  return Date.now() - new Date(latest.timestamp).getTime() < 30000;
}

function getModelName(selectedModel) {
  if (selectedModel === 'knn') return 'KNN';
  if (selectedModel === 'logistic_regression') return 'Logistic Regression';
  return 'Decision Tree';
}

export default function StatusBar({
  latest,
  stats,
  connectionError,
  mlOnline,
  selectedModel,
  onSimulate,
}) {
  const live = isLive(latest, connectionError);

  return (
    <header className="status-bar">
      <div className="status-left">
        <div className={`live-state ${live ? 'is-live' : 'is-offline'}`}>
          <span className="status-dot" />
          API {live ? 'LIVE' : 'OFFLINE'}
        </div>
        <div className={`live-state ${mlOnline ? 'is-live' : 'is-offline'}`}>
          <span className="status-dot" />
          ML API
        </div>
      </div>

      <h1>WATER QUALITY MONITOR</h1>

      <div className="status-summary">
        <span>Updated {formatTime(latest?.timestamp)}</span>
        <span>Model: {getModelName(selectedModel)}</span>
        <span>{stats?.total || 0} readings</span>
        <span>
          {stats?.safe_count || 0} Safe | {stats?.moderate_count || 0} Moderate |{' '}
          {stats?.unsafe_count || 0} Unsafe
        </span>
        <button className="simulate-button" type="button" onClick={onSimulate}>
          Simulate Reading
        </button>
      </div>
    </header>
  );
}
