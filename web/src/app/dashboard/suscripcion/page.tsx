'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { CreditCard, Check } from 'lucide-react';
import type { UsageInfo, Plan } from '@/types';

export default function SuscripcionPage() {
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<UsageInfo>('/subscription/usage'),
      api.get<Plan[]>('/plans'),
    ]).then(([u, p]) => {
      setUsage(u);
      setPlans(p);
    });
  }, []);

  const formatLimit = (val: number) => (val === -1 ? 'Ilimitado' : val.toLocaleString());

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Suscripción</h1>

      {usage && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <CreditCard size={24} className="text-primary-600" />
            <div>
              <h2 className="text-lg font-semibold">Plan Actual: {usage.plan.displayName}</h2>
              {usage.subscription.endDate && (
                <p className="text-sm text-gray-500">
                  Vence: {new Date(usage.subscription.endDate).toLocaleDateString('es-PE')}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {Object.entries(usage.usage).map(([key, val]) => {
              const label = key === 'students' ? 'Alumnos' : key === 'exams' ? 'Exámenes' : 'Escaneos/mes';
              const pct = val.max === -1 ? 5 : Math.min(100, (val.used / val.max) * 100);
              return (
                <div key={key} className="border border-gray-200 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className="text-xl font-bold">{val.used} <span className="text-sm font-normal text-gray-400">/ {formatLimit(val.max)}</span></p>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div className={`h-2 rounded-full ${pct > 80 ? 'bg-red-500' : 'bg-primary-500'}`}
                      style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <h2 className="text-lg font-semibold text-gray-800 mb-4">Planes Disponibles</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const isCurrent = usage?.plan.id === plan.id;
          return (
            <div key={plan.id}
              className={`rounded-xl border-2 p-6 ${isCurrent ? 'border-primary-500 bg-primary-50' : 'border-gray-200 bg-white'}`}>
              <h3 className="text-lg font-bold">{plan.displayName}</h3>
              <p className="text-3xl font-bold mt-2">
                {Number(plan.price) === 0 ? 'Gratis' : `S/${plan.price}`}
                {Number(plan.price) > 0 && <span className="text-sm font-normal text-gray-500">/mes</span>}
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-center gap-2"><Check size={16} className="text-green-500" /> {formatLimit(plan.maxStudents)} alumnos</li>
                <li className="flex items-center gap-2"><Check size={16} className="text-green-500" /> {formatLimit(plan.maxExams)} exámenes</li>
                <li className="flex items-center gap-2"><Check size={16} className="text-green-500" /> {formatLimit(plan.maxScans)} escaneos/mes</li>
              </ul>
              {isCurrent && (
                <p className="mt-4 text-center text-primary-700 font-medium text-sm">Plan actual</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
