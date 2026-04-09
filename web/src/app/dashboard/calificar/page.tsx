'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Save, CheckCircle, XCircle, ChevronLeft, Search } from 'lucide-react';
import Link from 'next/link';
import SearchSelect from '@/components/ui/SearchSelect';
import { useToast } from '@/components/ui/Toast';
import type { Exam, Student } from '@/types';

interface GradeEntry {
  studentId: string;
  code: string;
  name: string;
  grade: string;
  section: string;
  correctCount: number | '';
  saved: boolean;
}

export default function CalificarPage() {
  const searchParams = useSearchParams();
  const examIdParam = searchParams.get('examId');

  const [exams, setExams] = useState<Exam[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [selectedExam, setSelectedExam] = useState<string>(examIdParam || '');
  const [examDetail, setExamDetail] = useState<any>(null);
  const [grades, setGrades] = useState<GradeEntry[]>([]);
  const [gradeFilter, setGradeFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    Promise.all([
      api.get<Exam[]>('/exams'),
      api.get<any>('/students?limit=5000'),
    ]).then(([e, s]) => {
      setExams(e);
      setAllStudents(s.data || s);
    });
  }, []);

  useEffect(() => {
    if (!selectedExam) return;
    api.get<any>(`/exams/${selectedExam}`).then(setExamDetail);
  }, [selectedExam]);

  const loadGrades = useCallback(() => {
    if (!selectedExam || !allStudents.length) return;

    api.get<any[]>(`/results/exam/${selectedExam}/ranking`).then((ranking) => {
      const resultMap = new Map(ranking.map((r: any) => [r.studentId, r]));

      const entries: GradeEntry[] = allStudents.map((s) => {
        const existing = resultMap.get(s.id);
        return {
          studentId: s.id,
          code: s.code,
          name: `${s.lastName}, ${s.firstName}`,
          grade: s.grade,
          section: s.section,
          correctCount: existing ? existing.correctCount : '',
          saved: !!existing,
        };
      });
      setGrades(entries);
    }).catch(() => {
      setGrades(allStudents.map((s) => ({
        studentId: s.id, code: s.code, name: `${s.lastName}, ${s.firstName}`,
        grade: s.grade, section: s.section, correctCount: '', saved: false,
      })));
    });
  }, [selectedExam, allStudents]);

  useEffect(() => { loadGrades(); }, [loadGrades]);

  // Filtered grades
  const filteredGrades = useMemo(() => {
    return grades.filter((g) => {
      if (gradeFilter && g.grade !== gradeFilter) return false;
      if (sectionFilter && g.section !== sectionFilter) return false;
      if (studentSearch) {
        const q = studentSearch.toLowerCase();
        if (!`${g.name} ${g.code}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [grades, gradeFilter, sectionFilter, studentSearch]);

  const updateGrade = (studentId: string, value: string) => {
    const num = value === '' ? '' : Math.min(Math.max(0, Number(value)), examDetail?.totalQuestions || 100);
    setGrades((prev) => prev.map((g) =>
      g.studentId === studentId ? { ...g, correctCount: num, saved: false } : g
    ));
  };

  const saveAll = async () => {
    const toSave = filteredGrades.filter((g) => g.correctCount !== '' && !g.saved);
    if (!toSave.length) { toast.info('Sin cambios', 'No hay calificaciones nuevas para guardar'); return; }

    setSaving(true);
    try {
      await api.post('/results/manual-batch', {
        examId: selectedExam,
        grades: toSave.map((g) => ({ studentId: g.studentId, correctCount: Number(g.correctCount) })),
      });
      setGrades((prev) => prev.map((g) => {
        const wasSaved = toSave.find((t) => t.studentId === g.studentId);
        return wasSaved ? { ...g, saved: true } : g;
      }));
      toast.success('Guardado', `${toSave.length} calificaciones guardadas`);
    } catch (err: any) { toast.error('Error', err.message); }
    finally { setSaving(false); }
  };

  const saveSingle = async (studentId: string) => {
    const g = grades.find((x) => x.studentId === studentId);
    if (!g || g.correctCount === '') return;
    try {
      await api.post('/results/manual', {
        studentId: g.studentId, examId: selectedExam, correctCount: Number(g.correctCount),
      });
      setGrades((prev) => prev.map((x) => x.studentId === studentId ? { ...x, saved: true } : x));
    } catch (err: any) { toast.error('Error', err.message); }
  };

  const passingScore = examDetail ? Number(examDetail.passingScore) : 0;
  const totalQ = examDetail?.totalQuestions || 0;
  const ptsPerQ = examDetail ? Number(examDetail.pointsPerQuestion) : 1;
  const getScore = (correct: number | '') => correct === '' ? '-' : correct * ptsPerQ;
  const isPassed = (correct: number | '') => correct === '' ? null : correct * ptsPerQ >= passingScore;

  const uniqueGrades = Array.from(new Set(allStudents.map((s) => s.grade))).sort();
  const uniqueSections = Array.from(new Set(allStudents.filter((s) => !gradeFilter || s.grade === gradeFilter).map((s) => s.section))).sort();
  const savedCount = filteredGrades.filter((g) => g.saved).length;
  const pendingCount = filteredGrades.filter((g) => g.correctCount !== '' && !g.saved).length;

  // Exam options for SearchSelect
  const examOptions = exams.map((e) => ({
    value: e.id,
    label: e.name,
    sub: `${e.totalQuestions} preg. | ${new Date(e.date).toLocaleDateString('es-PE')}`,
  }));

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/dashboard/examenes" className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft size={20} /></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-800">Calificar Examen</h1>
          <p className="text-sm text-gray-500">Ingresa cuántas buenas tuvo cada alumno</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <SearchSelect options={examOptions} value={selectedExam} onChange={setSelectedExam}
            placeholder="Buscar examen..." label="Examen" />
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Grado</label>
            <select value={gradeFilter} onChange={(e) => { setGradeFilter(e.target.value); setSectionFilter(''); }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option value="">Todos</option>
              {uniqueGrades.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Sección</label>
            <select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option value="">Todas</option>
              {uniqueSections.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Buscar alumno</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Nombre o código..."
                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
          </div>
          {examDetail && (
            <div className="bg-gray-50 rounded-lg p-2 text-xs text-gray-600 flex flex-col justify-center">
              <div>Preguntas: <strong>{totalQ}</strong> | Pts: <strong>{ptsPerQ}</strong></div>
              <div>Max: <strong>{totalQ * ptsPerQ}</strong> | Aprueba: <strong>{passingScore}</strong></div>
            </div>
          )}
        </div>
      </div>

      {selectedExam && filteredGrades.length > 0 && (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-gray-500">
              {filteredGrades.length} alumnos | {savedCount} calificados | {pendingCount} por guardar
            </div>
            <button onClick={saveAll} disabled={saving || pendingCount === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700 disabled:opacity-50">
              <Save size={16} /> {saving ? 'Guardando...' : `Guardar Todo (${pendingCount})`}
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-3 py-3 font-medium text-gray-600 w-12">#</th>
                  <th className="text-left px-3 py-3 font-medium text-gray-600 w-24">Código</th>
                  <th className="text-left px-3 py-3 font-medium text-gray-600">Alumno</th>
                  <th className="text-left px-3 py-3 font-medium text-gray-600 w-28">Grado</th>
                  <th className="text-center px-3 py-3 font-medium text-gray-600 w-28">Buenas (/{totalQ})</th>
                  <th className="text-center px-3 py-3 font-medium text-gray-600 w-20">Nota</th>
                  <th className="text-center px-3 py-3 font-medium text-gray-600 w-28">Estado</th>
                  <th className="text-center px-3 py-3 w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredGrades.map((g, i) => {
                  const score = getScore(g.correctCount);
                  const passed = isPassed(g.correctCount);
                  return (
                    <tr key={g.studentId} className={`hover:bg-gray-50 ${g.saved ? 'bg-green-50/30' : ''}`}>
                      <td className="px-3 py-2 text-gray-400 text-xs">{i + 1}</td>
                      <td className="px-3 py-2 font-mono text-xs">{g.code}</td>
                      <td className="px-3 py-2 font-medium text-sm">{g.name}</td>
                      <td className="px-3 py-2 text-xs text-gray-500">{g.grade} {g.section}</td>
                      <td className="px-3 py-2 text-center">
                        <input type="number" value={g.correctCount} min={0} max={totalQ}
                          onChange={(e) => updateGrade(g.studentId, e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveSingle(g.studentId); } }}
                          className={`w-16 px-2 py-1 border rounded text-center text-sm ${g.saved ? 'border-green-300 bg-green-50' : 'border-gray-300'}`}
                          placeholder="-" />
                      </td>
                      <td className="px-3 py-2 text-center font-bold">{score}</td>
                      <td className="px-3 py-2 text-center">
                        {passed !== null && (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium
                            ${passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {passed ? 'Aprobado' : 'Desaprobado'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {g.saved && <CheckCircle size={14} className="text-green-500 mx-auto" />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedExam && filteredGrades.length === 0 && grades.length > 0 && (
        <p className="text-center text-gray-500 py-8">No hay alumnos con los filtros seleccionados</p>
      )}
      {selectedExam && grades.length === 0 && (
        <p className="text-center text-gray-500 py-8">No hay alumnos registrados. Agrega alumnos primero.</p>
      )}
    </div>
  );
}
