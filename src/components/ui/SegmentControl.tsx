import React from 'react';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}

export function SegmentControl<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <div style={{
      display: 'inline-flex', background: 'var(--panel2)', borderRadius: 8,
      padding: 3, border: '1px solid var(--line)',
    }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          style={{
            background: value === o.value ? 'var(--accent2)' : 'transparent',
            color: value === o.value ? '#fff' : 'var(--muted)',
            padding: '6px 12px', fontSize: 12, border: 'none',
            borderRadius: 6, cursor: 'pointer', fontWeight: 600, transition: '0.15s',
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
