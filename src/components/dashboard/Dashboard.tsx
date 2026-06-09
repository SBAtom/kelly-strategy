import React from 'react';
import { TheoryPanel } from './TheoryPanel';
import { ActualPanel } from './ActualPanel';

export function Dashboard() {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
      gap: 16,
      marginBottom: 16,
    }}>
      <TheoryPanel />
      <ActualPanel />
    </div>
  );
}
