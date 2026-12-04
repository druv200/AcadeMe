import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Check, Clock3, KeyRound, ShieldCheck, UserCheck, X } from 'lucide-react';
import api from '../api/client.js';

export const StaffAccess = () => {
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.active_roles?.includes('Admin');
  const [serialNumber, setSerialNumber] = useState('');
  const [codes, setCodes] = useState([]);
  const [requests, setRequests] = useState([]);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadStaffAccess = async () => {
    if (!isAdmin) return;
    try {
      const [codesResponse, requestsResponse] = await Promise.all([
        api.get('/staff/teacher-codes'),
        api.get('/staff/teacher-requests'),
      ]);
      setCodes(codesResponse.data.codes || []);
      setRequests(requestsResponse.data.requests || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load staff access information.');
    }
  };

  useEffect(() => {
    loadStaffAccess();
  }, [isAdmin]);

  const handleIssueCode = async (event) => {
    event.preventDefault();
    if (!serialNumber.trim()) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await api.post('/staff/teacher-codes', { serial_number: serialNumber.trim() });
      setMessage(`Teacher serial number ${response.data.code.serial_number} is ready to share.`);
      setSerialNumber('');
      await loadStaffAccess();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to issue the teacher serial number.');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (requestId, action) => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await api.post(`/staff/teacher-requests/${requestId}/${action}`);
      setMessage(response.data.message);
      await loadStaffAccess();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to review this teacher request.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('The new password and confirmation do not match.');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await api.patch('/auth/system-admin/password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setMessage(response.data.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to change the administrator password.');
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900/70 dark:bg-rose-950/30">
        <h1 className="text-xl font-extrabold text-rose-900 dark:text-rose-200">Administrator access required</h1>
        <p className="mt-2 text-sm text-rose-800 dark:text-rose-300">Only the system administrator can issue teacher serial numbers or approve staff accounts.</p>
      </div>
    );
  }

  const pendingRequests = requests.filter((request) => request.status === 'PENDING');

  return (
    <div className="space-y-7">
      <section className="rounded-3xl border border-teal-200 bg-gradient-to-br from-teal-950 via-slate-950 to-slate-900 p-7 text-white shadow-xl sm:p-9">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-teal-200">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Administrator authority</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Staff Access & Approvals</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Issue a unique teacher serial number, then approve each request before a teacher account can be created.</p>
          </div>
          <div className="rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-left">
            <p className="text-2xl font-extrabold text-amber-300">{pendingRequests.length}</p>
            <p className="text-xs font-semibold text-amber-100">Pending teacher approval{pendingRequests.length === 1 ? '' : 's'}</p>
          </div>
        </div>
      </section>

      {(message || error) && (
        <div className={`rounded-2xl border p-4 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200' : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200'}`}>
          {error || message}
        </div>
      )}

      <div className="grid gap-7 xl:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-teal-100 p-2.5 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300"><KeyRound className="h-5 w-5" /></div>
            <div>
              <h2 className="font-extrabold text-slate-900 dark:text-white">Issue teacher serial number</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Give this code to one prospective teacher.</p>
            </div>
          </div>
          <form onSubmit={handleIssueCode} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={serialNumber}
              onChange={(event) => setSerialNumber(event.target.value.toUpperCase())}
              placeholder="e.g. TCH-2026-001"
              maxLength={64}
              className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold uppercase text-slate-900 outline-none placeholder:normal-case placeholder:font-normal focus:border-teal-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
              required
            />
            <button disabled={loading} className="rounded-2xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-500 disabled:opacity-50">Issue code</button>
          </form>
          <div className="mt-6 space-y-2">
            {codes.length === 0 ? <p className="text-sm text-slate-500 dark:text-zinc-400">No teacher serial numbers issued yet.</p> : codes.map((code) => (
              <div key={code.code_id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                <span className="font-mono font-bold text-slate-800 dark:text-zinc-200">{code.serial_number}</span>
                <span className={`rounded-full px-2 py-1 font-bold ${code.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'}`}>{code.status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-amber-100 p-2.5 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300"><Clock3 className="h-5 w-5" /></div>
            <div>
              <h2 className="font-extrabold text-slate-900 dark:text-white">Teacher account notifications</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Approve to create the account, or reject to release the serial number.</p>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {pendingRequests.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500 dark:border-zinc-800 dark:text-zinc-400">No teacher requests are waiting for approval.</p> : pendingRequests.map((request) => (
              <article key={request.request_id} className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                <div className="flex flex-col justify-between gap-3 sm:flex-row">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{request.full_name}</h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-zinc-300">{request.email} · {request.primary_whatsapp}</p>
                    <p className="mt-2 inline-flex rounded-full bg-white px-2 py-1 text-[11px] font-bold text-amber-700 dark:bg-zinc-950 dark:text-amber-300">Serial: {request.teacher_serial_number}</p>
                  </div>
                  <div className="flex gap-2 self-start">
                    <button onClick={() => handleReview(request.request_id, 'approve')} disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> Permit</button>
                    <button onClick={() => handleReview(request.request_id, 'reject')} disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:bg-zinc-950 dark:text-rose-300"><X className="h-3.5 w-3.5" /> Reject</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-7">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-slate-100 p-2.5 text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"><UserCheck className="h-5 w-5" /></div>
          <div>
            <h2 className="font-extrabold text-slate-900 dark:text-white">Change administrator password</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Only this single system administrator account can use this setting.</p>
          </div>
        </div>
        <form onSubmit={handlePasswordChange} className="mt-6 grid gap-4 md:grid-cols-4">
          <input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Current password" className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white" required />
          <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password (10+ characters)" minLength={10} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white" required />
          <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm new password" minLength={10} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white" required />
          <button disabled={loading} className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500">Update password</button>
        </form>
      </section>
    </div>
  );
};
