'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Trophy, CheckCircle, XCircle, BarChart3, FileSpreadsheet, FileText, Download } from 'lucide-react';
import SearchSelect from '@/components/ui/SearchSelect';
import { useToast } from '@/components/ui/Toast';
import type { Exam } from '@/types';

export default function ResultadosPage() {
  const toast = useToast();
  const [exams, setExams] = useState<Exam[]>([]);
  const [exporting, setExporting] = useState<string | null>(null);
  const [selectedExam, setSelectedExam] = useState('');
  const [ranking, setRanking] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [tab, setTab] = useState<'ranking' | 'stats'>('ranking');

  useEffect(() => { api.get<Exam[]>('/exams').then(setExams); }, []);

  useEffect(() => {
    if (!selectedExam) return;
    Promise.all([
      api.get<any[]>(`/results/exam/${selectedExam}/ranking`),
      api.get(`/results/exam/${selectedExam}/stats`),
    ]).then(([r, s]) => {
      setRanking(r);
      setStats(s);
    });
  }, [selectedExam]);

  const getMedal = (pos: number) => {
    if (pos === 1) return 'text-yellow-500';
    if (pos === 2) return 'text-gray-400';
    if (pos === 3) return 'text-amber-600';
    return 'text-gray-300';
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Resultados</h1>

      <div className="mb-6 max-w-md">
        <SearchSelect
          options={exams.map((e) => ({
            value: e.id,
            label: e.name,
            sub: `${new Date(e.date).toLocaleDateString('es-PE')} | ${e.totalQuestions} preg.`,
          }))}
          value={selectedExam}
          onChange={setSelectedExam}
          placeholder="Buscar examen..."
          label="Seleccionar Examen"
        />
      </div>

      {stats && stats.total > 0 && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
            {[
              { label: 'Evaluados', value: stats.total, color: 'text-gray-800' },
              { label: 'Promedio', value: stats.average, color: 'text-blue-600' },
              { label: 'Máxima', value: stats.max, color: 'text-green-600' },
              { label: 'Mínima', value: stats.min, color: 'text-red-600' },
              { label: 'Mediana', value: stats.median, color: 'text-purple-600' },
              { label: 'Aprobados', value: `${stats.approved} (${stats.approvalRate}%)`, color: 'text-green-600' },
              { label: 'Desaprobados', value: stats.failed, color: 'text-red-600' },
            ].map((item) => (
              <div key={item.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 text-center">
                <p className="text-xs text-gray-500">{item.label}</p>
                <p className={`text-xl font-bold ${item.color}`}>{item.value}</p>
              </div>
            ))}
          </div>

          {/* Approval bar */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-green-600 font-medium">Aprobados: {stats.approved}</span>
              <span className="text-gray-500">Nota aprobatoria: {stats.passingScore} / {stats.maxPossible}</span>
              <span className="text-red-600 font-medium">Desaprobados: {stats.failed}</span>
            </div>
            <div className="w-full bg-red-200 rounded-full h-4 overflow-hidden">
              <div className="bg-green-500 h-4 rounded-full transition-all flex items-center justify-center text-white text-xs font-bold"
                style={{ width: `${stats.approvalRate}%` }}>
                {stats.approvalRate}%
              </div>
            </div>
          </div>

          {/* Tabs + Export */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              <button onClick={() => setTab('ranking')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${tab === 'ranking' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}>
                <Trophy size={16} /> Ranking
              </button>
              <button onClick={() => setTab('stats')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${tab === 'stats' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}>
                <BarChart3 size={16} /> Por Sección
              </button>
            </div>
            <div className="flex gap-2">
              <button onClick={async () => {
                  setExporting('excel');
                  try {
                    const examName = exams.find((e) => e.id === selectedExam)?.name || 'resultados';
                    await api.download(`/exports/exam/${selectedExam}/excel`, `${examName}.xlsx`);
                    toast.success('Excel descargado');
                  } catch (err: any) { toast.error('Error', err.message); }
                  finally { setExporting(null); }
                }} disabled={exporting === 'excel'}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition">
                <FileSpreadsheet size={16} />
                {exporting === 'excel' ? 'Descargando...' : 'Excel'}
              </button>
              <button onClick={async () => {
                  setExporting('pdf');
                  try {
                    const examName = exams.find((e) => e.id === selectedExam)?.name || 'resultados';
                    await api.download(`/exports/exam/${selectedExam}/pdf`, `${examName}.pdf`);
                    toast.success('PDF descargado');
                  } catch (err: any) { toast.error('Error', err.message); }
                  finally { setExporting(null); }
                }} disabled={exporting === 'pdf'}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition">
                <FileText size={16} />
                {exporting === 'pdf' ? 'Descargando...' : 'PDF'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Ranking table */}
      {tab === 'ranking' && ranking.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-center px-3 py-3 font-medium text-gray-600 w-16">Pos.</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Alumno</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Grado</th>
                <th className="text-center px-3 py-3 font-medium text-gray-600">Buenas</th>
                <th className="text-center px-3 py-3 font-medium text-gray-600">Malas</th>
                <th className="text-center px-3 py-3 font-medium text-gray-600">Blanco</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Nota</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {ranking.map((r) => (
                <tr key={r.id} className={`hover:bg-gray-50 ${!r.passed ? 'bg-red-50/30' : ''}`}>
                  <td className="px-3 py-3 text-center">
                    {r.position <= 3 ? (
                      <Trophy size={20} className={`mx-auto ${getMedal(r.position)}`} />
                    ) : (
                      <span className="text-gray-400 font-medium">{r.position}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{r.student?.lastName}, {r.student?.firstName}</p>
                    <p className="text-xs text-gray-400">{r.student?.code}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.student?.grade} {r.student?.section}</td>
                  <td className="px-3 py-3 text-center text-green-600 font-medium">{r.correctCount}</td>
                  <td className="px-3 py-3 text-center text-red-600">{r.incorrectCount}</td>
                  <td className="px-3 py-3 text-center text-gray-400">{r.blankCount}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-xl font-bold">{Number(r.score)}</span>
                    <span className="text-gray-400 text-xs">/{Number(r.maxScore)}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium
                      ${r.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {r.passed ? <><CheckCircle size={12} /> APROBADO</> : <><XCircle size={12} /> DESAPROBADO</>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Stats by section */}
      {tab === 'stats' && stats?.bySection?.length > 0 && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-center px-3 py-3 font-medium text-gray-600 w-12">#</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Sección</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Evaluados</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Promedio</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Nota Máxima</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Aprobados</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">% Aprobación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stats.bySection.map((s: any, i: number) => {
                  const rate = s.total > 0 ? Math.round((s.approved / s.total) * 100) : 0;
                  return (
                    <tr key={s.section} className="hover:bg-gray-50">
                      <td className="px-3 py-3 text-center">
                        {i === 0 ? <Trophy size={18} className="mx-auto text-yellow-500" /> : <span className="text-gray-400">{i + 1}</span>}
                      </td>
                      <td className="px-4 py-3 font-medium">{s.section}</td>
                      <td className="px-4 py-3 text-center">{s.total}</td>
                      <td className="px-4 py-3 text-center font-bold text-lg">{s.average}</td>
                      <td className="px-4 py-3 text-center text-green-600 font-medium">{s.max}</td>
                      <td className="px-4 py-3 text-center">{s.approved}/{s.total}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div className={`h-2 rounded-full ${rate >= 60 ? 'bg-green-500' : rate >= 40 ? 'bg-yellow-500' : 'bg-red-500'}`}
                              style={{ width: `${rate}%` }} />
                          </div>
                          <span className="text-xs font-medium w-10">{rate}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Distribution chart */}
          {stats.distribution?.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Distribución de Notas</h3>
              <div className="flex items-end gap-2 h-40">
                {stats.distribution.map((d: any) => {
                  const maxCount = Math.max(...stats.distribution.map((x: any) => x.count));
                  const height = maxCount > 0 ? (d.count / maxCount) * 100 : 0;
                  const isPassRange = Number(d.range.split('-')[0]) >= stats.passingScore;
                  return (
                    <div key={d.range} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-xs font-medium text-gray-600">{d.count}</span>
                      <div className={`w-full rounded-t ${isPassRange ? 'bg-green-400' : 'bg-red-300'}`}
                        style={{ height: `${height}%`, minHeight: d.count > 0 ? '4px' : '0' }} />
                      <span className="text-xs text-gray-400">{d.range}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-center gap-4 mt-3 text-xs">
                <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-300 rounded" /> Desaprobados</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-400 rounded" /> Aprobados</span>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedExam && ranking.length === 0 && (
        <p className="text-center text-gray-500 py-8">No hay resultados. Ve a Calificar para ingresar notas.</p>
      )}
    </div>
  );
}
