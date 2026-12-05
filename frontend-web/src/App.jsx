import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { CatalogoView } from './components/CatalogoView';
import { HistorialView } from './components/HistorialView';
import { LoginModal } from './components/LoginModal';
import { PagoModal } from './components/PagoModal';
import { PerfilModal } from './components/PerfilModal';
import { DetalleTransaccionModal } from './components/DetalleTransaccionModal';
import { api } from './services/api';
import { Zap, ShieldCheck, ArrowRight, User, Clock } from 'lucide-react';

export function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [perfilModalOpen, setPerfilModalOpen] = useState(false);

  // Aviso visual 60s antes de expirar la sesión JWT (300 s)
  const [segundosRestantes, setSegundosRestantes] = useState(null);

  // Estado para flujo de pago
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [pagoModalOpen, setPagoModalOpen] = useState(false);

  // Estado para detalle de transacción
  const [transaccionSeleccionada, setTransaccionSeleccionada] = useState(null);
  const [detalleModalOpen, setDetalleModalOpen] = useState(false);

  // Historial de transacciones
  const [transacciones, setTransacciones] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  useEffect(() => {
    const verificarSesion = async () => {
      const u = await api.obtenerSesion();
      if (u) setUser(u);
    };
    verificarSesion();
  }, []);

  // Monitor de expiración de sesión (aviso visual 60s antes)
  useEffect(() => {
    if (!user) {
      setSegundosRestantes(null);
      return;
    }
    const timer = setInterval(() => {
      const expMs = api.obtenerExpiracionMs();
      if (!expMs) return;
      const diffSec = Math.floor((expMs - Date.now()) / 1000);
      if (diffSec <= 60 && diffSec > 0) {
        setSegundosRestantes(diffSec);
      } else if (diffSec <= 0) {
        api.refrescarSesion()
          .then((u) => {
            setUser(u);
            setSegundosRestantes(null);
          })
          .catch(() => {
            handleLogout();
          });
      } else {
        setSegundosRestantes(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [user]);

  const cargarHistorial = async (filtros = {}) => {
    if (!user?.clienteId) return;
    setCargandoHistorial(true);
    try {
      const lista = await api.obtenerHistorial(user.clienteId, filtros);
      setTransacciones(lista);
    } catch (err) {
      console.error('Error cargando historial:', err);
    } finally {
      setCargandoHistorial(false);
    }
  };

  useEffect(() => {
    if (user?.clienteId) {
      cargarHistorial();
    }
  }, [user?.clienteId]);

  const refrescarUsuario = async () => {
    const u = await api.obtenerSesion();
    if (u) {
      setUser(u);
      cargarHistorial();
    }
  };

  const handleExtenderSesion = async () => {
    try {
      const u = await api.refrescarSesion();
      setUser(u);
      setSegundosRestantes(null);
    } catch {
      handleLogout();
    }
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setTransacciones([]);
    setSegundosRestantes(null);
    setActiveTab('dashboard');
  };

  const handleSeleccionarServicio = async (idProducto) => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }

    try {
      const productos = await api.obtenerProductos();
      const prod = productos.find((p) => p.id === idProducto || p.sku === idProducto);
      setProductoSeleccionado(
        prod || {
          id: idProducto,
          sku: idProducto,
          nombre: `Servicio ${idProducto}`,
          categoria: 'Servicios Generales',
          tipoPago: 'VARIABLE',
        }
      );
      setPagoModalOpen(true);
    } catch {
      setProductoSeleccionado({
        id: idProducto,
        sku: idProducto,
        nombre: `Servicio ${idProducto}`,
        categoria: 'Servicios Generales',
        tipoPago: 'VARIABLE',
      });
      setPagoModalOpen(true);
    }
  };

  const handlePagoExitoso = () => {
    refrescarUsuario();
  };

  const handleVerDetalle = (tx) => {
    setTransaccionSeleccionada(tx);
    setDetalleModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Navbar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        onRefreshUser={refrescarUsuario}
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenPerfil={() => setPerfilModalOpen(true)}
      />

      {/* Aviso visual 60s antes de expirar la sesión JWT */}
      {user && segundosRestantes !== null && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span className="flex items-center gap-1.5 font-semibold">
              <Clock className="w-4 h-4 text-amber-600" />
              Tu sesión expirará en <strong>{segundosRestantes}s</strong> por seguridad.
            </span>
            <button
              type="button"
              onClick={handleExtenderSesion}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition"
            >
              Extender sesión
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user ? (
          <div className="space-y-12 animate-fade-in py-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-800 to-sky-900 text-white p-8 sm:p-14 shadow-2xl">
              <div className="max-w-2xl space-y-5 relative z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-400/30">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Plataforma Segura Integrada con Gesto Pago
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                  Pago de servicios y recargas fácil, rápido y seguro.
                </h1>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  Consulta recibos de CFE, Telmex, Naturgy, recargas Telcel, agua y televisión en tiempo real. Misma cuenta y credenciales compartidas para tu app móvil y web.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    onClick={() => setLoginModalOpen(true)}
                    className="inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black px-6 py-3 rounded-2xl text-sm shadow-lg shadow-sky-500/25 transition transform hover:-translate-y-0.5"
                  >
                    <User className="w-4 h-4" />
                    Iniciar Sesión / Registrarse
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setActiveTab('catalogo')}
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold px-5 py-3 rounded-2xl text-sm border border-white/20 transition"
                  >
                    Ver Catálogo Disponible
                  </button>
                </div>
              </div>

              <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-12 translate-y-12">
                <Zap className="w-96 h-96" />
              </div>
            </div>

            <CatalogoView onSelectService={handleSeleccionarServicio} />
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                user={user}
                onSelectService={handleSeleccionarServicio}
                setActiveTab={setActiveTab}
                transacciones={transacciones}
              />
            )}

            {activeTab === 'catalogo' && <CatalogoView onSelectService={handleSeleccionarServicio} />}

            {activeTab === 'historial' && (
              <HistorialView
                transacciones={transacciones}
                loading={cargandoHistorial}
                onRefresh={cargarHistorial}
                onVerDetalle={handleVerDetalle}
                onIrCatalogo={() => setActiveTab('catalogo')}
              />
            )}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Gesto Pago Servicios. Proyecto Integrador con Spring Boot 3 & Flutter.</p>
          <div className="flex items-center gap-4 text-slate-400 font-medium">
            <span>OpenAPI 3.0</span>
            <span>•</span>
            <span>REST APIs</span>
            <span>•</span>
            <span>Material Design</span>
            <span>•</span>
            <span>Seguridad & Idempotencia</span>
          </div>
        </div>
      </footer>

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={(u) => {
          setUser(u);
          setActiveTab('dashboard');
        }}
      />

      <PerfilModal
        isOpen={perfilModalOpen}
        onClose={() => setPerfilModalOpen(false)}
        user={user}
        onUpdated={(u) => setUser(u)}
      />

      <PagoModal
        isOpen={pagoModalOpen}
        onClose={() => {
          setPagoModalOpen(false);
          setProductoSeleccionado(null);
        }}
        producto={productoSeleccionado}
        user={user}
        onPagoExitoso={handlePagoExitoso}
      />

      <DetalleTransaccionModal
        isOpen={detalleModalOpen}
        onClose={() => {
          setDetalleModalOpen(false);
          setTransaccionSeleccionada(null);
        }}
        transaccion={transaccionSeleccionada}
      />
    </div>
  );
}

export default App;
