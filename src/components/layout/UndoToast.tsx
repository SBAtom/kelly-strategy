import React, { useEffect, useState } from 'react';
import { useUIStore } from '../../store/uiStore';
import { Button } from '../ui/Button';

export function UndoToast() {
  const { pendingUndo, cancelUndo } = useUIStore();
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!pendingUndo) { setProgress(100); return; }
    setProgress(100);
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 100 - (elapsed / 5000) * 100);
      setProgress(remaining);
      if (remaining === 0) clearInterval(interval);
    }, 50);
    return () => clearInterval(interval);
  }, [pendingUndo]);

  if (!pendingUndo) return null;

  return (
    <div style={{
      position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
      background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 10,
      padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 16,
      boxShadow: '0 8px 24px rgba(30,45,100,0.18)', zIndex: 200, minWidth: 300,
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13 }}>已删除 <b>{pendingUndo.label}</b></div>
        <div style={{
          height: 3, background: 'var(--line)', borderRadius: 2, marginTop: 8, overflow: 'hidden',
        }}>
          <div style={{
            height: '100%', background: 'var(--accent2)',
            width: `${progress}%`, transition: 'width 0.05s linear',
          }} />
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={cancelUndo}>撤销</Button>
    </div>
  );
}
