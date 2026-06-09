import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { useAccountStore } from '../../store/accountStore';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const BINS = [
  { label: '<-20%', min: -Infinity, max: -20 },
  { label: '-20~-10%', min: -20, max: -10 },
  { label: '-10~-5%', min: -10, max: -5 },
  { label: '-5~0%', min: -5, max: 0 },
  { label: '0~5%', min: 0, max: 5 },
  { label: '5~10%', min: 5, max: 10 },
  { label: '10~20%', min: 10, max: 20 },
  { label: '>20%', min: 20, max: Infinity },
];

export function PnLHistogram() {
  const { orders } = useAccountStore();
  const closed = orders.filter((o) => o.status === 'closed' && o.pnlPct !== null);

  const counts = BINS.map((b) => closed.filter((o) => (o.pnlPct ?? 0) >= b.min && (o.pnlPct ?? 0) < b.max).length);
  const colors = BINS.map((b) => b.min >= 0 ? 'rgba(34,197,94,0.7)' : 'rgba(239,68,68,0.7)');

  return (
    <Bar
      id="pnlHistogram"
      data={{
        labels: BINS.map((b) => b.label),
        datasets: [{ data: counts, backgroundColor: colors, borderRadius: 4 }],
      }}
      options={{
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => `${c.parsed.y} 笔` } },
        },
        scales: {
          x: { ticks: { color: '#7080a0', font: { size: 11 } }, grid: { color: '#dce4f0' } },
          y: { ticks: { color: '#7080a0', stepSize: 1 }, grid: { color: '#dce4f0' } },
        },
      }}
    />
  );
}
