import { useState } from 'react';
import { X, Upload, Loader2, Check, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button.jsx';
import api, { apiError } from '../../lib/api.js';

// Parser-friendly CSV → rows array (handles one-byte-at-a-time setup).
function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const vals = lines[i].split(',');
    const row = {};
    headers.forEach((h, idx) => { row[h] = (vals[idx] || '').trim(); });
    rows.push(row);
  }
  return rows;
}

const TEMPLATE = 'name,sku,barcode,category,sellingPrice,costPrice,mrp,stock,gstRate,unit\nBasmati Rice 1kg,RICE-001,8901000000001,Grocery,95,70,110,50,5,pcs';

export default function CSVImport({ onClose, onDone }) {
  const [rows, setRows] = useState(null);
  const [result, setResult] = useState(null);
  const [sending, setSending] = useState(false);

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setRows(parseCSV(ev.target.result));
      setResult(null);
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    if (!rows || rows.length === 0) return;
    setSending(true);
    try {
      const { data } = await api.post('/inventory/import', { rows });
      setResult(data);
      toast.success(`Imported: ${data.created} new, ${data.updated} updated`);
      onDone();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h3 className="text-base">Import products via CSV</h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700"><X size={18} /></button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="rounded-lg bg-ink-50 p-3">
            <p className="mb-2 text-xs font-semibold text-ink-600">CSV columns (first row = header):</p>
            <code className="block text-xs text-ink-500">{TEMPLATE}</code>
          </div>

          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-ink-200 px-4 py-8 text-center hover:border-brand-300">
            <Upload size={24} className="text-ink-400" />
            <span className="text-sm text-ink-500">Click to select a .csv file</span>
            <input type="file" accept=".csv,.txt" onChange={handleFile} className="hidden" />
          </label>

          {rows && (
            <div className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
              {rows.length} row(s) parsed, ready to import.
            </div>
          )}

          {result?.errors?.length > 0 && (
            <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
              <span className="flex items-center gap-1 font-semibold"><AlertCircle size={14} /> {result.errors.length} error(s)</span>
              <ul className="mt-1 space-y-1 text-xs">
                {result.errors.slice(0, 6).map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}
              </ul>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="button" className="flex-1" onClick={handleImport} disabled={!rows || rows.length === 0 || sending}>
              {sending ? <Loader2 className="animate-spin" size={18} /> : <Check size={16} />}
              {' '}Import
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
