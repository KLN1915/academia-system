'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { GraduationCap, Mail, Lock, Building2, User, Eye, EyeOff } from 'lucide-react';
import type { AuthResponse } from '@/types';

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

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
      router.push('/dashboard');
    } catch (err: any) {
      toast.error('Error de acceso', err.message);
    } finally { setLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await api.post<AuthResponse>('/auth/register', {
        companyName: form.get('companyName'),
        email: form.get('email'),
        password: form.get('password'),
        firstName: form.get('firstName'),
        lastName: form.get('lastName'),
      });
      api.setToken(res.accessToken);
      toast.success('Cuenta creada', 'Tu academia ha sido registrada exitosamente');
      router.push('/dashboard');
    } catch (err: any) {
      toast.error('Error', err.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col justify-center px-16">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-white/20 backdrop-blur-sm p-3 rounded-2xl">
              <GraduationCap size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Academia SaaS</h1>
              <p className="text-primary-200 text-sm">Sistema de Gestión de Exámenes</p>
            </div>
          </div>
          <h2 className="text-4xl font-bold text-white leading-tight mb-6">
            Califica exámenes<br />en segundos,<br />no en horas
          </h2>
          <p className="text-primary-100 text-lg leading-relaxed max-w-md">
            Gestiona alumnos, crea exámenes, califica y obtén rankings y estadísticas al instante.
          </p>
          <div className="mt-12 flex gap-8">
            {[
              { value: '500+', label: 'Academias' },
              { value: '50K+', label: 'Alumnos' },
              { value: '99.9%', label: 'Uptime' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-primary-200 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gray-50 dark:bg-dark-500">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="bg-primary-600 p-2.5 rounded-xl">
              <GraduationCap size={24} className="text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white">Academia SaaS</h1>
          </div>

          <div className="bg-white dark:bg-dark-100 rounded-2xl shadow-xl dark:shadow-none border border-gray-200 dark:border-gray-700/50 p-8">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                {isRegister ? 'Registra tu Academia' : 'Iniciar Sesión'}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {isRegister ? 'Crea tu cuenta en 1 minuto' : 'Ingresa a tu panel de control'}
              </p>
            </div>

            {!isRegister ? (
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
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  {loading ? 'Ingresando...' : 'Ingresar'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="label">Nombre de la Academia</label>
                  <div className="relative">
                    <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input name="companyName" required placeholder="Academia Einstein"
                      className="input-field pl-10" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Nombres</label>
                    <input name="firstName" required className="input-field" />
                  </div>
                  <div>
                    <label className="label">Apellidos</label>
                    <input name="lastName" required className="input-field" />
                  </div>
                </div>
                <div>
                  <label className="label">Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input name="email" type="email" required className="input-field pl-10" />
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
                  {loading ? 'Registrando...' : 'Crear Academia Gratis'}
                </button>
              </form>
            )}

            <div className="mt-5 text-center">
              <button onClick={() => setIsRegister(!isRegister)}
                className="text-primary-600 dark:text-primary-400 hover:underline text-sm font-medium">
                {isRegister ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate gratis'}
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-4">
            Al registrarte obtienes 30 días de prueba gratuita
          </p>
        </div>
      </div>
    </div>
  );
}
