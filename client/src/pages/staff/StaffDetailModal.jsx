import { useState, useEffect, useCallback } from 'react';
import { Loader2, CalendarCheck, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency, formatDate } from '../../lib/format.js';

const ATT_STATUS = ['present', 'absent', 'half_day', 'leave', 'holiday'];
const ATT_STYLES = {
  present: 'bg-accent-50 text-accent-700', absent: 'bg-rose-100 text-rose-700',
  half_day: 'bg-amber-100 text-amber-700', leave: 'bg-ink-100 text-ink-600', holiday: 'bg-brand-50 text-brand-700',
};

// Combined detail: shows attendance + salary history with quick-add forms.
export default function StaffDetailModal({ staff: initial, onClose, onChanged }) {
  const [staff, setStaff] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attStatus, setAttStatus] = useState('present');
  const [attDate, setAttDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [salaryAmt, setSalaryAmt] = useState(initial.monthlySalary || '');
  const [busy, setBusy] = useState(false);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/staff/${initial._id}`);
      setStaff(res.data);
    } catch (err) { toast.error(apiError(err)); }
    finally { setLoading(false); }
  }, [initial._id]);

  useEffect(() => { fetchStaff(); }, [fetchStaff]);

  async function markAttendance(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/staff/${initial._id}/attendance`, { date: attDate, status: attStatus });
      toast.success('Attendance marked');
      await fetchStaff();
      onChanged?.();
    } catch (err) { toast.error(apiError(err)); }
    finally { setBusy(false); }
  }

  async function paySalary(e) {
    e.preventDefault();
    if (!(Number(salaryAmt) > 0)) return toast.error('Enter an amount');
    setBusy(true);
    try {
      await api.post(`/staff/${initial._id}/salary`, { period, amount: Number(salaryAmt) });
      toast.success('Salary recorded');
      await fetchStaff();
      onChanged?.();
    } catch (err) { toast.error(apiError(err)); }
    finally { setBusy(false); }
  }

  return (
    <Modal title={`${initial.name} — record`} onClose={onClose} size="lg">
      {loading || !staff ? (
        <div className="grid place-items-center py-12"><Loader2 className="animate-spin text-brand-600" size={26} /></div>
      ) : (
        <div className="space-y-5">
          {/* Quick actions */}
          <div className="grid gap-3 sm:grid-cols-2">
            <form onSubmit={markAttendance} className="rounded-xl bg-ink-50 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-700"><CalendarCheck size={15} /> Mark attendance</div>
              <div className="flex items-end gap-2">
                <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="rounded-lg border border-ink-200 px-2 py-1.5 text-sm" />
                <select value={attStatus} onChange={(e) => setAttStatus(e.target.value)} className="rounded-lg border border-ink-200 px-2 py-1.5 text-sm">
                  {ATT_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <Button type="submit" size="sm" disabled={busy}>Save</Button>
              </div>
            </form>
            <form onSubmit={paySalary} className="rounded-xl bg-ink-50 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-700"><IndianRupee size={15} /> Pay salary</div>
              <div className="flex items-end gap-2">
                <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} className="rounded-lg border border-ink-200 px-2 py-1.5 text-sm" />
                <input type="number" value={salaryAmt} onChange={(e) => setSalaryAmt(e.target.value)} placeholder="₹" className="w-24 rounded-lg border border-ink-200 px-2 py-1.5 text-sm" />
                <Button type="submit" size="sm" disabled={busy}>Pay</Button>
              </div>
            </form>
          </div>

          {/* Salary history */}
          <div>
            <h4 className="mb-2 text-sm font-semibold text-ink-700">Salary payments</h4>
            {staff.salaryPayments.length === 0 ? (
              <p className="rounded-lg bg-ink-50 px-3 py-3 text-sm text-ink-400">No salary paid yet.</p>
            ) : (
              <ul className="divide-y divide-ink-100 text-sm">
                {staff.salaryPayments.map((s, i) => (
                  <li key={i} className="flex items-center justify-between py-2">
                    <span className="text-ink-600">{s.period} · <span className="uppercase text-ink-400">{s.mode}</span> · {formatDate(s.paidOn)}</span>
                    <span className="font-medium text-accent-600">{formatCurrency(s.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Attendance history */}
          <div>
            <h4 className="mb-2 text-sm font-semibold text-ink-700">Recent attendance</h4>
            {staff.attendance.length === 0 ? (
              <p className="rounded-lg bg-ink-50 px-3 py-3 text-sm text-ink-400">No attendance recorded.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {staff.attendance.slice(0, 30).map((a, i) => (
                  <span key={i} className={`rounded-lg px-2 py-1 text-xs ${ATT_STYLES[a.status] || 'bg-ink-100'}`}>
                    {formatDate(a.date)} · {a.status}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
