import React from 'react';
import { Bar } from 'react-chartjs-2';
import { useAccountStore } from '../../store/accountStore';
import { daysHeld } from '../../lib/utils';

const BINS = [
  { label: '0-7天', min: 0, max: 7 },
  { label: '8-30天', min: 8, max: 30 },
  { label: '31-90天', min: 31, max: 90 },
  { label: '91-180天', min: 91, max: 180 },
  { label: '181-365天', min: 181, max: 365 },
  { label: '>365天', min: 366, max: Infinity },
];

export function HoldingPeriodChart() {
  const { orders } = useAccountStore();

  const days = orders.map((o) => daysHeld(o.openDate, o.closeDate));
  const counts = BINS.map((b) => days.filter((d) => d >= b.min && d <= b.max).length);

  return (
    <Bar
      id="holdingPeriod"
      data={{
        labels: BINS.map((b) => b.label),
        datasets: [{
          data: counts,
          backgroundColor: 'rgba(79,157,255,0.7)',
          borderRadius: 4,
        }],
      }}
      options={{
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => `${c.parsed.x} 笔` } },
        },
        scales: {
          x: { ticks: { color: '#7080a0', stepSize: 1 }, grid: { color: '#dce4f0' } },
          y: { ticks: { color: '#7080a0' }, grid: { color: '#dce4f0' } },
        },
      }}
    />
  );
}
