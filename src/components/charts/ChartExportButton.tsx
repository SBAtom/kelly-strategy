import React from 'react';
import { Button } from '../ui/Button';

interface Props {
  chartId: string;
  filename: string;
}

export function ChartExportButton({ chartId, filename }: Props) {
  const handleExport = () => {
    const canvas = document.getElementById(chartId) as HTMLCanvasElement | null;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename + '.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <Button variant="ghost" size="sm" onClick={handleExport}>⬇ 导出PNG</Button>
  );
}
