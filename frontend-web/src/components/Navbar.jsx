import React from 'react';
import { CreditCard, LogOut, User, Wallet, RefreshCw } from 'lucide-react';

export const Navbar = ({ user, activeTab, setActiveTab, onLogout, onRefreshUser, onOpenLogin, onOpenPerfil }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo y Marca */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 to-sky-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold text-slate-900 tracking-tight">Gesto<span className="text-sky-600">Pago</span></span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-semibold bg-sky-50 text-sky-700 rounded-full border border-sky-200">
                Fintech
              </span>
            </div>
          </div>

          {/* Menú de Navegación */}
          {user && (
            <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
                  activeTab === 'dashboard'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Inicio
              </button>
              <button
                onClick={() => setActiveTab('catalogo')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
                  activeTab === 'catalogo'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pagar Servicios
              </button>
              <button
                onClick={() => setActiveTab('historial')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
                  activeTab === 'historial'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Historial
              </button>
            </nav>
          )}

          {/* Estado de Usuario / Saldo / Login */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                {/* Saldo de la cuenta */}
                <div 
                  onClick={onRefreshUser}
                  title="Click para actualizar saldo"
                  className="flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200 cursor-pointer transition select-none"
                >
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  <div className="text-left">
                    <p className="text-[10px] font-medium text-emerald-600 leading-none">Saldo Disponible</p>
                    <p className="text-sm font-bold text-emerald-900 leading-tight">
                      ${Number(user.saldo || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <RefreshCw className="w-3 h-3 text-emerald-600 opacity-60 hover:opacity-100" />
                </div>

                {/* Info de usuario y botón de perfil */}
                <button
                  type="button"
                  onClick={onOpenPerfil}
                  title="Editar Mi Perfil"
                  className="hidden sm:flex flex-col text-right px-2 py-1 rounded-xl hover:bg-slate-100 transition"
                >
                  <span className="text-xs font-bold text-slate-800">{user.nombre || user.nombreCompleto}</span>
                  <span className="text-[10px] font-mono text-sky-600 font-semibold">Editar Perfil</span>
                </button>

                <button
                  onClick={onLogout}
                  title="Cerrar sesión"
                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 bg-brand-700 hover:bg-brand-800 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm shadow-brand-700/20 transition"
              >
                <User className="w-4 h-4" />
                Iniciar Sesión
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Navegación móvil inferior o de barra para pantallas pequeñas */}
      {user && (
        <div className="md:hidden flex items-center justify-around py-2 border-t border-slate-200 bg-white">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`text-xs font-semibold py-1 px-3 rounded-lg ${
              activeTab === 'dashboard' ? 'text-sky-600 font-bold bg-sky-50' : 'text-slate-600'
            }`}
          >
            Inicio
          </button>
          <button
            onClick={() => setActiveTab('catalogo')}
            className={`text-xs font-semibold py-1 px-3 rounded-lg ${
              activeTab === 'catalogo' ? 'text-sky-600 font-bold bg-sky-50' : 'text-slate-600'
            }`}
          >
            Servicios
          </button>
          <button
            onClick={() => setActiveTab('historial')}
            className={`text-xs font-semibold py-1 px-3 rounded-lg ${
              activeTab === 'historial' ? 'text-sky-600 font-bold bg-sky-50' : 'text-slate-600'
            }`}
          >
            Historial
          </button>
        </div>
      )}
    </header>
  );
};
