'use client';

import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const parameters = {
  all: { label: 'All Parameters' },
  pH: { label: 'pH', color: '#00e5ff', domain: [0, 14] },
  turbidity: { label: 'Turbidity', color: '#ffab00', domain: [0, 'dataMax + 5'] },
  tds: { label: 'TDS', color: '#00e676', domain: [0, 'dataMax + 100'] },
  temperature: { label: 'Temperature', color: '#ff4d8d', domain: [0, 55] },
};

const darkTooltip = {
  background: '#081322',
  border: '1px solid rgba(0, 229, 255, 0.25)',
  borderRadius: 8,
  color: '#e9fbff',
};

function normalize(value, key) {
  const ranges = {
    pH: 14,
    turbidity: 50,
    tds: 2000,
    temperature: 55,
  };

  return Math.min(Math.max((Number(value) / ranges[key]) * 100, 0), 100);
}

function formatChartData(readings, normalized) {
  return readings.map((reading) => {
    const values = {
      pH: Number(reading.pH),
      turbidity: Number(reading.turbidity),
      tds: Number(reading.tds),
      temperature: Number(reading.temperature),
    };

    return {
      time: new Date(reading.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      label: reading.label,
      pH: normalized ? normalize(values.pH, 'pH') : values.pH,
      turbidity: normalized ? normalize(values.turbidity, 'turbidity') : values.turbidity,
      tds: normalized ? normalize(values.tds, 'tds') : values.tds,
      temperature: normalized ? normalize(values.temperature, 'temperature') : values.temperature,
    };
  });
}

function getCounts(readings) {
  return [
    { label: 'Safe', count: readings.filter((reading) => reading.label === 'Safe').length, fill: '#00e676' },
    {
      label: 'Moderate',
      count: readings.filter((reading) => reading.label === 'Moderate').length,
      fill: '#ffab00',
    },
    {
      label: 'Unsafe',
      count: readings.filter((reading) => reading.label === 'Unsafe').length,
      fill: '#ff1744',
    },
  ];
}

function renderLine(key, normalized) {
  return (
    <Line
      key={key}
      type="monotone"
      dataKey={key}
      yAxisId={normalized ? 'normalized' : key}
      name={parameters[key].label}
      stroke={parameters[key].color}
      strokeWidth={2}
      dot={{ r: 3, strokeWidth: 1 }}
      activeDot={{ r: 5 }}
      isAnimationActive
    />
  );
}

export default function HistoryChart({ readings }) {
  const [mode, setMode] = useState('all');
  const [normalized, setNormalized] = useState(false);
  const data = formatChartData(readings || [], normalized);
  const counts = getCounts(readings || []);
  const visibleKeys =
    mode === 'all' ? ['pH', 'turbidity', 'tds', 'temperature'] : [mode];

  return (
    <section className="panel chart-panel">
      <div className="chart-heading">
        <div>
          <div className="panel-kicker">Last 50 Readings</div>
          <h2>Sensor History</h2>
        </div>

        <div className="toggle-group" aria-label="Chart view selector">
          {Object.entries(parameters).map(([key, parameter]) => (
            <button
              className={mode === key ? 'active' : ''}
              key={key}
              onClick={() => setMode(key)}
              type="button"
            >
              {parameter.label}
            </button>
          ))}
          <button
            className={normalized ? 'active' : ''}
            onClick={() => setNormalized((value) => !value)}
            type="button"
          >
            Normalize 0-100%
          </button>
        </div>
      </div>

      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 34, left: 0, bottom: 8 }}>
            <CartesianGrid stroke="rgba(148, 199, 213, 0.12)" strokeDasharray="3 3" />
            <XAxis dataKey="time" stroke="#7f9bad" tick={{ fill: '#9fb6c4', fontSize: 12 }} />
            {normalized ? (
              <YAxis
                yAxisId="normalized"
                domain={[0, 100]}
                stroke="#7f9bad"
                tick={{ fill: '#9fb6c4', fontSize: 12 }}
              />
            ) : (
              visibleKeys.map((key, index) => (
                <YAxis
                  key={key}
                  yAxisId={key}
                  orientation={index % 2 === 0 ? 'left' : 'right'}
                  domain={parameters[key].domain}
                  stroke={parameters[key].color}
                  tick={{ fill: parameters[key].color, fontSize: 12 }}
                  width={index === 0 ? 38 : 46}
                />
              ))
            )}
            <Tooltip
              contentStyle={darkTooltip}
              cursor={{ stroke: 'rgba(0, 229, 255, 0.22)', strokeWidth: 1 }}
              labelStyle={{ color: '#9fddeb' }}
            />
            <Legend />
            {visibleKeys.map((key) => renderLine(key, normalized))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bar-chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={counts} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}>
            <CartesianGrid stroke="rgba(148, 199, 213, 0.12)" strokeDasharray="3 3" />
            <XAxis dataKey="label" stroke="#7f9bad" tick={{ fill: '#9fb6c4', fontSize: 12 }} />
            <YAxis allowDecimals={false} stroke="#7f9bad" tick={{ fill: '#9fb6c4', fontSize: 12 }} />
            <Tooltip
              contentStyle={darkTooltip}
              cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
              labelStyle={{ color: '#9fddeb' }}
            />
            <Bar dataKey="count" name="Last 50 count" radius={[6, 6, 0, 0]}>
              {counts.map((entry) => (
                <Cell key={entry.label} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
