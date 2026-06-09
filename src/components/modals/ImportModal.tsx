import React, { useState } from 'react';
import { Modal, ModalActions, Field } from './Modal';
import { Button } from '../ui/Button';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { rowsToOrders, downloadTemplate } from '../../lib/csv';

export function ImportModal() {
  const { openModal, closeModal } = useUIStore();
  const { importOrders } = useAccountStore();
  const account = useCurrentAccount();
  const [text, setText] = useState('');
  const [preview, setPreview] = useState('');

  const isOpen = openModal === 'import';

  const handleTextChange = (val: string) => {
    setText(val);
    if (!val.trim()) { setPreview(''); return; }
    const { orders, errors } = rowsToOrders(val, account?.capital ?? 0);
    const closed = orders.filter((o) => o.status === 'closed').length;
    setPreview(`预览：可导入 ${orders.length} 笔（已平仓 ${closed} · 持仓 ${orders.length - closed}）${errors.length ? `，跳过无效行 ${errors.length} 行` : ''}`);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => handleTextChange(ev.target?.result as string);
    r.readAsText(f, 'UTF-8');
  };

  const handleImport = async () => {
    if (!text.trim()) { alert('请先选择文件或粘贴内容'); return; }
    const { orders, errors } = rowsToOrders(text, account?.capital ?? 0);
    if (orders.length === 0) { alert('未解析到有效记录，请检查格式'); return; }
    await importOrders(orders);
    setText(''); setPreview('');
    closeModal();
    alert(`成功导入 ${orders.length} 笔交易${errors.length ? `，跳过 ${errors.length} 行无效数据` : ''}`);
  };

  return (
    <Modal isOpen={isOpen} onClose={closeModal} title="批量导入交易记录（CSV）" maxWidth={560}>
      <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.7, marginBottom: 10 }}>
        支持券商导出的 CSV。列顺序：<br />
        <code style={{ color: '#7cc0ff' }}>标的, 开仓日期, 开仓价, 数量, 平仓日期, 平仓价, 实际盈亏, 手续费, 税费, 备注</code><br />
        · 填了「平仓日期」即视为<b>已平仓</b>，否则为<b>持仓中</b>。<br />
        · 「实际盈亏」留空时，按 (平仓价−开仓价)×数量 − 手续费 − 税费 自动计算。<br />
        · 首行可为表头（含「标的」二字会被自动跳过）。日期格式 YYYY-MM-DD 或 YYYY/MM/DD。
      </div>
      <div style={{ marginBottom: 10 }}>
        <Button variant="ghost" size="sm" onClick={downloadTemplate}>⬇ 下载CSV模板</Button>
      </div>
      <Field label="选择 CSV 文件">
        <input type="file" accept=".csv,text/csv" onChange={handleFile} style={{ background: 'transparent', border: 'none', padding: 0 }} />
      </Field>
      <Field label="或直接粘贴 CSV 内容">
        <textarea
          style={{ width: '100%' }}
          rows={6}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="标的,开仓日期,开仓价,数量,平仓日期,平仓价,实际盈亏,手续费,税费,备注"
        />
      </Field>
      {preview && <div style={{ fontSize: 11, color: 'var(--muted)' }} dangerouslySetInnerHTML={{ __html: preview }} />}
      <ModalActions>
        <Button variant="ghost" onClick={closeModal}>取消</Button>
        <Button variant="primary" onClick={handleImport}>导入</Button>
      </ModalActions>
    </Modal>
  );
}
