'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Building2, Search, RefreshCw, Eye, ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/Toast';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import type { Plan } from '@/types';

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone?: string;
  isBlocked: boolean;
  createdAt: string;
  subscription?: { plan: Plan; scansUsed: number; endDate: string | null; isActive: boolean };
  _count: { users: number; students: number; exams: number; scans: number };
}

export default function ClientesPage() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [blockTarget, setBlockTarget] = useState<CompanyRow | null>(null);
  const toast = useToast();

  const load = () => {
    Promise.all([
      api.get<CompanyRow[]>(`/admin/companies${search ? `?search=${search}` : ''}`),
      api.get<Plan[]>('/plans'),
    ]).then(([c, p]) => {
      setCompanies(c);
      setPlans(p);
    });
  };

  useEffect(() => { load(); }, []);

  const confirmToggleBlock = async () => {
    if (!blockTarget) return;
    await api.patch(`/admin/companies/${blockTarget.id}/toggle-block`);
    toast.success(blockTarget.isBlocked ? 'Empresa desbloqueada' : 'Empresa bloqueada', blockTarget.name);
    setBlockTarget(null);
    load();
    if (selected?.id === blockTarget.id) viewDetail(blockTarget.id);
  };

  const changePlan = async (companyId: string, planId: string) => {
    await api.patch(`/admin/companies/${companyId}/change-plan`, { planId });
    toast.success('Plan actualizado');
    load();
  };

  const viewDetail = async (id: string) => {
    const detail = await api.get(`/admin/companies/${id}`);
    setSelected(detail);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load();
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/admin" className="p-2 hover:bg-gray-100 rounded-lg">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Gestión de Clientes</h1>
          <p className="text-sm text-gray-500">{companies.length} empresas registradas</p>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o email..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
        </div>
        <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm">Buscar</button>
        <button type="button" onClick={() => { setSearch(''); load(); }} className="p-2 text-gray-400 hover:text-gray-600">
          <RefreshCw size={18} />
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table */}
        <div className={`${selected ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Empresa</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Plan</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Alumnos</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Estado</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {companies.map((c) => (
                  <tr key={c.id} className={`hover:bg-gray-50 cursor-pointer ${selected?.id === c.id ? 'bg-blue-50' : ''}`}
                    onClick={() => viewDetail(c.id)}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-gray-400">{c.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select value={c.subscription?.plan.id || ''}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => changePlan(c.id, e.target.value)}
                        className="text-xs border border-gray-300 rounded px-2 py-1">
                        {plans.map((p) => (
                          <option key={p.id} value={p.id}>{p.displayName}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center">{c._count.students}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c.isBlocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {c.isBlocked ? 'Bloqueada' : 'Activa'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => setBlockTarget(c)}
                        className={`px-3 py-1 rounded text-xs font-medium ${c.isBlocked ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {c.isBlocked ? 'Desbloquear' : 'Bloquear'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-lg font-semibold">{selected.name}</h2>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600">x</button>
            </div>

            <div className="space-y-3 text-sm">
              <div><span className="text-gray-500">Email:</span> {selected.email}</div>
              <div><span className="text-gray-500">Slug:</span> {selected.slug}</div>
              <div><span className="text-gray-500">Registro:</span> {new Date(selected.createdAt).toLocaleDateString('es-PE')}</div>
              <div><span className="text-gray-500">Plan:</span> {selected.subscription?.plan?.displayName || 'Sin plan'}</div>
              {selected.subscription?.endDate && (
                <div><span className="text-gray-500">Vence:</span> {new Date(selected.subscription.endDate).toLocaleDateString('es-PE')}</div>
              )}

              <hr />
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-50 p-2 rounded text-center">
                  <p className="text-lg font-bold">{selected._count?.students || 0}</p>
                  <p className="text-xs text-gray-500">Alumnos</p>
                </div>
                <div className="bg-gray-50 p-2 rounded text-center">
                  <p className="text-lg font-bold">{selected._count?.exams || 0}</p>
                  <p className="text-xs text-gray-500">Exámenes</p>
                </div>
                <div className="bg-gray-50 p-2 rounded text-center">
                  <p className="text-lg font-bold">{selected._count?.scans || 0}</p>
                  <p className="text-xs text-gray-500">Escaneos</p>
                </div>
                <div className="bg-gray-50 p-2 rounded text-center">
                  <p className="text-lg font-bold">{selected.users?.length || 0}</p>
                  <p className="text-xs text-gray-500">Usuarios</p>
                </div>
              </div>

              {selected.users?.length > 0 && (
                <>
                  <hr />
                  <h3 className="font-medium text-gray-700">Usuarios</h3>
                  {selected.users.map((u: any) => (
                    <div key={u.id} className="flex justify-between items-center text-xs">
                      <span>{u.firstName} {u.lastName}</span>
                      <span className={`px-1.5 py-0.5 rounded ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {u.role}
                      </span>
                    </div>
                  ))}
                </>
              )}

              {selected.payments?.length > 0 && (
                <>
                  <hr />
                  <h3 className="font-medium text-gray-700">Últimos Pagos</h3>
                  {selected.payments.slice(0, 5).map((p: any) => (
                    <div key={p.id} className="flex justify-between items-center text-xs">
                      <span>S/{Number(p.amount).toFixed(2)} - {p.plan?.displayName}</span>
                      <span className={`px-1.5 py-0.5 rounded ${p.status === 'confirmed' ? 'bg-green-100 text-green-700' : p.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                        {p.status}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog open={!!blockTarget} onClose={() => setBlockTarget(null)} onConfirm={confirmToggleBlock}
        title={blockTarget?.isBlocked ? 'Desbloquear Empresa' : 'Bloquear Empresa'}
        message={blockTarget?.isBlocked
          ? `¿Desbloquear "${blockTarget?.name}"? Podrán acceder al sistema nuevamente.`
          : `¿Bloquear "${blockTarget?.name}"? No podrán acceder al sistema.`}
        confirmText={blockTarget?.isBlocked ? 'Desbloquear' : 'Bloquear'}
        variant={blockTarget?.isBlocked ? 'warning' : 'danger'} />
    </div>
  );
}
