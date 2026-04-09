'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ChevronLeft, Check, X, Plus, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/Toast';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import SearchSelect from '@/components/ui/SearchSelect';
import type { Plan } from '@/types';

export default function PagosPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<any>(null);
  const [rejectTarget, setRejectTarget] = useState<any>(null);
  const toast = useToast();

  const load = () => {
    const statusParam = filter !== 'all' ? `?status=${filter}` : '';
    Promise.all([
      api.get(`/admin/payments${statusParam}`),
      api.get('/plans'),
      api.get('/admin/companies'),
    ]).then(([p, pl, c]) => {
      setPayments(p as any[]);
      setPlans(pl as Plan[]);
      setCompanies(c as any[]);
    });
  };

  useEffect(() => { load(); }, [filter]);

  const confirmPayment = async () => {
    if (!confirmTarget) return;
    await api.patch(`/admin/payments/${confirmTarget.id}/confirm`);
    toast.success('Pago confirmado', 'Suscripción activada correctamente');
    setConfirmTarget(null);
    load();
  };

  const rejectPayment = async () => {
    if (!rejectTarget) return;
    await api.patch(`/admin/payments/${rejectTarget.id}/reject`);
    toast.warning('Pago rechazado');
    setRejectTarget(null);
    load();
  };

  const handleManualPayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      await api.post('/admin/payments/manual', {
        companyId: form.get('companyId'),
        planId: form.get('planId'),
        amount: Number(form.get('amount')),
        method: form.get('method'),
        reference: form.get('reference') || undefined,
        notes: form.get('notes') || undefined,
        months: Number(form.get('months')),
      });
      toast.success('Pago registrado', 'Suscripción activada correctamente');
      setShowForm(false);
      load();
    } catch (err: any) {
      toast.error('Error', err.message);
    }
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    confirmed: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/admin" className="p-2 hover:bg-gray-100 rounded-lg">
          <ChevronLeft size={20} />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-800">Gestión de Pagos</h1>
          <p className="text-sm text-gray-500">Confirmar pagos y registrar cobros manuales</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700">
          <Plus size={16} /> Registrar Pago
        </button>
      </div>

      {/* Confirm/Reject Dialogs */}
      <ConfirmDialog open={!!confirmTarget} onClose={() => setConfirmTarget(null)} onConfirm={confirmPayment}
        title="Confirmar Pago" message={`¿Confirmar el pago de S/${confirmTarget ? Number(confirmTarget.amount).toFixed(2) : '0'} de ${confirmTarget?.company?.name}?`}
        confirmText="Confirmar Pago" variant="warning" />
      <ConfirmDialog open={!!rejectTarget} onClose={() => setRejectTarget(null)} onConfirm={rejectPayment}
        title="Rechazar Pago" message={`¿Rechazar el pago de ${rejectTarget?.company?.name}?`}
        confirmText="Rechazar" variant="danger" />

      {/* Manual payment form */}
      {showForm && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CreditCard size={20} /> Registrar Pago Manual
          </h2>
          <form onSubmit={handleManualPayment} className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Empresa</label>
              <select name="companyId" required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="">Seleccionar...</option>
                {companies.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Plan</label>
              <select name="planId" required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>{p.displayName} - S/{Number(p.price).toFixed(2)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Monto (S/)</label>
              <input name="amount" type="number" step="0.01" required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Método</label>
              <select name="method" required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="manual">Manual</option>
                <option value="transfer">Transferencia</option>
                <option value="yape">Yape</option>
                <option value="plin">Plin</option>
                <option value="cash">Efectivo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Meses</label>
              <input name="months" type="number" defaultValue={1} min={1} max={12} required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Referencia/Voucher</label>
              <input name="reference" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="N° operación" />
            </div>
            <div className="col-span-full">
              <label className="block text-xs text-gray-500 mb-1">Notas</label>
              <input name="notes" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Observaciones (opcional)" />
            </div>
            <div className="col-span-full flex gap-3">
              <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700">
                Registrar y Activar Plan
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {[
          { value: 'all', label: 'Todos' },
          { value: 'pending', label: 'Pendientes' },
          { value: 'confirmed', label: 'Confirmados' },
          { value: 'rejected', label: 'Rechazados' },
        ].map((f) => (
          <button key={f.value} onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-lg text-sm ${filter === f.value ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Payments table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Fecha</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Empresa</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Plan</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Método</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Referencia</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Monto</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Estado</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-500">{new Date(p.createdAt).toLocaleDateString('es-PE')}</td>
                <td className="px-4 py-3 font-medium">{p.company?.name}</td>
                <td className="px-4 py-3">{p.plan?.displayName}</td>
                <td className="px-4 py-3 capitalize">{p.method}</td>
                <td className="px-4 py-3 font-mono text-xs">{p.reference || '-'}</td>
                <td className="px-4 py-3 text-right font-bold">S/{Number(p.amount).toFixed(2)}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[p.status] || ''}`}>
                    {p.status === 'pending' ? 'Pendiente' : p.status === 'confirmed' ? 'Confirmado' : 'Rechazado'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {p.status === 'pending' && (
                    <div className="flex gap-1 justify-end">
                      <button onClick={() => setConfirmTarget(p)}
                        className="p-1.5 bg-green-50 text-green-600 rounded hover:bg-green-100" title="Confirmar">
                        <Check size={16} />
                      </button>
                      <button onClick={() => setRejectTarget(p)}
                        className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100" title="Rechazar">
                        <X size={16} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 && (
          <p className="text-center text-gray-500 py-8">No hay pagos registrados</p>
        )}
      </div>
    </div>
  );
}
