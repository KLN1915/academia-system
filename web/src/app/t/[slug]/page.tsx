'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { GraduationCap, CheckCircle, ArrowRight } from 'lucide-react';

interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
}

export default function TenantLandingPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/company/resolve/${slug}`)
      .then((r) => { if (!r.ok) throw new Error('Academia no encontrada'); return r.json(); })
      .then(setTenant)
      .catch((e) => setError(e.message));
  }, [slug]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-500">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-300 mb-4">404</h1>
          <p className="text-gray-500 mb-4">Academia no encontrada</p>
          <Link href="/" className="text-primary-600 hover:underline text-sm">Ir al inicio</Link>
        </div>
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
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-dark-100 rounded-3xl shadow-2xl max-w-md w-full p-10 text-center">
        {tenant.logoUrl ? (
          <img src={tenant.logoUrl} alt={tenant.name} className="w-20 h-20 mx-auto mb-6 rounded-2xl object-cover" />
        ) : (
          <div className="bg-gradient-to-br from-primary-500 to-primary-700 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <GraduationCap size={36} className="text-white" />
          </div>
        )}

        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">{tenant.name}</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-8">Portal de gestión académica</p>

        <Link href={`/t/${slug}/login`}
          className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-base">
          Ingresar <ArrowRight size={18} />
        </Link>

        <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700/50">
          <p className="text-xs text-gray-400 flex items-center justify-center gap-1">
            Powered by <GraduationCap size={12} /> Academia SaaS
          </p>
        </div>
      </div>
    </div>
  );
}
