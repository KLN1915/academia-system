'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, FileText, ScanLine, BarChart3,
  LogOut, Shield, CreditCard, Building2, DollarSign, TrendingUp,
  ClipboardCheck, ChevronLeft, ChevronRight, Sun, Moon, GraduationCap,
} from 'lucide-react';
import type { User } from '@/types';

const tenantItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/alumnos', label: 'Alumnos', icon: Users },
  { href: '/dashboard/examenes', label: 'Exámenes', icon: FileText },
  { href: '/dashboard/calificar', label: 'Calificar', icon: ClipboardCheck },
  { href: '/dashboard/escanear', label: 'Escanear', icon: ScanLine },
  { href: '/dashboard/resultados', label: 'Resultados', icon: BarChart3 },
  { href: '/dashboard/suscripcion', label: 'Suscripción', icon: CreditCard, roles: ['ADMIN'] },
];

const superAdminItems = [
  { href: '/dashboard/admin', label: 'Panel General', icon: Shield },
  { href: '/dashboard/admin/clientes', label: 'Clientes', icon: Building2 },
  { href: '/dashboard/admin/pagos', label: 'Pagos', icon: DollarSign },
  { href: '/dashboard/admin/planes', label: 'Planes', icon: TrendingUp },
];

interface SidebarProps {
  user: User;
  onLogout: () => void;
  collapsed: boolean;
  onToggle: () => void;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
}

export default function Sidebar({ user, onLogout, collapsed, onToggle, theme, onThemeToggle }: SidebarProps) {
  const pathname = usePathname();
  const isSuperAdmin = user.role === 'SUPERADMIN';

  const items = isSuperAdmin
    ? superAdminItems
    : tenantItems.filter((item) => !item.roles || item.roles.includes(user.role));

  return (
    <aside className={`${collapsed ? 'w-[72px]' : 'w-64'} bg-white dark:bg-dark-100 border-r border-gray-200 dark:border-gray-700/50
      min-h-screen flex flex-col transition-all duration-300 relative`}>

      {/* Toggle button */}
      <button onClick={onToggle}
        className="absolute -right-3 top-20 z-10 w-6 h-6 bg-white dark:bg-dark-100 border border-gray-200 dark:border-gray-700
          rounded-full flex items-center justify-center shadow-sm hover:bg-gray-50 dark:hover:bg-dark-300 transition">
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      {/* Logo */}
      <div className={`p-4 ${collapsed ? 'px-3' : 'px-5'} border-b border-gray-200 dark:border-gray-700/50`}>
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-primary-500 to-primary-700 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-primary-500/20">
            <GraduationCap size={22} className="text-white" />
          </div>
          {!collapsed && (
            <div className="animate-[fadeIn_0.2s]">
              <h1 className="text-base font-bold text-gray-800 dark:text-white leading-tight">
                {isSuperAdmin ? 'Admin' : 'Academia'}
              </h1>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-widest">SaaS Platform</p>
            </div>
          )}
        </div>
      </div>

      {/* User info */}
      {!collapsed && (
        <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700/30">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold">
              {user.firstName[0]}{user.lastName[0]}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-200 truncate">{user.firstName} {user.lastName}</p>
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isSuperAdmin ? 'text-red-500' : 'text-primary-500'}`}>
                {user.role}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {!collapsed && isSuperAdmin && (
          <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-widest px-3 mb-2 mt-1">Administración</p>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href ||
            (item.href !== '/dashboard/admin' && item.href !== '/dashboard' && pathname.startsWith(item.href));

          return (
            <Link key={item.href} href={item.href}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                ${active
                  ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-700 dark:text-primary-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-dark-300 hover:text-gray-700 dark:hover:text-gray-200'}
                ${collapsed ? 'justify-center' : ''}`}>
              <Icon size={18} className={active ? 'text-primary-600 dark:text-primary-400' : ''} />
              {!collapsed && <span className="animate-[fadeIn_0.2s]">{item.label}</span>}
              {active && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700/50 space-y-1">
        {/* Theme toggle */}
        <button onClick={onThemeToggle}
          title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-gray-500 dark:text-gray-400
            hover:bg-gray-50 dark:hover:bg-dark-300 transition ${collapsed ? 'justify-center' : ''}`}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          {!collapsed && <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}</span>}
        </button>

        {/* Logout */}
        <button onClick={onLogout}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-gray-500 dark:text-gray-400
            hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition
            ${collapsed ? 'justify-center' : ''}`}>
          <LogOut size={18} />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  );
}
