'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Plus, Eye, ClipboardCheck, FileText } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import Modal from '@/components/ui/Modal';
import Link from 'next/link';
import type { Exam, AnswerKeyItem } from '@/types';

export default function ExamenesPage() {
  const toast = useToast();
  const [exams, setExams] = useState<Exam[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [selected, setSelected] = useState<Exam | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [numQuestions, setNumQuestions] = useState(20);
  const [pointsPerQ, setPointsPerQ] = useState(1);
  const [passingScore, setPassingScore] = useState(15);
  const [useAnswerKey, setUseAnswerKey] = useState(true);
  const [answerKey, setAnswerKey] = useState<AnswerKeyItem[]>([]);

  const load = () => { api.get<Exam[]>('/exams').then(setExams); };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    setAnswerKey(Array.from({ length: numQuestions }, (_, i) => ({
      questionNumber: i + 1, correctAnswer: 'A',
    })));
  }, [numQuestions]);

  const openCreate = () => {
    setNumQuestions(20); setPointsPerQ(1); setPassingScore(15); setUseAnswerKey(true);
    setModalOpen(true);
  };

  const viewDetail = async (id: string) => {
    const exam = await api.get<Exam>(`/exams/${id}`);
    setSelected(exam);
    setDetailModal(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const form = new FormData(e.currentTarget);
    try {
      await api.post('/exams', {
        name: form.get('name'),
        description: form.get('description') || undefined,
        totalQuestions: numQuestions,
        pointsPerQuestion: pointsPerQ,
        negativePoints: Number(form.get('negativePoints')) || 0,
        passingScore,
        date: form.get('date'),
        answerKey: useAnswerKey ? answerKey : [],
      });
      toast.success('Examen creado', `${form.get('name')}`);
      setModalOpen(false);
      load();
    } catch (err: any) { toast.error('Error', err.message); }
    finally { setSaving(false); }
  };

  const maxScore = numQuestions * pointsPerQ;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-green-100 p-2.5 rounded-xl"><FileText size={24} className="text-green-600" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Exámenes</h1>
            <p className="text-sm text-gray-500">{exams.length} exámenes creados</p>
          </div>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition shadow-sm">
          <Plus size={16} /> Nuevo Examen
        </button>
      </div>

      {/* Exam list */}
      <div className="grid gap-3">
        {exams.map((exam) => (
          <div key={exam.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex justify-between items-center hover:shadow-md transition">
            <div>
              <h3 className="font-semibold text-gray-800">{exam.name}</h3>
              <div className="flex gap-3 mt-1 text-sm text-gray-500">
                <span>{new Date(exam.date).toLocaleDateString('es-PE')}</span>
                <span>{exam.totalQuestions} preguntas</span>
                <span className="text-green-600">{exam._count?.results || 0} resultados</span>
                <span>Aprueba: {(exam as any).passingScore || 0}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href={`/dashboard/calificar?examId=${exam.id}`}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-emerald-600 hover:bg-emerald-50 rounded-xl transition font-medium">
                <ClipboardCheck size={16} /> Calificar
              </Link>
              <button onClick={() => viewDetail(exam.id)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-primary-600 hover:bg-primary-50 rounded-xl transition font-medium">
                <Eye size={16} /> Detalle
              </button>
            </div>
          </div>
        ))}
        {exams.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <FileText size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">No hay exámenes creados</p>
            <button onClick={openCreate} className="mt-3 text-primary-600 text-sm font-medium hover:underline">
              Crear primer examen
            </button>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title="Crear Nuevo Examen" subtitle="Configura los parámetros del examen" size="xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Nombre *</label>
              <input name="name" required placeholder="Examen Mensual Abril"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Fecha *</label>
              <input name="date" type="date" required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Descripción</label>
              <input name="description" placeholder="Descripción opcional"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Preguntas</label>
              <input type="number" value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))}
                min={1} max={200} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Pts/pregunta</label>
              <input type="number" value={pointsPerQ} onChange={(e) => setPointsPerQ(Number(e.target.value))}
                step="0.25" min={0.25} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Pts negativos</label>
              <input name="negativePoints" type="number" defaultValue={0} step="0.25"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Aprobatorio</label>
              <input type="number" value={passingScore} onChange={(e) => setPassingScore(Number(e.target.value))}
                step="0.5" min={0} max={maxScore}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
          </div>

          <div className="bg-primary-50 rounded-xl p-3 text-sm text-primary-700 font-medium">
            Nota máxima: {maxScore} | Aprueba con: {passingScore} o más
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={useAnswerKey} onChange={(e) => setUseAnswerKey(e.target.checked)}
              className="w-4 h-4 text-primary-600 rounded" />
            <span className="text-sm text-gray-700">Definir clave de respuestas (para corrección automática)</span>
          </label>

          {useAnswerKey && (
            <div className="bg-gray-50 rounded-xl p-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Clave de Respuestas</h3>
              <div className="grid grid-cols-5 md:grid-cols-10 gap-2 max-h-52 overflow-y-auto">
                {answerKey.map((ak, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <span className="text-xs text-gray-400 w-5 text-right">{ak.questionNumber}.</span>
                    <select value={ak.correctAnswer}
                      onChange={(e) => { const u = [...answerKey]; u[i] = { ...ak, correctAnswer: e.target.value }; setAnswerKey(u); }}
                      className="px-1.5 py-1 border border-gray-200 rounded-lg text-sm bg-white">
                      {['A', 'B', 'C', 'D', 'E'].map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!useAnswerKey && (
            <p className="text-sm text-amber-600 bg-amber-50 rounded-xl p-3">
              Sin clave solo podrás calificar manualmente.
            </p>
          )}

          <div className="flex gap-3 pt-2 border-t border-gray-100">
            <button type="button" onClick={() => setModalOpen(false)}
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition shadow-sm">
              {saving ? 'Creando...' : 'Crear Examen'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal open={detailModal} onClose={() => setDetailModal(false)}
        title={selected?.name || ''} subtitle={selected ? new Date(selected.date).toLocaleDateString('es-PE') : ''} size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: 'Preguntas', value: selected.totalQuestions },
                { label: 'Pts/pregunta', value: selected.pointsPerQuestion },
                { label: 'Pts negativos', value: selected.negativePoints },
                { label: 'Aprobatorio', value: (selected as any).passingScore || 0 },
              ].map((item) => (
                <div key={item.label} className="bg-gray-50 rounded-xl p-3 text-center">
                  <p className="text-lg font-bold text-gray-800">{item.value}</p>
                  <p className="text-xs text-gray-500">{item.label}</p>
                </div>
              ))}
            </div>
            {selected.answerKey && selected.answerKey.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Clave de Respuestas</h3>
                <div className="flex flex-wrap gap-1.5">
                  {selected.answerKey.map((ak) => (
                    <span key={ak.questionNumber} className="bg-gray-100 px-2.5 py-1 rounded-lg text-xs font-mono">
                      {ak.questionNumber}:{ak.correctAnswer}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="flex gap-3 pt-3 border-t border-gray-100">
              <Link href={`/dashboard/calificar?examId=${selected.id}`}
                className="flex-1 text-center px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition">
                Calificar
              </Link>
              <Link href={`/dashboard/resultados`}
                className="flex-1 text-center px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
                Ver Resultados
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
