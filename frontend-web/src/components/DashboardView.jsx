import React from 'react';
import { Wallet, ArrowUpRight, ShieldCheck, Zap, History, Smartphone, Lightbulb, Wifi, Flame } from 'lucide-react';
import { ProviderLogo } from '../utils/logos';

export const DashboardView = ({ user, onSelectService, setActiveTab, transacciones = [] }) => {
  const serviciosRapidos = [
    { id: 'CFE-01', nombre: 'CFE', sub: 'Luz y Energía', logo: 'cfe' },
    { id: 'TELCEL-50', nombre: 'Telcel', sub: 'Recarga $50', logo: 'telcel' },
    { id: 'TELMEX-01', nombre: 'Telmex', sub: 'Recibo Infinitum', logo: 'telmex' },
    { id: 'NATURGY-01', nombre: 'Naturgy', sub: 'Gas Natural', logo: 'naturgy' },
  ];

  const ultimasTransacciones = transacciones.slice(0, 4);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Saludo y Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            ¡Hola, {user.nombre || 'Usuario'}! 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Bienvenido a tu portal financiero integrado con Gesto Pago.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('catalogo')}
            className="inline-flex items-center gap-2 bg-brand-700 hover:bg-brand-800 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md shadow-brand-700/20 transition"
          >
            <Zap className="w-4 h-4" />
            Pagar Nuevo Servicio
          </button>
        </div>
      </div>

      {/* Grid Superior: Tarjeta Bancaria + Resumen Rápido */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Tarjeta Bancaria Virtual */}
        <div className="lg:col-span-2 relative overflow-hidden rounded-3xl bg-gradient-to-tr from-slate-900 via-brand-900 to-sky-900 p-8 text-white shadow-xl shadow-brand-900/10">
          {/* Círculos decorativos de fondo */}
          <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute right-20 top-0 w-40 h-40 bg-brand-500/20 rounded-full blur-xl pointer-events-none" />

          <div className="relative z-10 flex flex-col justify-between h-full min-h-[200px]">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-sky-300 uppercase tracking-widest">Cuenta de Débito Digital</span>
                <p className="text-xs text-slate-300 font-mono mt-0.5">{user.numeroCuenta || 'CTA-0000000000'}</p>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {user.estatusCuenta || 'ACTIVA'}
              </div>
            </div>

            <div className="my-6">
              <span className="text-xs text-slate-300">Saldo Disponible para Pagos</span>
              <div className="text-4xl sm:text-5xl font-black tracking-tight mt-1 text-white flex items-baseline gap-2">
                ${Number(user.saldo || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                <span className="text-sm font-semibold text-sky-300">MXN</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-300 pt-4 border-t border-white/10">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Operaciones protegidas con token e idempotencia</span>
              </div>
              <span className="font-semibold text-white tracking-wider">{user.nombreCompleto || user.nombre}</span>
            </div>
          </div>
        </div>

        {/* Accesos Rápidos de Pago */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
              Pagos Frecuentes
            </h3>
            <p className="text-xs text-slate-500 mb-4">Servicios más utilizados por los clientes</p>

            <div className="grid grid-cols-2 gap-3">
              {serviciosRapidos.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onSelectService(s.id)}
                  className="flex flex-col items-center p-3 rounded-2xl border border-slate-100 hover:border-sky-300 bg-slate-50/50 hover:bg-sky-50/40 transition text-center group"
                >
                  <ProviderLogo logo={s.logo} className="w-10 h-10 mb-2 group-hover:scale-105 transition-transform" />
                  <span className="text-xs font-bold text-slate-800">{s.nombre}</span>
                  <span className="text-[10px] text-slate-500">{s.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setActiveTab('catalogo')}
            className="w-full mt-4 py-2 px-3 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl transition flex items-center justify-center gap-1.5"
          >
            Ver todos los servicios
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* Sección Inferior: Transacciones Recientes */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Actividad Reciente</h3>
            <p className="text-xs text-slate-500">Últimos pagos de servicios procesados en tu cuenta</p>
          </div>
          <button
            onClick={() => setActiveTab('historial')}
            className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1"
          >
            Ver historial completo
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {ultimasTransacciones.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <History className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">Sin pagos recientes</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Aún no has realizado pagos de servicios. Consulta el catálogo para validar una referencia y pagar tu primer recibo.
            </p>
            <button
              onClick={() => setActiveTab('catalogo')}
              className="mt-4 inline-flex items-center gap-1.5 bg-brand-700 text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-sm"
            >
              Ir al Catálogo
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ultimasTransacciones.map((tx) => (
              <div key={tx.folio} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ProviderLogo logo={tx.idProducto || tx.nombreProducto} className="w-9 h-9" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">{tx.nombreProducto || 'Pago de Servicio'}</p>
                    <p className="text-[11px] text-slate-500">Ref: {tx.referencia} • {tx.fechaHora ? new Date(tx.fechaHora).toLocaleDateString('es-MX') : 'Hoy'}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs font-bold text-slate-900">-${Number(tx.monto).toFixed(2)} MXN</p>
                  <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    tx.estatus === 'COMPLETADA' 
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                      : tx.estatus === 'PENDIENTE_CONCILIACION'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {tx.estatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
