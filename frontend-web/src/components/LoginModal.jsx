import React, { useState, useEffect } from 'react';
import {
  X, Lock, Mail, AlertCircle, ArrowRight, CheckCircle2, ShieldCheck, Check, RefreshCw, Sparkles
} from 'lucide-react';
import { api } from '../services/api';
import {
  CURP_REGEX, RFC_REGEX, CP_REGEX, OTP_REGEX,
  evaluarPasswordFuerte, esPasswordFuerte, validarCorreo, validarNombre,
  validarFechaNacimiento, getRangoFechaNacimiento, validarTelefono10,
  validarMontoDecimal, precalcularCurpSugerida
} from '../utils/validaciones';

export const LoginModal = ({ isOpen, onClose, onSuccess }) => {
  const [modo, setModo] = useState('login'); // 'login' | 'registro'
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');

  // OTP 2FA opcional/integrado
  const [pasoOtp, setPasoOtp] = useState(false);
  const [otpCodigo, setOtpCodigo] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpInfo, setOtpInfo] = useState(null);
  const [sesionPendiente, setSesionPendiente] = useState(null);

  // Catálogos del backend
  const [generos, setGeneros] = useState([]);
  const [nacionalidades, setNacionalidades] = useState([]);
  const [estadosCiviles, setEstadosCiviles] = useState([]);
  const [entidades, setEntidades] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [profesiones, setProfesiones] = useState([]);
  const [montosOp, setMontosOp] = useState([]);

  // Campos de registro (Onboarding completo)
  const [form, setForm] = useState({
    nombre: '',
    segundoNombre: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    fechaNacimiento: '',
    sexo: 'H',
    nacionalidad: 'Mexicana',
    estadoCivil: 'Soltero(a)',
    entidadNacimiento: '09',
    curp: '',
    rfc: '',
    correoElectronico: '',
    telefonoMovil: '',
    claveEntidad: '',
    estado: '',
    municipio: '',
    calle: '',
    numeroExterior: '',
    numeroInterior: '',
    colonia: '',
    codigoPostal: '',
    ocupacion: '',
    montoOperacionMax: '',
    empresa: '',
    ingresoMensual: '',
    password: '',
    confirmPassword: '',
  });
  const [errores, setErrores] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { min: minBirth, max: maxBirth } = getRangoFechaNacimiento();

  // Cargar catálogos al abrir modo registro
  useEffect(() => {
    if (!isOpen || modo !== 'registro') return;
    if (entidades.length > 0) return;
    Promise.all([
      api.obtenerCatalogo('generos'),
      api.obtenerCatalogo('nacionalidades'),
      api.obtenerCatalogo('estados-civiles'),
      api.obtenerCatalogo('entidades'),
      api.obtenerCatalogo('profesiones'),
      api.obtenerCatalogo('montos-operacion'),
    ]).then(([g, n, ec, ent, p, m]) => {
      setGeneros(g || []);
      setNacionalidades(n || []);
      setEstadosCiviles(ec || []);
      setEntidades(ent || []);
      setProfesiones(p || []);
      setMontosOp(m || []);
    });
  }, [isOpen, modo]);

  // Cooldown 15s reenvío OTP
  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setTimeout(() => setOtpCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  if (!isOpen) return null;

  const setCampo = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    // Validación en tiempo real por campo
    let err = null;
    if (campo === 'nombre') err = validarNombre(valor, 'El primer nombre', true);
    if (campo === 'segundoNombre') err = validarNombre(valor, 'El segundo nombre', false);
    if (campo === 'apellidoPaterno') err = validarNombre(valor, 'El apellido paterno', true);
    if (campo === 'apellidoMaterno') err = validarNombre(valor, 'El apellido materno', false);
    if (campo === 'fechaNacimiento') err = validarFechaNacimiento(valor);
    if (campo === 'curp') {
      const up = valor.trim().toUpperCase();
      err = !CURP_REGEX.test(up) ? 'CURP inválida (18 chars mayúsculas RENAPO).' : null;
    }
    if (campo === 'rfc') {
      const up = valor.trim().toUpperCase();
      err = !RFC_REGEX.test(up) ? 'RFC inválido (12 o 13 chars mayúsculas SAT).' : null;
    }
    if (campo === 'correoElectronico') err = validarCorreo(valor);
    if (campo === 'telefonoMovil') err = validarTelefono10(valor, 'El teléfono celular', true);
    if (campo === 'calle') err = valor.trim().length < 3 || valor.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null;
    if (campo === 'numeroExterior') err = valor.trim().length < 1 || valor.trim().length > 10 ? 'Entre 1 y 10 caracteres.' : null;
    if (campo === 'numeroInterior') err = valor.trim().length > 10 ? 'Máximo 10 caracteres.' : null;
    if (campo === 'colonia') err = valor.trim().length < 2 || valor.trim().length > 80 ? 'Entre 2 y 80 caracteres.' : null;
    if (campo === 'codigoPostal') err = !CP_REGEX.test(valor.trim()) ? 'Exactamente 5 dígitos numéricos.' : null;
    if (campo === 'empresa') err = valor.trim().length < 3 || valor.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null;
    if (campo === 'ingresoMensual') err = validarMontoDecimal(valor, 'El ingreso mensual');
    if (campo === 'confirmPassword') {
      err = valor !== form.password ? 'Las contraseñas no coinciden.' : null;
    }
    setErrores((prev) => ({ ...prev, [campo]: err }));
  };

  const handleCambioEntidadDomicilio = async (clave) => {
    const ent = entidades.find((e) => e.clave === clave);
    // Al cambiar entidad se reinicia municipio SIN error prematuro
    setForm((prev) => ({
      ...prev,
      claveEntidad: clave,
      estado: ent ? ent.nombre : '',
      municipio: '',
    }));
    setErrores((prev) => ({ ...prev, claveEntidad: null, municipio: null }));
    if (clave && clave !== 'NE') {
      const muns = await api.obtenerCatalogo(`municipios/${clave}`);
      setMunicipios(muns || []);
    } else {
      setMunicipios([]);
    }
  };

  const aplicarCurpSugerida = () => {
    const ent = entidades.find((e) => e.clave === form.entidadNacimiento);
    const curpSug = precalcularCurpSugerida({
      nombre: form.nombre,
      apellidoPaterno: form.apellidoPaterno,
      apellidoMaterno: form.apellidoMaterno,
      fechaNacimiento: form.fechaNacimiento,
      sexo: form.sexo,
      codigoEntidadCurp: ent?.codigoCurp || 'DF',
    });
    if (curpSug) {
      setCampo('curp', curpSug);
      if (!form.rfc) {
        setCampo('rfc', `${curpSug.slice(0, 10)}1A2`);
      }
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    const errCorreo = validarCorreo(identificador);
    if (errCorreo) {
      setError(errCorreo);
      return;
    }
    if (!password) {
      setError('Ingresa tu contraseña.');
      return;
    }

    setLoading(true);
    try {
      const resp = await api.login(identificador, password);
      // Disparar verificación OTP 2FA
      try {
        const otpResp = await api.enviarOtp(resp.correoElectronico, 'LOGIN_2FA');
        setSesionPendiente(resp);
        setOtpInfo(otpResp);
        setOtpCodigo('');
        setOtpCooldown(15);
        setPasoOtp(true);
      } catch {
        onSuccess(resp);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const handleVerificarOtp = async (e) => {
    e.preventDefault();
    setError(null);
    if (!OTP_REGEX.test(otpCodigo.trim())) {
      setError('El código OTP debe tener exactamente 6 dígitos numéricos.');
      return;
    }
    setLoading(true);
    try {
      await api.verificarOtp(sesionPendiente.correoElectronico, otpCodigo.trim(), 'LOGIN_2FA');
      const finalUser = sesionPendiente;
      setPasoOtp(false);
      setSesionPendiente(null);
      setOtpInfo(null);
      onSuccess(finalUser);
      onClose();
    } catch (err) {
      setError(err.message || 'Código OTP incorrecto');
    } finally {
      setLoading(false);
    }
  };

  const handleReenviarOtp = async () => {
    if (otpCooldown > 0 || !sesionPendiente) return;
    setError(null);
    try {
      const otpResp = await api.enviarOtp(sesionPendiente.correoElectronico, 'LOGIN_2FA');
      setOtpInfo(otpResp);
      setOtpCooldown(15);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    setError(null);

    const validaciones = {
      nombre: validarNombre(form.nombre, 'El primer nombre', true),
      segundoNombre: validarNombre(form.segundoNombre, 'El segundo nombre', false),
      apellidoPaterno: validarNombre(form.apellidoPaterno, 'El apellido paterno', true),
      apellidoMaterno: validarNombre(form.apellidoMaterno, 'El apellido materno', false),
      fechaNacimiento: validarFechaNacimiento(form.fechaNacimiento),
      curp: !CURP_REGEX.test(form.curp.trim().toUpperCase()) ? 'CURP inválida (18 chars mayúsculas RENAPO).' : null,
      rfc: !RFC_REGEX.test(form.rfc.trim().toUpperCase()) ? 'RFC inválido (12 o 13 chars mayúsculas SAT).' : null,
      correoElectronico: validarCorreo(form.correoElectronico),
      telefonoMovil: validarTelefono10(form.telefonoMovil, 'El teléfono celular', true),
      claveEntidad: !/^[0-9]{2}$/.test(form.claveEntidad) ? 'Selecciona una entidad federativa.' : null,
      municipio: !form.municipio ? 'Selecciona un municipio.' : null,
      calle: form.calle.trim().length < 3 || form.calle.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null,
      numeroExterior: form.numeroExterior.trim().length < 1 || form.numeroExterior.trim().length > 10 ? 'Entre 1 y 10 caracteres.' : null,
      numeroInterior: form.numeroInterior.trim().length > 10 ? 'Máximo 10 caracteres.' : null,
      colonia: form.colonia.trim().length < 2 || form.colonia.trim().length > 80 ? 'Entre 2 y 80 caracteres.' : null,
      codigoPostal: !CP_REGEX.test(form.codigoPostal.trim()) ? 'Exactamente 5 dígitos numéricos.' : null,
      ocupacion: !form.ocupacion ? 'Selecciona tu profesión.' : null,
      montoOperacionMax: !form.montoOperacionMax ? 'Selecciona un rango de monto de operación.' : null,
      empresa: form.empresa.trim().length < 3 || form.empresa.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null,
      ingresoMensual: validarMontoDecimal(form.ingresoMensual, 'El ingreso mensual'),
      password: !esPasswordFuerte(form.password) ? 'La contraseña no cumple todos los requisitos.' : null,
      confirmPassword: form.confirmPassword !== form.password ? 'Las contraseñas no coinciden.' : null,
    };

    setErrores(validaciones);
    const primerError = Object.values(validaciones).find(Boolean);
    if (primerError) {
      setError(primerError);
      return;
    }

    setLoading(true);
    try {
      const resp = await api.registro({
        nombre: form.nombre.trim(),
        segundoNombre: form.segundoNombre.trim() || null,
        apellidoPaterno: form.apellidoPaterno.trim(),
        apellidoMaterno: form.apellidoMaterno.trim() || null,
        fechaNacimiento: form.fechaNacimiento,
        sexo: form.sexo,
        nacionalidad: form.nacionalidad,
        estadoCivil: form.estadoCivil,
        entidadNacimiento: form.entidadNacimiento,
        curp: form.curp.trim().toUpperCase(),
        rfc: form.rfc.trim().toUpperCase(),
        correoElectronico: form.correoElectronico.trim().toLowerCase(),
        telefonoMovil: form.telefonoMovil.trim(),
        claveEntidad: form.claveEntidad,
        estado: form.estado,
        municipio: form.municipio,
        calle: form.calle.trim(),
        numeroExterior: form.numeroExterior.trim(),
        numeroInterior: form.numeroInterior.trim() || null,
        colonia: form.colonia.trim(),
        codigoPostal: form.codigoPostal.trim(),
        ocupacion: form.ocupacion,
        empresa: form.empresa.trim(),
        ingresoMensual: Number(form.ingresoMensual),
        montoOperacionMax: Number(form.montoOperacionMax),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      onSuccess(resp);
      onClose();
    } catch (err) {
      setError(err.message || 'Error al registrar usuario');
    } finally {
      setLoading(false);
    }
  };

  const pwdCheck = evaluarPasswordFuerte(form.password);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div
        className={`bg-white rounded-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-6 ${
          modo === 'registro' ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {pasoOtp ? 'Verificación en 2 Pasos (OTP)' : modo === 'login' ? 'Iniciar Sesión' : 'Apertura de Cuenta (Onboarding)'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {pasoOtp
                ? 'Ingresa el código de 6 dígitos enviado a tu correo'
                : modo === 'login'
                ? 'Accede a tu plataforma web y móvil unificada'
                : 'Completa tus datos oficiales para abrir tu cuenta con $1,000.00 MXN'}
            </p>
          </div>
          <button
            onClick={() => {
              setPasoOtp(false);
              onClose();
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {pasoOtp ? (
            <form onSubmit={handleVerificarOtp} className="space-y-4">
              <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <span>Código enviado a {sesionPendiente?.correoElectronico}</span>
                </div>
                <p className="text-[11px] text-sky-700">
                  Vigencia: 5 minutos • Máximo 5 intentos.
                </p>
                {otpInfo?.codigoVerificacion && (
                  <p className="text-[11px] font-mono bg-white/80 px-2 py-1 rounded border border-sky-200 text-slate-800 mt-1">
                    Código de verificación (modo sin SMTP): <strong>{otpInfo.codigoVerificacion}</strong>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Código OTP (6 dígitos)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={otpCodigo}
                  onChange={(e) => setOtpCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-4 py-2.5 text-center text-xl tracking-[0.4em] font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={otpCooldown > 0}
                  onClick={handleReenviarOtp}
                  className="text-sky-600 hover:text-sky-700 font-bold disabled:text-slate-400 flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {otpCooldown > 0 ? `Reenviar en ${otpCooldown}s` : 'Reenviar código'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPasoOtp(false);
                    setError(null);
                  }}
                  className="text-slate-500 hover:text-slate-700"
                >
                  Volver al login
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || otpCodigo.length !== 6}
                className="w-full bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm transition flex items-center justify-center gap-2"
              >
                {loading ? 'Verificando código...' : 'Verificar e Ingresar'}
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </form>
          ) : modo === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    maxLength={100}
                    value={identificador}
                    onChange={(e) => setIdentificador(e.target.value)}
                    placeholder="tu.correo@ejemplo.com"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contraseña</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    maxLength={100}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm shadow-md shadow-brand-700/20 transition flex items-center justify-center gap-2"
              >
                {loading ? 'Validando credenciales...' : 'Iniciar Sesión'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegistro} className="space-y-4 text-xs" autoComplete="off">
              {/* 1. Datos personales */}
              <div className="space-y-2.5">
                <p className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px]">
                  1. Datos Personales
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Campo label="Primer Nombre *" error={errores.nombre}>
                    <input
                      type="text"
                      maxLength={62}
                      value={form.nombre}
                      onChange={(e) => setCampo('nombre', e.target.value)}
                      className={inputCls(errores.nombre)}
                      placeholder="Ej. Mariana"
                    />
                  </Campo>
                  <Campo label="Segundo Nombre (opcional)" error={errores.segundoNombre}>
                    <input
                      type="text"
                      maxLength={62}
                      value={form.segundoNombre}
                      onChange={(e) => setCampo('segundoNombre', e.target.value)}
                      className={inputCls(errores.segundoNombre)}
                      placeholder="Opcional"
                    />
                  </Campo>
                  <Campo label="Apellido Paterno *" error={errores.apellidoPaterno}>
                    <input
                      type="text"
                      maxLength={62}
                      value={form.apellidoPaterno}
                      onChange={(e) => setCampo('apellidoPaterno', e.target.value)}
                      className={inputCls(errores.apellidoPaterno)}
                      placeholder="Ej. Banda"
                    />
                  </Campo>
                  <Campo label="Apellido Materno (opcional)" error={errores.apellidoMaterno}>
                    <input
                      type="text"
                      maxLength={62}
                      value={form.apellidoMaterno}
                      onChange={(e) => setCampo('apellidoMaterno', e.target.value)}
                      className={inputCls(errores.apellidoMaterno)}
                      placeholder="Opcional"
                    />
                  </Campo>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <Campo label="Fecha de Nacimiento *" error={errores.fechaNacimiento}>
                    <input
                      type="date"
                      min={minBirth}
                      max={maxBirth}
                      value={form.fechaNacimiento}
                      onChange={(e) => setCampo('fechaNacimiento', e.target.value)}
                      className={inputCls(errores.fechaNacimiento)}
                    />
                  </Campo>
                  <Campo label="Género *">
                    <select
                      value={form.sexo}
                      onChange={(e) => setCampo('sexo', e.target.value)}
                      className={inputCls()}
                    >
                      {(generos.length ? generos : [{ clave: 'H', nombre: 'Hombre' }, { clave: 'M', nombre: 'Mujer' }]).map((g) => (
                        <option key={g.clave} value={g.clave}>{g.nombre}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo label="Entidad de Nacimiento *">
                    <select
                      value={form.entidadNacimiento}
                      onChange={(e) => setCampo('entidadNacimiento', e.target.value)}
                      className={inputCls()}
                    >
                      {entidades.map((e) => (
                        <option key={e.clave} value={e.clave}>{e.clave} - {e.nombre}</option>
                      ))}
                    </select>
                  </Campo>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Campo label="Nacionalidad *">
                    <select
                      value={form.nacionalidad}
                      onChange={(e) => setCampo('nacionalidad', e.target.value)}
                      className={inputCls()}
                    >
                      {(nacionalidades.length ? nacionalidades : [{ nombre: 'Mexicana' }]).map((n) => (
                        <option key={n.nombre} value={n.nombre}>{n.nombre}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo label="Estado Civil *">
                    <select
                      value={form.estadoCivil}
                      onChange={(e) => setCampo('estadoCivil', e.target.value)}
                      className={inputCls()}
                    >
                      {(estadosCiviles.length ? estadosCiviles : [{ nombre: 'Soltero(a)' }]).map((ec) => (
                        <option key={ec.nombre} value={ec.nombre}>{ec.nombre}</option>
                      ))}
                    </select>
                  </Campo>
                </div>

                {/* CURP y RFC con autofill desactivado */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Campo
                    label="CURP (18 chars RENAPO) *"
                    error={errores.curp}
                    extra={
                      <button
                        type="button"
                        onClick={aplicarCurpSugerida}
                        className="text-[10px] text-sky-600 hover:text-sky-700 font-bold inline-flex items-center gap-0.5"
                      >
                        <Sparkles className="w-3 h-3" /> Precalcular
                      </button>
                    }
                  >
                    <input
                      type="text"
                      maxLength={18}
                      autoComplete="off"
                      value={form.curp}
                      onChange={(e) => setCampo('curp', e.target.value.toUpperCase())}
                      className={`${inputCls(errores.curp)} font-mono uppercase`}
                      placeholder="18 caracteres mayúsculas"
                    />
                  </Campo>
                  <Campo label="RFC (12 o 13 chars SAT) *" error={errores.rfc}>
                    <input
                      type="text"
                      maxLength={13}
                      autoComplete="off"
                      value={form.rfc}
                      onChange={(e) => setCampo('rfc', e.target.value.toUpperCase())}
                      className={`${inputCls(errores.rfc)} font-mono uppercase`}
                      placeholder="12 o 13 caracteres"
                    />
                  </Campo>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Campo label="Correo Electrónico *" error={errores.correoElectronico}>
                    <input
                      type="email"
                      maxLength={100}
                      value={form.correoElectronico}
                      onChange={(e) => setCampo('correoElectronico', e.target.value)}
                      className={inputCls(errores.correoElectronico)}
                      placeholder="tu.correo@ejemplo.com"
                    />
                  </Campo>
                  <Campo label="Teléfono Celular (10 dígitos) *" error={errores.telefonoMovil}>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={form.telefonoMovil}
                      onChange={(e) => setCampo('telefonoMovil', e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className={`${inputCls(errores.telefonoMovil)} font-mono`}
                      placeholder="5512345678"
                    />
                  </Campo>
                </div>
              </div>

              {/* 2. Domicilio */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <p className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px]">
                  2. Domicilio
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Campo label="Entidad Federativa *" error={errores.claveEntidad}>
                    <select
                      value={form.claveEntidad}
                      onChange={(e) => handleCambioEntidadDomicilio(e.target.value)}
                      className={inputCls(errores.claveEntidad)}
                    >
                      <option value="">Selecciona entidad...</option>
                      {entidades.filter((e) => e.clave !== 'NE').map((e) => (
                        <option key={e.clave} value={e.clave}>{e.clave} - {e.nombre}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo label="Municipio *" error={errores.municipio}>
                    <select
                      value={form.municipio}
                      disabled={!form.claveEntidad}
                      onChange={(e) => setCampo('municipio', e.target.value)}
                      className={inputCls(errores.municipio)}
                    >
                      <option value="">Selecciona municipio...</option>
                      {municipios.map((m) => (
                        <option key={m.id} value={m.nombre}>{m.nombre}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo label="Calle (3–100 chars) *" error={errores.calle}>
                    <input
                      type="text"
                      maxLength={100}
                      value={form.calle}
                      onChange={(e) => setCampo('calle', e.target.value)}
                      className={inputCls(errores.calle)}
                    />
                  </Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo label="Núm. Ext *" error={errores.numeroExterior}>
                      <input
                        type="text"
                        maxLength={10}
                        value={form.numeroExterior}
                        onChange={(e) => setCampo('numeroExterior', e.target.value)}
                        className={inputCls(errores.numeroExterior)}
                      />
                    </Campo>
                    <Campo label="Núm. Int (opc.)" error={errores.numeroInterior}>
                      <input
                        type="text"
                        maxLength={10}
                        value={form.numeroInterior}
                        onChange={(e) => setCampo('numeroInterior', e.target.value)}
                        className={inputCls(errores.numeroInterior)}
                      />
                    </Campo>
                  </div>
                  <Campo label="Colonia (2–80 chars) *" error={errores.colonia}>
                    <input
                      type="text"
                      maxLength={80}
                      value={form.colonia}
                      onChange={(e) => setCampo('colonia', e.target.value)}
                      className={inputCls(errores.colonia)}
                    />
                  </Campo>
                  <Campo label="Código Postal (5 dígitos) *" error={errores.codigoPostal}>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={form.codigoPostal}
                      onChange={(e) => setCampo('codigoPostal', e.target.value.replace(/\D/g, '').slice(0, 5))}
                      className={`${inputCls(errores.codigoPostal)} font-mono`}
                    />
                  </Campo>
                </div>
              </div>

              {/* 3. Perfil financiero */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <p className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px]">
                  3. Datos Laborales y Límite de Operación
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Campo label="Profesión *" error={errores.ocupacion}>
                    <select
                      value={form.ocupacion}
                      onChange={(e) => setCampo('ocupacion', e.target.value)}
                      className={inputCls(errores.ocupacion)}
                    >
                      <option value="">Selecciona profesión...</option>
                      {profesiones.map((p) => (
                        <option key={p.id} value={p.nombre}>{p.nombre}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo label="Monto de Operación *" error={errores.montoOperacionMax}>
                    <select
                      value={form.montoOperacionMax}
                      onChange={(e) => setCampo('montoOperacionMax', e.target.value)}
                      className={inputCls(errores.montoOperacionMax)}
                    >
                      <option value="">Selecciona rango...</option>
                      {montosOp.map((m) => (
                        <option key={m.id} value={m.maxAmount}>{m.descripcion}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo label="Empresa (3–100 chars) *" error={errores.empresa}>
                    <input
                      type="text"
                      maxLength={100}
                      value={form.empresa}
                      onChange={(e) => setCampo('empresa', e.target.value)}
                      className={inputCls(errores.empresa)}
                    />
                  </Campo>
                  <Campo label="Ingreso Mensual ($ MXN) *" error={errores.ingresoMensual}>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.ingresoMensual}
                      onChange={(e) => setCampo('ingresoMensual', e.target.value)}
                      placeholder="15000.00"
                      className={inputCls(errores.ingresoMensual)}
                    />
                  </Campo>
                </div>
              </div>

              {/* 4. Contraseña fuerte con checklist en vivo */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <p className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px]">
                  4. Seguridad de Acceso
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Campo label="Contraseña (12–100 chars) *" error={errores.password}>
                    <input
                      type="password"
                      maxLength={100}
                      value={form.password}
                      onChange={(e) => setCampo('password', e.target.value)}
                      className={inputCls(errores.password)}
                      placeholder="Mínimo 12 caracteres"
                    />
                  </Campo>
                  <Campo label="Confirmar Contraseña *" error={errores.confirmPassword}>
                    <input
                      type="password"
                      maxLength={100}
                      value={form.confirmPassword}
                      onChange={(e) => setCampo('confirmPassword', e.target.value)}
                      className={inputCls(errores.confirmPassword)}
                      placeholder="Repite la contraseña"
                    />
                  </Campo>
                </div>

                {/* Checklist en vivo */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                  <CheckItem ok={pwdCheck.longitud} text="12 a 100 caracteres" />
                  <CheckItem ok={pwdCheck.mayuscula} text="1 mayúscula (A-Z)" />
                  <CheckItem ok={pwdCheck.minuscula} text="1 minúscula (a-z)" />
                  <CheckItem ok={pwdCheck.numero} text="1 número (0-9)" />
                  <CheckItem ok={pwdCheck.especial} text="1 especial (@$!%*?&.#_-)" />
                  <CheckItem ok={form.confirmPassword.length > 0 && form.confirmPassword === form.password} text="Coincide confirmación" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-sm shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
              >
                {loading ? 'Creando cuenta...' : 'Completar Registro'}
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Alternar entre login y registro */}
          {!pasoOtp && (
            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              {modo === 'login' ? (
                <p className="text-xs text-slate-600">
                  ¿No tienes cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setModo('registro');
                      setError(null);
                    }}
                    className="font-bold text-sky-600 hover:text-sky-700 underline"
                  >
                    Regístrate aquí
                  </button>
                </p>
              ) : (
                <p className="text-xs text-slate-600">
                  ¿Ya tienes una cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setModo('login');
                      setError(null);
                    }}
                    className="font-bold text-sky-600 hover:text-sky-700 underline"
                  >
                    Inicia sesión aquí
                  </button>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const inputCls = (err) =>
  `w-full px-3 py-1.5 text-xs bg-slate-50 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
    err
      ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
      : 'border-slate-200 focus:ring-sky-500/20 focus:border-sky-500'
  }`;

const Campo = ({ label, error, extra, children }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <label className="block text-[11px] font-bold text-slate-700">{label}</label>
      {extra}
    </div>
    {children}
    {error && <p className="text-[10px] text-rose-600 font-semibold mt-0.5">{error}</p>}
  </div>
);

const CheckItem = ({ ok, text }) => (
  <span className={`flex items-center gap-1 font-semibold ${ok ? 'text-emerald-700' : 'text-slate-400'}`}>
    <Check className={`w-3.5 h-3.5 ${ok ? 'text-emerald-600' : 'text-slate-300'}`} />
    {text}
  </span>
);
