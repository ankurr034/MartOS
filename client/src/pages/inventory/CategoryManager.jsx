import { useState } from 'react';
import { X, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import api, { apiError } from '../../lib/api.js';

export default function CategoryManager({ categories, onClose, onDone }) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.post('/inventory/categories', { name: name.trim() });
      toast.success('Category added');
      setName('');
      setAdding(false);
      onDone();
    } catch (err) { toast.error(apiError(err)); }
    finally { setSaving(false); }
  }

  async function handleUpdate(id, newName) {
    if (!newName.trim()) return;
    try {
      await api.put(`/inventory/categories/${id}`, { name: newName.trim() });
      toast.success('Category updated');
      setEditingId(null);
      onDone();
    } catch (err) { toast.error(apiError(err)); }
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/inventory/categories/${id}`);
      toast.success('Category deleted');
      onDone();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h3 className="text-base">Categories ({categories.length})</h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700"><X size={18} /></button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <ul className="divide-y divide-ink-100">
            {categories.length === 0 && <li className="py-4 text-center text-sm text-ink-400">No categories yet</li>}
            {categories.map((c) => (
              <li key={c._id} className="flex items-center gap-2 py-2.5">
                {editingId === c._id ? (
                  <>
                    <input
                      autoFocus
                      className="flex-1 rounded border border-ink-200 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                      defaultValue={c.name}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleUpdate(c._id, e.target.value);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onBlur={(e) => handleUpdate(c._id, e.target.value)}
                    />
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-ink-700">{c.name}</span>
                    <button onClick={() => setEditingId(c._id)} className="rounded p-1 text-ink-400 hover:text-brand-600"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(c._id)} className="rounded p-1 text-ink-400 hover:text-rose-600"><Trash2 size={14} /></button>
                  </>
                )}
              </li>
            ))}
          </ul>

          {adding ? (
            <div className="flex gap-2">
              <input
                autoFocus
                placeholder="Category name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false); }}
                className="flex-1 rounded border border-ink-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
              <Button size="sm" onClick={handleAdd} disabled={saving}>
                {saving ? <Loader2 className="animate-spin" size={14} /> : 'Add'}
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="secondary" className="w-full" onClick={() => setAdding(true)}>
              <Plus size={14} /> New category
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
