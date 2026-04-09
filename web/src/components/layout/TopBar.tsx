'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Search, Bell, Menu, X } from 'lucide-react';
import type { User } from '@/types';

const breadcrumbMap: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/alumnos': 'Alumnos',
  '/dashboard/examenes': 'Exámenes',
  '/dashboard/calificar': 'Calificar',
  '/dashboard/escanear': 'Escanear',
  '/dashboard/resultados': 'Resultados',
  '/dashboard/suscripcion': 'Suscripción',
  '/dashboard/admin': 'Panel Admin',
  '/dashboard/admin/clientes': 'Clientes',
  '/dashboard/admin/pagos': 'Pagos',
  '/dashboard/admin/planes': 'Planes',
};

export default function TopBar({ user }: { user: User }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const currentPage = breadcrumbMap[pathname] || 'Dashboard';
  const parentPage = pathname.split('/').length > 3
    ? breadcrumbMap[pathname.split('/').slice(0, -1).join('/')] : null;

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  return (
    <header className="h-16 bg-white/80 dark:bg-dark-100/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700/50
      flex items-center justify-between px-6 sticky top-0 z-30">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        {parentPage && (
          <>
            <span className="text-sm text-gray-400 dark:text-gray-500">{parentPage}</span>
            <span className="text-gray-300 dark:text-gray-600">/</span>
          </>
        )}
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">{currentPage}</h2>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-3">
        {/* Search trigger */}
        <button onClick={() => setSearchOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-dark-300 rounded-lg text-sm text-gray-400
            hover:bg-gray-200 dark:hover:bg-dark-400 transition">
          <Search size={14} />
          <span className="hidden md:inline">Buscar...</span>
          <kbd className="hidden md:inline text-[10px] bg-gray-200 dark:bg-dark-400 px-1.5 py-0.5 rounded font-mono">Ctrl+K</kbd>
        </button>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-300 transition">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* User avatar */}
        <div className="flex items-center gap-2 pl-3 border-l border-gray-200 dark:border-gray-700">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold">
            {user.firstName[0]}{user.lastName[0]}
          </div>
          <div className="hidden md:block">
            <p className="text-xs font-medium text-gray-700 dark:text-gray-200">{user.firstName}</p>
            <p className="text-[10px] text-gray-400">{user.role}</p>
          </div>
        </div>
      </div>

      {/* Search overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-start justify-center pt-[15vh]"
          onClick={() => setSearchOpen(false)}>
          <div className="bg-white dark:bg-dark-100 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-[scaleIn_0.15s_ease-out]"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-700/50">
              <Search size={20} className="text-gray-400" />
              <input ref={searchRef} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar alumnos, exámenes, resultados..."
                className="flex-1 bg-transparent outline-none text-gray-700 dark:text-gray-200 placeholder-gray-400" />
              <button onClick={() => setSearchOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-300">
                <X size={16} className="text-gray-400" />
              </button>
            </div>
            <div className="p-4 text-center text-gray-400 text-sm py-8">
              <p>Escribe para buscar en todo el sistema</p>
              <p className="text-xs mt-1 text-gray-300 dark:text-gray-600">ESC para cerrar</p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
