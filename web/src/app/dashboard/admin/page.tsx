'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import {
  Building2, Users, FileText, ScanLine, DollarSign,
  TrendingUp, AlertCircle, CreditCard,
} from 'lucide-react';

export default function AdminPage() {
  const [stats, setStats] = useState<any>(null);
  const [pending, setPending] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/payments/pending'),
    ]).then(([s, p]) => {
      setStats(s);
      setPending(p as any[]);
    }).catch(() => {});
  }, []);

  const cards = [
    { label: 'Empresas', value: stats?.companies ?? '-', sub: `${stats?.newCompanies ?? 0} nuevas (30d)`, icon: Building2, color: 'bg-blue-500', href: '/dashboard/admin/clientes' },
    { label: 'Usuarios', value: stats?.users ?? '-', icon: Users, color: 'bg-indigo-500' },
    { label: 'Alumnos', value: stats?.students ?? '-', icon: Users, color: 'bg-green-500' },
    { label: 'Exámenes', value: stats?.exams ?? '-', icon: FileText, color: 'bg-purple-500' },
    { label: 'Escaneos', value: stats?.scans ?? '-', icon: ScanLine, color: 'bg-orange-500' },
    { label: 'Ingresos', value: stats ? `S/${Number(stats.revenue?.total || 0).toFixed(2)}` : '-', sub: `${stats?.revenue?.count ?? 0} pagos`, icon: DollarSign, color: 'bg-emerald-500', href: '/dashboard/admin/pagos' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Panel de Administración</h1>
      <p className="text-gray-500 mb-6">Control general del sistema</p>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {cards.map((card) => {
          const Icon = card.icon;
          const content = (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition">
              <div className={`${card.color} w-10 h-10 rounded-lg flex items-center justify-center mb-3`}>
                <Icon size={20} className="text-white" />
              </div>
              <p className="text-2xl font-bold text-gray-800">{card.value}</p>
              <p className="text-xs text-gray-500">{card.label}</p>
              {card.sub && <p className="text-xs text-green-600 mt-1">{card.sub}</p>}
            </div>
          );
          return card.href ? (
            <Link key={card.label} href={card.href}>{content}</Link>
          ) : (
            <div key={card.label}>{content}</div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link href="/dashboard/admin/clientes"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition flex items-center gap-4">
          <Building2 size={32} className="text-blue-500" />
          <div>
            <h3 className="font-semibold text-gray-800">Gestionar Clientes</h3>
            <p className="text-sm text-gray-500">Ver, bloquear, cambiar planes</p>
          </div>
        </Link>
        <Link href="/dashboard/admin/pagos"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition flex items-center gap-4">
          <CreditCard size={32} className="text-emerald-500" />
          <div>
            <h3 className="font-semibold text-gray-800">Pagos</h3>
            <p className="text-sm text-gray-500">Confirmar pagos, registrar cobros</p>
          </div>
        </Link>
        <Link href="/dashboard/admin/planes"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition flex items-center gap-4">
          <TrendingUp size={32} className="text-purple-500" />
          <div>
            <h3 className="font-semibold text-gray-800">Planes</h3>
            <p className="text-sm text-gray-500">Configurar límites y precios</p>
          </div>
        </Link>
      </div>

      {pending.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-yellow-800 flex items-center gap-2 mb-4">
            <AlertCircle size={20} /> Pagos Pendientes ({pending.length})
          </h2>
          <div className="space-y-3">
            {pending.slice(0, 5).map((p: any) => (
              <div key={p.id} className="flex justify-between items-center bg-white rounded-lg p-3 border border-yellow-100">
                <div>
                  <p className="font-medium text-gray-800">{p.company?.name}</p>
                  <p className="text-xs text-gray-500">{p.plan?.displayName} - {p.method} - Ref: {p.reference || 'N/A'}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-800">S/{Number(p.amount).toFixed(2)}</p>
                  <p className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleDateString('es-PE')}</p>
                </div>
              </div>
            ))}
          </div>
          <Link href="/dashboard/admin/pagos" className="text-yellow-700 text-sm font-medium mt-3 inline-block hover:underline">
            Ver todos los pagos pendientes
          </Link>
        </div>
      )}

      {stats?.blockedCompanies > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-red-700 text-sm font-medium">
            {stats.blockedCompanies} empresa(s) bloqueada(s)
          </p>
        </div>
      )}
    </div>
  );
}
