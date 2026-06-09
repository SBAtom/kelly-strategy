import React, { useState } from 'react';

interface Props {
  text: string;
  children: React.ReactNode;
}

export function Tooltip({ text, children }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <span
      style={{ position: 'relative', display: 'inline-block', cursor: 'help' }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div style={{
          position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)',
          background: '#1e2d4a', border: '1px solid #2e4270', color: '#e8edf8',
          fontSize: 11, padding: '6px 10px', borderRadius: 8, whiteSpace: 'nowrap',
          zIndex: 100, marginBottom: 6, pointerEvents: 'none',
          boxShadow: '0 4px 16px rgba(30,45,100,0.25)',
        }}>
          {text}
          <div style={{
            position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)',
            border: '5px solid transparent', borderTopColor: '#1e2d4a',
          }} />
        </div>
      )}
    </span>
  );
}
