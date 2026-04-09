'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { GraduationCap, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import type { AuthResponse } from '@/types';

interface TenantInfo { id: string; name: string; slug: string; logoUrl?: string; }

export default function TenantLoginPage() {
  const params = useParams();
  const slug = params.slug as string;
  const router = useRouter();
  const toast = useToast();
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // If already logged in, go to dashboard
    const token = api.getToken();
    if (token) { router.push(`/t/${slug}/dashboard`); return; }

    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/company/resolve/${slug}`)
      .then((r) => { if (!r.ok) throw new Error('not found'); return r.json(); })
      .then(setTenant)
      .catch(() => setError('Academia no encontrada'));
  }, [slug, router]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await api.post<AuthResponse>('/auth/login', {
        email: form.get('email'),
        password: form.get('password'),
      });
      api.setToken(res.accessToken);
      toast.success('Bienvenido', `Hola, ${res.user.firstName}`);
      router.push(`/t/${slug}/dashboard`);
    } catch (err: any) {
      toast.error('Error', err.message);
    } finally { setLoading(false); }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-500">
        <p className="text-gray-500">Academia no encontrada</p>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-500">
        <div className="w-8 h-8 border-2 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-dark-100 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700/50 p-8">
          {/* Branding */}
          <div className="text-center mb-8">
            {tenant.logoUrl ? (
              <img src={tenant.logoUrl} alt={tenant.name} className="w-16 h-16 mx-auto mb-4 rounded-xl object-cover" />
            ) : (
              <div className="bg-gradient-to-br from-primary-500 to-primary-700 w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <GraduationCap size={28} className="text-white" />
              </div>
            )}
            <h1 className="text-xl font-bold text-gray-800 dark:text-white">{tenant.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Ingresa a tu cuenta</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input name="email" type="email" required placeholder="correo@ejemplo.com"
                  className="input-field pl-10" />
              </div>
            </div>
            <div>
              <label className="label">Contraseña</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input name="password" type={showPass ? 'text' : 'password'} required minLength={6}
                  className="input-field pl-10 pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700/50 text-center">
            <p className="text-xs text-gray-400 flex items-center justify-center gap-1">
              Powered by <GraduationCap size={12} /> Academia SaaS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
