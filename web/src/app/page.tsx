'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import {
  ScanLine, Users, FileText, BarChart3, Shield, Zap,
  CheckCircle, ArrowRight, Star,
} from 'lucide-react';
import type { Plan } from '@/types';

export default function LandingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    // If already logged in, redirect to dashboard
    const token = api.getToken();
    if (token) {
      window.location.href = '/dashboard';
      return;
    }
    // Load plans for pricing section
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/plans`)
      .then((r) => r.json())
      .then(setPlans)
      .catch(() => {});
  }, []);

  const features = [
    {
      icon: ScanLine,
      title: 'Corrección Automática',
      description: 'Sube las hojas de respuestas y nuestro sistema las corrige automáticamente usando inteligencia artificial y visión por computadora.',
    },
    {
      icon: Users,
      title: 'Gestión de Alumnos',
      description: 'Registra alumnos individualmente o importa desde Excel. Organízalos por grado y sección.',
    },
    {
      icon: FileText,
      title: 'Exámenes Flexibles',
      description: 'Crea exámenes con la cantidad de preguntas que necesites. Define claves, puntaje positivo y negativo.',
    },
    {
      icon: BarChart3,
      title: 'Rankings y Estadísticas',
      description: 'Rankings generales y por aula. Estadísticas detalladas: promedio, mediana, máxima y mínima nota.',
    },
    {
      icon: Shield,
      title: 'Multi-Academia',
      description: 'Cada academia tiene su espacio independiente con sus propios alumnos, exámenes y resultados.',
    },
    {
      icon: Zap,
      title: 'Resultados Instantáneos',
      description: 'Los resultados están disponibles segundos después de escanear. Sin esperas, sin errores manuales.',
    },
  ];

  const steps = [
    { num: '1', title: 'Registra tu Academia', desc: 'Crea tu cuenta en menos de 1 minuto. Plan demo gratis.' },
    { num: '2', title: 'Sube tus Alumnos', desc: 'Importa desde Excel o regístralos uno a uno.' },
    { num: '3', title: 'Crea tu Examen', desc: 'Define preguntas y la clave de respuestas correctas.' },
    { num: '4', title: 'Escanea y Listo', desc: 'Sube las hojas y obtén notas y rankings al instante.' },
  ];

  const formatLimit = (val: number) => (val === -1 ? 'Ilimitado' : val.toLocaleString());

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-primary-700">Academia SaaS</h1>
          <div className="flex items-center gap-4">
            <a href="#planes" className="text-sm text-gray-600 hover:text-primary-600">Planes</a>
            <a href="#como-funciona" className="text-sm text-gray-600 hover:text-primary-600">Cómo funciona</a>
            <Link href="/login"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition">
              Iniciar Sesión
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white py-20">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
            Corrige exámenes en segundos,<br />no en horas
          </h2>
          <p className="text-xl text-primary-100 max-w-2xl mx-auto mb-8">
            Sistema inteligente de gestión de exámenes para academias y colegios.
            Corrección automática con IA, rankings instantáneos y estadísticas completas.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/login"
              className="px-8 py-3 bg-white text-primary-700 rounded-lg font-semibold hover:bg-primary-50 transition flex items-center gap-2">
              Empezar Gratis <ArrowRight size={18} />
            </Link>
            <a href="#como-funciona"
              className="px-8 py-3 border-2 border-white/30 text-white rounded-lg font-semibold hover:bg-white/10 transition">
              Ver Demo
            </a>
          </div>
          <p className="text-primary-200 text-sm mt-4">Plan demo gratuito por 30 días. Sin tarjeta de crédito.</p>
        </div>
      </section>

      {/* Problem / Solution */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h3 className="text-sm font-bold text-red-500 uppercase tracking-wider mb-2">El Problema</h3>
              <h2 className="text-3xl font-bold text-gray-800 mb-4">Corregir exámenes manualmente es lento y propenso a errores</h2>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2"><span className="text-red-400 mt-1">x</span> Registro de alumnos en Excel desordenado</li>
                <li className="flex items-start gap-2"><span className="text-red-400 mt-1">x</span> Corrección manual con máquina lectora OMR</li>
                <li className="flex items-start gap-2"><span className="text-red-400 mt-1">x</span> Errores frecuentes en el cálculo de notas</li>
                <li className="flex items-start gap-2"><span className="text-red-400 mt-1">x</span> Horas perdidas armando rankings</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-green-500 uppercase tracking-wider mb-2">La Solución</h3>
              <h2 className="text-3xl font-bold text-gray-800 mb-4">Automatiza todo el proceso con Academia SaaS</h2>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2"><CheckCircle size={18} className="text-green-500 mt-0.5 shrink-0" /> Importa alumnos desde Excel en un clic</li>
                <li className="flex items-start gap-2"><CheckCircle size={18} className="text-green-500 mt-0.5 shrink-0" /> Escanea hojas y obtén notas automáticamente</li>
                <li className="flex items-start gap-2"><CheckCircle size={18} className="text-green-500 mt-0.5 shrink-0" /> Cero errores: el sistema calcula todo</li>
                <li className="flex items-start gap-2"><CheckCircle size={18} className="text-green-500 mt-0.5 shrink-0" /> Rankings y estadísticas al instante</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-800 text-center mb-4">Todo lo que necesitas</h2>
          <p className="text-gray-500 text-center mb-12 max-w-xl mx-auto">
            Un sistema completo para gestionar los exámenes de tu academia de principio a fin.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition">
                  <div className="bg-primary-50 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                    <Icon size={24} className="text-primary-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="como-funciona" className="py-16 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-800 text-center mb-12">Cómo Funciona</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {steps.map((step) => (
              <div key={step.num} className="text-center">
                <div className="w-14 h-14 bg-primary-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  {step.num}
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">{step.title}</h3>
                <p className="text-sm text-gray-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="planes" className="py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-800 text-center mb-4">Planes y Precios</h2>
          <p className="text-gray-500 text-center mb-12">Elige el plan que se ajuste a tu academia</p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan, i) => {
              const popular = plan.name === 'pro';
              return (
                <div key={plan.id}
                  className={`rounded-xl border-2 p-6 relative ${popular ? 'border-primary-500 bg-primary-50 shadow-lg scale-105' : 'border-gray-200 bg-white'}`}>
                  {popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                      <Star size={12} /> Popular
                    </div>
                  )}
                  <h3 className="text-lg font-bold text-gray-800">{plan.displayName}</h3>
                  <div className="mt-3 mb-5">
                    <span className="text-3xl font-bold text-gray-800">
                      {Number(plan.price) === 0 ? 'Gratis' : `S/${Number(plan.price).toFixed(0)}`}
                    </span>
                    {Number(plan.price) > 0 && <span className="text-sm text-gray-500">/mes</span>}
                  </div>
                  <ul className="space-y-3 text-sm mb-6">
                    <li className="flex items-center gap-2">
                      <CheckCircle size={16} className="text-green-500" />
                      {formatLimit(plan.maxStudents)} alumnos
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle size={16} className="text-green-500" />
                      {formatLimit(plan.maxExams)} exámenes
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle size={16} className="text-green-500" />
                      {formatLimit(plan.maxScans)} escaneos/mes
                    </li>
                  </ul>
                  <Link href="/login"
                    className={`block text-center py-2.5 rounded-lg font-medium text-sm transition
                      ${popular ? 'bg-primary-600 text-white hover:bg-primary-700' : 'border border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
                    {Number(plan.price) === 0 ? 'Empezar Gratis' : 'Comenzar'}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-primary-700">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Empieza a automatizar tus exámenes hoy
          </h2>
          <p className="text-primary-100 mb-8">
            Únete a las academias que ya ahoran horas de trabajo en cada concurso.
            Plan demo gratuito, sin compromiso.
          </p>
          <Link href="/login"
            className="inline-flex items-center gap-2 px-8 py-3 bg-white text-primary-700 rounded-lg font-semibold hover:bg-primary-50 transition">
            Crear Cuenta Gratis <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm">Academia SaaS - Sistema de gestión de exámenes</p>
          <div className="flex gap-6 text-sm">
            <a href="#" className="hover:text-white">Soporte</a>
            <a href="#" className="hover:text-white">Contacto</a>
            <a href="/login" className="hover:text-white">Iniciar Sesión</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
