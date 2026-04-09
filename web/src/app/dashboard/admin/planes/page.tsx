'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ChevronLeft, Save } from 'lucide-react';
import Link from 'next/link';
import type { Plan } from '@/types';

export default function PlanesPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const load = () => {
    api.get<Plan[]>('/plans').then(setPlans);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (planId: string, e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      await api.patch(`/admin/plans/${planId}`, {
        displayName: form.get('displayName'),
        maxStudents: Number(form.get('maxStudents')),
        maxExams: Number(form.get('maxExams')),
        maxScans: Number(form.get('maxScans')),
        price: Number(form.get('price')),
      });
      setMessage('Plan actualizado correctamente');
      setEditing(null);
      load();
    } catch (err: any) {
      setMessage(err.message);
    }
  };

  const formatLimit = (val: number) => (val === -1 ? 'Ilimitado' : val.toLocaleString());

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/admin" className="p-2 hover:bg-gray-100 rounded-lg">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Configuración de Planes</h1>
          <p className="text-sm text-gray-500">Editar precios y límites de cada plan</p>
        </div>
      </div>

      {message && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm flex justify-between">
          {message}
          <button onClick={() => setMessage('')} className="font-bold">x</button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {plans.map((plan) => (
          <div key={plan.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-primary-500 to-primary-700 p-4 text-white">
              <h2 className="text-xl font-bold">{plan.displayName}</h2>
              <p className="text-primary-100 text-sm">Plan: {plan.name}</p>
            </div>

            {editing === plan.id ? (
              <form onSubmit={(e) => handleSave(plan.id, e)} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Nombre visible</label>
                  <input name="displayName" defaultValue={plan.displayName} required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Max Alumnos (-1 = ilimitado)</label>
                    <input name="maxStudents" type="number" defaultValue={plan.maxStudents} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Max Exámenes</label>
                    <input name="maxExams" type="number" defaultValue={plan.maxExams} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Max Escaneos/mes</label>
                    <input name="maxScans" type="number" defaultValue={plan.maxScans} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Precio (S/)</label>
                    <input name="price" type="number" step="0.01" defaultValue={Number(plan.price)} required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700">
                    <Save size={16} /> Guardar
                  </button>
                  <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm">
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-6">
                <div className="text-3xl font-bold text-gray-800 mb-4">
                  {Number(plan.price) === 0 ? 'Gratis' : `S/${Number(plan.price).toFixed(2)}`}
                  {Number(plan.price) > 0 && <span className="text-sm font-normal text-gray-500">/mes</span>}
                </div>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">Alumnos</span>
                    <span className="font-medium">{formatLimit(plan.maxStudents)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">Exámenes</span>
                    <span className="font-medium">{formatLimit(plan.maxExams)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">Escaneos/mes</span>
                    <span className="font-medium">{formatLimit(plan.maxScans)}</span>
                  </div>
                </div>
                <button onClick={() => setEditing(plan.id)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                  Editar Plan
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
