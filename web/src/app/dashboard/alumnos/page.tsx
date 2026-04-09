'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { api } from '@/lib/api';
import { Plus, Upload, Search, Edit2, Trash2, Loader2, Users } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Pagination from '@/components/ui/Pagination';
import type { Student } from '@/types';

export default function AlumnosPage() {
  const toast = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [grades, setGrades] = useState<{ grade: string; section: string }[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [dniLoading, setDniLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ code: '', firstName: '', lastName: '', grade: '', section: '', dni: '' });
  const fileRef = useRef<HTMLInputElement>(null);
  const searchTimer = useRef<any>(null);

  const load = useCallback((p = page, s = search, g = gradeFilter, sec = sectionFilter) => {
    const params = new URLSearchParams();
    params.set('page', String(p));
    params.set('limit', '30');
    if (s) params.set('search', s);
    if (g) params.set('grade', g);
    if (sec) params.set('section', sec);
    api.get<any>(`/students?${params}`).then((res) => {
      setStudents(res.data);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    });
  }, []);

  useEffect(() => {
    load(1, '', '', '');
    api.get<any[]>('/students/grades').then(setGrades);
  }, []);

  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => load(1, val, gradeFilter, sectionFilter), 300);
  };

  const openCreate = () => {
    setEditing(null);
    setFormData({ code: '', firstName: '', lastName: '', grade: '', section: '', dni: '' });
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setFormData({ code: s.code, firstName: s.firstName, lastName: s.lastName, grade: s.grade, section: s.section, dni: s.dni || '' });
    setModalOpen(true);
  };

  const lookupDni = async () => {
    if (formData.dni.length !== 8) { toast.warning('DNI inválido', 'Debe tener 8 dígitos'); return; }
    setDniLoading(true);
    try {
      const res = await api.get<any>(`/students/dni/${formData.dni}`);
      setFormData((prev) => ({ ...prev, firstName: res.firstName, lastName: res.lastName }));
      toast.success('DNI encontrado', res.fullName);
    } catch (err: any) { toast.error('No encontrado', err.message); }
    finally { setDniLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const data = { ...formData, dni: formData.dni || undefined };
    try {
      if (editing) {
        await api.patch(`/students/${editing.id}`, data);
        toast.success('Alumno actualizado', `${data.firstName} ${data.lastName}`);
      } else {
        await api.post('/students', data);
        toast.success('Alumno registrado', `${data.firstName} ${data.lastName}`);
      }
      setModalOpen(false);
      load(page, search, gradeFilter, sectionFilter);
      api.get<any[]>('/students/grades').then(setGrades);
    } catch (err: any) { toast.error('Error', err.message); }
    finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/students/${deleteTarget.id}`);
      toast.success('Alumno eliminado', `${deleteTarget.lastName}, ${deleteTarget.firstName}`);
      setDeleteTarget(null);
      load(page, search, gradeFilter, sectionFilter);
    } catch (err: any) { toast.error('Error', err.message); }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData(); fd.append('file', file);
    try {
      const res = await api.post<{ imported: number; total: number }>('/students/import', fd);
      toast.success('Importación exitosa', `${res.imported} alumnos importados`);
      load(1, search, gradeFilter, sectionFilter);
      api.get<any[]>('/students/grades').then(setGrades);
    } catch (err: any) { toast.error('Error en importación', err.message); }
    if (fileRef.current) fileRef.current.value = '';
  };

  const uniqueGrades = Array.from(new Set(grades.map((g) => g.grade))).sort();
  const uniqueSections = Array.from(new Set(grades.filter((g) => !gradeFilter || g.grade === gradeFilter).map((g) => g.section))).sort();

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-primary-100 p-2.5 rounded-xl">
            <Users size={24} className="text-primary-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Alumnos</h1>
            <p className="text-sm text-gray-500">{total} registrados</p>
          </div>
        </div>
        <div className="flex gap-3">
          <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImport} />
          <button onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 transition">
            <Upload size={16} /> Importar
          </button>
          <button onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition shadow-sm">
            <Plus size={16} /> Nuevo Alumno
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => handleSearch(e.target.value)}
            placeholder="Buscar por nombre, código o DNI..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
        </div>
        <select value={gradeFilter} onChange={(e) => { setGradeFilter(e.target.value); setSectionFilter(''); load(1, search, e.target.value, ''); }}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white">
          <option value="">Todos los grados</option>
          {uniqueGrades.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={sectionFilter} onChange={(e) => { setSectionFilter(e.target.value); load(1, search, gradeFilter, e.target.value); }}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white">
          <option value="">Todas</option>
          {uniqueSections.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50/80 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Código</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Nombre</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Grado</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Sección</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">DNI</th>
              <th className="text-right px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {students.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50/50 transition">
                <td className="px-4 py-3">
                  <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{s.code}</span>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-800">{s.lastName}, {s.firstName}</p>
                </td>
                <td className="px-4 py-3 text-gray-600">{s.grade}</td>
                <td className="px-4 py-3">
                  <span className="bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full text-xs font-medium">{s.section}</span>
                </td>
                <td className="px-4 py-3 text-gray-500 font-mono text-xs">{s.dni || '-'}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex gap-1 justify-end">
                    <button onClick={() => openEdit(s)}
                      className="p-2 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition">
                      <Edit2 size={15} />
                    </button>
                    <button onClick={() => setDeleteTarget(s)}
                      className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {students.length === 0 && (
          <div className="text-center py-12">
            <Users size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">No hay alumnos registrados</p>
            <button onClick={openCreate} className="mt-3 text-primary-600 text-sm font-medium hover:underline">
              Agregar primer alumno
            </button>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} total={total} onPageChange={(p) => load(p, search, gradeFilter, sectionFilter)} />
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Alumno' : 'Nuevo Alumno'}
        subtitle={editing ? `${editing.lastName}, ${editing.firstName}` : 'Completa los datos del alumno'}
        size="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* DNI lookup */}
          <div className="bg-gray-50 rounded-xl p-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Consulta DNI</label>
            <div className="flex gap-3">
              <input value={formData.dni}
                onChange={(e) => setFormData({ ...formData, dni: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                placeholder="Ingresa 8 dígitos del DNI"
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
              <button type="button" onClick={lookupDni} disabled={dniLoading || formData.dni.length !== 8}
                className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 disabled:opacity-40 flex items-center gap-2 transition">
                {dniLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                Consultar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Código *</label>
              <input value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                required placeholder="ALU001"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">DNI</label>
              <input value={formData.dni} disabled
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 text-gray-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Nombres *</label>
              <input value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Apellidos *</label>
              <input value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Grado *</label>
              <input value={formData.grade} onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                required placeholder="3ro Secundaria"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Sección *</label>
              <input value={formData.section} onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                required placeholder="A"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2 border-t border-gray-100">
            <button type="button" onClick={() => setModalOpen(false)}
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition shadow-sm">
              {saving ? 'Guardando...' : editing ? 'Actualizar' : 'Registrar Alumno'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Eliminar Alumno"
        message={`¿Eliminar a ${deleteTarget?.lastName}, ${deleteTarget?.firstName}? Esta acción no se puede deshacer.`}
        confirmText="Sí, eliminar"
      />
    </div>
  );
}
