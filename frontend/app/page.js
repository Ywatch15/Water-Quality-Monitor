'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import HistoryChart from '../components/HistoryChart';
import LiveReadings from '../components/LiveReadings';
import MLResult from '../components/MLResult';
import StatusBar from '../components/StatusBar';
import WQIGauge from '../components/WQIGauge';

const emptyStats = {
  total: 0,
  safe_count: 0,
  moderate_count: 0,
  unsafe_count: 0,
  avg_wqi: 0,
  avg_pH: 0,
  avg_turbidity: 0,
  avg_tds: 0,
  avg_temperature: 0,
};

export default function DashboardPage() {
  const [latest, setLatest] = useState(null);
  const [readings, setReadings] = useState([]);
  const [stats, setStats] = useState(emptyStats);
  const [connectionError, setConnectionError] = useState(false);
  const [mlOnline, setMlOnline] = useState(false);
  const [mlResult, setMlResult] = useState(null);
  const [selectedModel, setSelectedModel] = useState('decision_tree');

  async function fetchMlPrediction(latestReading) {
    if (!latestReading) {
      setMlResult(null);
      return;
    }

    try {
      const response = await axios.post('/ml/predict', {
        pH: latestReading.pH,
        turbidity: latestReading.turbidity,
        tds: latestReading.tds,
        temperature: latestReading.temperature,
      });

      setMlResult(response.data);
      setMlOnline(true);
    } catch (error) {
      setMlResult(null);
      setMlOnline(false);
    }
  }

  async function checkMlHealth() {
    try {
      const response = await axios.get('/ml/health');
      setMlOnline(response.data?.status === 'ok' && response.data?.models_loaded);
    } catch (error) {
      setMlOnline(false);
    }
  }

  async function fetchDashboardData() {
    try {
      const [latestResponse, statsResponse, historyResponse] = await Promise.allSettled([
        axios.get('/api/readings/latest'),
        axios.get('/api/readings/stats'),
        axios.get('/api/readings?limit=50'),
      ]);

      if (latestResponse.status === 'fulfilled') {
        setLatest(latestResponse.value.data);
        fetchMlPrediction(latestResponse.value.data);
      } else if (latestResponse.reason?.response?.status === 404) {
        setLatest(null);
        setMlResult(null);
      } else {
        throw latestResponse.reason;
      }

      if (statsResponse.status === 'fulfilled') {
        setStats(statsResponse.value.data);
      }

      if (historyResponse.status === 'fulfilled') {
        setReadings(historyResponse.value.data.slice().reverse());
      }

      setConnectionError(
        statsResponse.status === 'rejected' || historyResponse.status === 'rejected'
      );
    } catch (error) {
      setConnectionError(true);
    }
  }

  async function simulateReading() {
    await axios.post('/api/readings', {
      pH: 7.7,
      turbidity: 14.2,
      tds: 540,
      temperature: 29.4,
    });
    await fetchDashboardData();
  }

  useEffect(() => {
    fetchDashboardData();
    checkMlHealth();
    const intervalId = setInterval(fetchDashboardData, 5000);
    const healthIntervalId = setInterval(checkMlHealth, 5000);

    return () => {
      clearInterval(intervalId);
      clearInterval(healthIntervalId);
    };
  }, []);

  const status = latest?.label || 'Offline';
  const previousReading = readings.length > 1 ? readings[readings.length - 2] : null;

  return (
    <main className={`dashboard-shell status-${status.toLowerCase()}`}>
      <StatusBar
        latest={latest}
        stats={stats}
        connectionError={connectionError}
        mlOnline={mlOnline}
        selectedModel={selectedModel}
        onSimulate={simulateReading}
      />

      <section className="dashboard-grid">
        <div className="section-block">
          <div className="section-label">LIVE SENSOR READINGS</div>
          <LiveReadings reading={latest} previousReading={previousReading} />
        </div>

        <div className="split-grid">
          <div className="section-block">
            <div className="section-label">WATER QUALITY INDEX</div>
            <WQIGauge reading={latest} mlResult={mlResult} />
          </div>
          <div className="section-block">
            <div className="section-label">ML CLASSIFICATION</div>
            <MLResult
              reading={latest}
              mlResult={mlResult}
              selectedModel={selectedModel}
              onModelChange={setSelectedModel}
            />
          </div>
        </div>

        <div className="section-block">
          <div className="section-label">SENSOR HISTORY</div>
          <HistoryChart readings={readings} />
        </div>
      </section>
    </main>
  );
}
