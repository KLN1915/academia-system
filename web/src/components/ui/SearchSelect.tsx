'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';

interface Option {
  value: string;
  label: string;
  sub?: string;
}

interface SearchSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

export default function SearchSelect({ options, value, onChange, placeholder = 'Seleccionar...', label, className = '' }: SearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = options.filter((o) =>
    `${o.label} ${o.sub || ''}`.toLowerCase().includes(search.toLowerCase()),
  );

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={`relative ${className}`}>
      {label && <label className="label">{label}</label>}
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between input-field text-left">
        <span className={selected ? 'text-gray-800 dark:text-gray-200' : 'text-gray-400'}>
          {selected ? selected.label : placeholder}
        </span>
        <div className="flex items-center gap-1">
          {value && (
            <span onClick={(e) => { e.stopPropagation(); onChange(''); setSearch(''); }}
              className="p-0.5 hover:bg-gray-100 dark:hover:bg-dark-300 rounded"><X size={14} className="text-gray-400" /></span>
          )}
          <ChevronDown size={16} className="text-gray-400" />
        </div>
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-dark-100 border border-gray-200 dark:border-gray-700
          rounded-xl shadow-lg max-h-64 overflow-hidden">
          <div className="p-2 border-b border-gray-100 dark:border-gray-700/50">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="w-full pl-8 pr-3 py-2 text-sm bg-gray-50 dark:bg-dark-300 border border-gray-200 dark:border-gray-600
                  rounded-lg text-gray-700 dark:text-gray-200 focus:ring-1 focus:ring-primary-500 outline-none"
                autoFocus />
            </div>
          </div>
          <div className="overflow-y-auto max-h-48">
            {filtered.length === 0 && (
              <p className="text-center text-gray-400 text-sm py-3">Sin resultados</p>
            )}
            {filtered.map((o) => (
              <button key={o.value} type="button"
                onClick={() => { onChange(o.value); setOpen(false); setSearch(''); }}
                className={`w-full text-left px-3 py-2.5 text-sm hover:bg-primary-50 dark:hover:bg-primary-500/10 flex flex-col transition
                  ${o.value === value ? 'bg-primary-50 dark:bg-primary-500/10 text-primary-700 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300'}`}>
                <span>{o.label}</span>
                {o.sub && <span className="text-xs text-gray-400 dark:text-gray-500">{o.sub}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
