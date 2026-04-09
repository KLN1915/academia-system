'use client';

import { ScanLine, Smartphone, Zap, Lock } from 'lucide-react';
import Link from 'next/link';

export default function EscanearPage() {
  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-purple-100 p-2.5 rounded-xl">
          <ScanLine size={24} className="text-purple-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Corrección Automática</h1>
          <p className="text-sm text-gray-500">Escaneo de hojas de respuestas con IA</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Main card */}
        <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-2xl p-8 text-center mb-6">
          <div className="bg-purple-100 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Lock size={36} className="text-purple-500" />
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-3">
            Disponible en la versión Pro
          </h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto leading-relaxed">
            La corrección automática por escaneo estará disponible próximamente a través de nuestra
            <strong> aplicación móvil</strong>. Escanea las hojas de respuestas con la cámara de tu celular
            y obtén resultados al instante.
          </p>

          <div className="bg-white rounded-xl p-5 mb-6 text-left max-w-sm mx-auto">
            <h3 className="font-semibold text-gray-800 mb-3 text-sm">Cómo funcionará:</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="bg-purple-100 p-1.5 rounded-lg shrink-0 mt-0.5">
                  <Smartphone size={16} className="text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Abre la app en tu celular</p>
                  <p className="text-xs text-gray-500">Disponible para Android e iOS</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-purple-100 p-1.5 rounded-lg shrink-0 mt-0.5">
                  <ScanLine size={16} className="text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Escanea la hoja de respuestas</p>
                  <p className="text-xs text-gray-500">La IA detecta las respuestas marcadas</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-purple-100 p-1.5 rounded-lg shrink-0 mt-0.5">
                  <Zap size={16} className="text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">Resultados instantáneos</p>
                  <p className="text-xs text-gray-500">Nota, ranking y estadísticas al momento</p>
                </div>
              </div>
            </div>
          </div>

          <span className="inline-block bg-purple-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium opacity-60 cursor-not-allowed">
            Próximamente
          </span>
        </div>

        {/* Alternative */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
          <p className="text-gray-600 text-sm mb-3">
            Mientras tanto, puedes calificar manualmente ingresando las respuestas correctas de cada alumno.
          </p>
          <Link href="/dashboard/calificar"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition">
            Ir a Calificar Manual
          </Link>
        </div>
      </div>
    </div>
  );
}
