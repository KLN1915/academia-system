'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Users, FileText, ScanLine, TrendingUp, ArrowRight, ClipboardCheck, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import type { UsageInfo, Exam } from '@/types';

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [recentExams, setRecentExams] = useState<Exam[]>([]);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'SUPERADMIN') { router.replace('/dashboard/admin'); return; }

    Promise.all([
      api.get('/company/stats'),
      api.get<UsageInfo>('/subscription/usage'),
      api.get<Exam[]>('/exams'),
    ]).then(([s, u, e]) => {
      setStats(s);
      setUsage(u);
      setRecentExams((e as Exam[]).slice(0, 5));
    }).catch(() => {});
  }, [user, router]);

  if (!user || user.role === 'SUPERADMIN') {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  const cards = [
    { label: 'Alumnos', value: stats?.students ?? '-', icon: Users, color: 'from-blue-500 to-blue-600', href: '/dashboard/alumnos' },
    { label: 'Exámenes', value: stats?.exams ?? '-', icon: FileText, color: 'from-emerald-500 to-emerald-600', href: '/dashboard/examenes' },
    { label: 'Escaneos', value: stats?.scans ?? '-', icon: ScanLine, color: 'from-purple-500 to-purple-600', href: '/dashboard/resultados' },
  ];

  const quickActions = [
    { label: 'Nuevo Alumno', href: '/dashboard/alumnos', icon: Users, color: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400' },
    { label: 'Crear Examen', href: '/dashboard/examenes', icon: FileText, color: 'bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400' },
    { label: 'Calificar', href: '/dashboard/calificar', icon: ClipboardCheck, color: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' },
    { label: 'Ver Resultados', href: '/dashboard/resultados', icon: BarChart3, color: 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400' },
  ];

  return (
    <div>
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Bienvenido, {user.firstName}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Aquí tienes un resumen de tu academia
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href}
              className="card p-6 hover:shadow-md transition group">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
                  <p className="text-3xl font-bold text-gray-800 dark:text-white mt-1">{card.value}</p>
                </div>
                <div className={`bg-gradient-to-br ${card.color} p-3.5 rounded-xl shadow-lg`}>
                  <Icon size={22} className="text-white" />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-3 text-xs text-gray-400 group-hover:text-primary-500 transition">
                <span>Ver detalle</span>
                <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick actions */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-4">Acciones Rápidas</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.label} href={action.href}
                  className={`${action.color} rounded-xl p-4 flex flex-col items-center gap-2 hover:scale-105 transition-transform`}>
                  <Icon size={22} />
                  <span className="text-xs font-medium">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Usage */}
        {usage && (
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Uso del Plan</h2>
              <span className="badge-blue">{usage.plan.displayName}</span>
            </div>
            <div className="space-y-4">
              {Object.entries(usage.usage).map(([key, val]) => {
                const label = key === 'students' ? 'Alumnos' : key === 'exams' ? 'Exámenes' : 'Escaneos/mes';
                const pct = val.max === -1 ? 3 : Math.min(100, (val.used / val.max) * 100);
                return (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-gray-500 dark:text-gray-400">{label}</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {val.used} <span className="text-gray-400">/ {val.max === -1 ? '∞' : val.max}</span>
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-dark-300 rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all duration-500 ${pct > 80 ? 'bg-red-500' : pct > 50 ? 'bg-yellow-500' : 'bg-primary-500'}`}
                        style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            {usage.subscription.endDate && (
              <p className="text-xs text-gray-400 mt-4 pt-3 border-t border-gray-100 dark:border-gray-700/50">
                Vence: {new Date(usage.subscription.endDate).toLocaleDateString('es-PE')}
              </p>
            )}
          </div>
        )}

        {/* Recent exams */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Últimos Exámenes</h2>
            <Link href="/dashboard/examenes" className="text-xs text-primary-500 hover:underline">Ver todos</Link>
          </div>
          {recentExams.length > 0 ? (
            <div className="space-y-3">
              {recentExams.map((exam) => (
                <div key={exam.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-700/30 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{exam.name}</p>
                    <p className="text-xs text-gray-400">{new Date(exam.date).toLocaleDateString('es-PE')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge-blue">{exam._count?.results || 0} res.</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-4">No hay exámenes aún</p>
          )}
        </div>
      </div>
    </div>
  );
}
