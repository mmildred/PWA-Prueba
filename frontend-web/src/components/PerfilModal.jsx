import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import {
  CP_REGEX,
  validarCorreo,
  validarNombre,
  validarTelefono10,
  validarMontoDecimal,
} from '../utils/validaciones';

export const PerfilModal = ({ isOpen, onClose, user, onUpdated }) => {
  const [form, setForm] = useState({});
  const [errores, setErrores] = useState({});
  const [generos, setGeneros] = useState([]);
  const [nacionalidades, setNacionalidades] = useState([]);
  const [estadosCiviles, setEstadosCiviles] = useState([]);
  const [entidades, setEntidades] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [profesiones, setProfesiones] = useState([]);
  const [montosOp, setMontosOp] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  useEffect(() => {
    if (!isOpen || !user) return;
    setError(null);
    setExito(null);
    setErrores({});
    setForm({
      nombre: user.nombre || '',
      segundoNombre: user.segundoNombre || '',
      apellidoPaterno: user.apellidoPaterno || '',
      apellidoMaterno: user.apellidoMaterno || '',
      sexo: user.sexo || 'H',
      nacionalidad: user.nacionalidad || 'Mexicana',
      estadoCivil: user.estadoCivil || 'Soltero(a)',
      correoElectronico: user.correoElectronico || '',
      telefonoMovil: user.telefonoMovil || '',
      telefonoAlternativo: user.telefonoAlternativo || '',
      claveEntidad: user.claveEntidad || '',
      estado: user.estado || '',
      municipio: user.municipio || '',
      calle: user.calle || '',
      numeroExterior: user.numeroExterior || '',
      numeroInterior: user.numeroInterior || '',
      colonia: user.colonia || '',
      codigoPostal: user.codigoPostal || '',
      ocupacion: user.ocupacion || '',
      empresa: user.empresa || '',
      ingresoMensual: user.ingresoMensual != null ? String(user.ingresoMensual) : '',
      montoOperacionMax: user.montoOperacionMax != null ? String(user.montoOperacionMax) : '',
    });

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

    if (user.claveEntidad) {
      api.obtenerCatalogo(`municipios/${user.claveEntidad}`).then((muns) => setMunicipios(muns || []));
    }
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const setCampo = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    let err = null;
    if (campo === 'nombre') err = validarNombre(valor, 'El primer nombre', true);
    if (campo === 'segundoNombre') err = validarNombre(valor, 'El segundo nombre', false);
    if (campo === 'apellidoPaterno') err = validarNombre(valor, 'El apellido paterno', true);
    if (campo === 'apellidoMaterno') err = validarNombre(valor, 'El apellido materno', false);
    if (campo === 'correoElectronico') err = validarCorreo(valor);
    if (campo === 'telefonoMovil') err = validarTelefono10(valor, 'El teléfono móvil', true);
    if (campo === 'telefonoAlternativo') err = validarTelefono10(valor, 'El teléfono alternativo', false);
    if (campo === 'calle') err = valor.trim().length < 3 || valor.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null;
    if (campo === 'numeroExterior') err = valor.trim().length < 1 || valor.trim().length > 10 ? 'Entre 1 y 10 caracteres.' : null;
    if (campo === 'numeroInterior') err = valor.trim().length > 10 ? 'Máximo 10 caracteres.' : null;
    if (campo === 'colonia') err = valor.trim().length < 2 || valor.trim().length > 80 ? 'Entre 2 y 80 caracteres.' : null;
    if (campo === 'codigoPostal') err = !CP_REGEX.test(valor.trim()) ? 'Exactamente 5 dígitos numéricos.' : null;
    if (campo === 'empresa') err = valor.trim().length < 3 || valor.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null;
    if (campo === 'ingresoMensual') err = validarMontoDecimal(valor, 'El ingreso mensual');
    setErrores((prev) => ({ ...prev, [campo]: err }));
  };

  const handleCambioEntidad = async (clave) => {
    const ent = entidades.find((e) => e.clave === clave);
    setForm((prev) => ({ ...prev, claveEntidad: clave, estado: ent ? ent.nombre : '', municipio: '' }));
    setErrores((prev) => ({ ...prev, municipio: null }));
    if (clave) {
      const muns = await api.obtenerCatalogo(`municipios/${clave}`);
      setMunicipios(muns || []);
    } else {
      setMunicipios([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setExito(null);

    const v = {
      nombre: validarNombre(form.nombre, 'El primer nombre', true),
      segundoNombre: validarNombre(form.segundoNombre, 'El segundo nombre', false),
      apellidoPaterno: validarNombre(form.apellidoPaterno, 'El apellido paterno', true),
      apellidoMaterno: validarNombre(form.apellidoMaterno, 'El apellido materno', false),
      correoElectronico: validarCorreo(form.correoElectronico),
      telefonoMovil: validarTelefono10(form.telefonoMovil, 'El teléfono móvil', true),
      telefonoAlternativo: validarTelefono10(form.telefonoAlternativo, 'El teléfono alternativo', false),
      municipio: form.claveEntidad && !form.municipio ? 'Selecciona un municipio para esta entidad.' : null,
      calle: form.calle.trim().length < 3 || form.calle.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null,
      numeroExterior: form.numeroExterior.trim().length < 1 || form.numeroExterior.trim().length > 10 ? 'Entre 1 y 10 caracteres.' : null,
      numeroInterior: form.numeroInterior.trim().length > 10 ? 'Máximo 10 caracteres.' : null,
      colonia: form.colonia.trim().length < 2 || form.colonia.trim().length > 80 ? 'Entre 2 y 80 caracteres.' : null,
      codigoPostal: !CP_REGEX.test(form.codigoPostal.trim()) ? 'Exactamente 5 dígitos numéricos.' : null,
      empresa: form.empresa.trim().length < 3 || form.empresa.trim().length > 100 ? 'Entre 3 y 100 caracteres.' : null,
      ingresoMensual: validarMontoDecimal(form.ingresoMensual, 'El ingreso mensual'),
    };
    setErrores(v);
    const firstErr = Object.values(v).find(Boolean);
    if (firstErr) {
      setError(firstErr);
      return;
    }

    setLoading(true);
    try {
      const updated = await api.actualizarPerfil({
        curp: user.curp,
        rfc: user.rfc,
        nombre: form.nombre.trim(),
        segundoNombre: form.segundoNombre.trim() || null,
        apellidoPaterno: form.apellidoPaterno.trim(),
        apellidoMaterno: form.apellidoMaterno.trim() || null,
        sexo: form.sexo,
        nacionalidad: form.nacionalidad,
        estadoCivil: form.estadoCivil,
        correoElectronico: form.correoElectronico.trim().toLowerCase(),
        telefonoMovil: form.telefonoMovil.trim(),
        telefonoAlternativo: form.telefonoAlternativo.trim() || null,
        claveEntidad: form.claveEntidad || null,
        estado: form.estado || null,
        municipio: form.municipio || null,
        calle: form.calle.trim(),
        numeroExterior: form.numeroExterior.trim(),
        numeroInterior: form.numeroInterior.trim() || null,
        colonia: form.colonia.trim(),
        codigoPostal: form.codigoPostal.trim(),
        ocupacion: form.ocupacion,
        empresa: form.empresa.trim(),
        ingresoMensual: Number(form.ingresoMensual),
        montoOperacionMax: form.montoOperacionMax ? Number(form.montoOperacionMax) : null,
      });
      setExito('Perfil actualizado correctamente.');
      if (onUpdated) onUpdated(updated);
    } catch (err) {
      setError(err.message || 'Error al actualizar el perfil');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-6">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Mi Perfil</h3>
            <p className="text-xs text-slate-500">Edita tus datos personales, domicilio y límite de operación</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[80vh] overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {exito && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{exito}</span>
            </div>
          )}

          {/* Identificadores inmutables (anti-IDOR) */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 text-slate-600">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <span>CURP: <strong className="font-mono text-slate-900">{user.curp}</strong></span>
            </div>
            <span className="text-slate-600">RFC: <strong className="font-mono text-slate-900">{user.rfc}</strong></span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Field label="Primer Nombre *" err={errores.nombre}>
              <input maxLength={62} value={form.nombre || ''} onChange={(e) => setCampo('nombre', e.target.value)} className={cls(errores.nombre)} />
            </Field>
            <Field label="Segundo Nombre (opcional)" err={errores.segundoNombre}>
              <input maxLength={62} value={form.segundoNombre || ''} onChange={(e) => setCampo('segundoNombre', e.target.value)} className={cls(errores.segundoNombre)} />
            </Field>
            <Field label="Apellido Paterno *" err={errores.apellidoPaterno}>
              <input maxLength={62} value={form.apellidoPaterno || ''} onChange={(e) => setCampo('apellidoPaterno', e.target.value)} className={cls(errores.apellidoPaterno)} />
            </Field>
            <Field label="Apellido Materno (opcional)" err={errores.apellidoMaterno}>
              <input maxLength={62} value={form.apellidoMaterno || ''} onChange={(e) => setCampo('apellidoMaterno', e.target.value)} className={cls(errores.apellidoMaterno)} />
            </Field>
            <Field label="Correo Electrónico *" err={errores.correoElectronico}>
              <input type="email" maxLength={100} value={form.correoElectronico || ''} onChange={(e) => setCampo('correoElectronico', e.target.value)} className={cls(errores.correoElectronico)} />
            </Field>
            <Field label="Teléfono Móvil (10 dígitos) *" err={errores.telefonoMovil}>
              <input maxLength={10} value={form.telefonoMovil || ''} onChange={(e) => setCampo('telefonoMovil', e.target.value.replace(/\D/g, '').slice(0, 10))} className={`${cls(errores.telefonoMovil)} font-mono`} />
            </Field>
            <Field label="Teléfono Alternativo (opcional)" err={errores.telefonoAlternativo}>
              <input maxLength={10} value={form.telefonoAlternativo || ''} onChange={(e) => setCampo('telefonoAlternativo', e.target.value.replace(/\D/g, '').slice(0, 10))} className={`${cls(errores.telefonoAlternativo)} font-mono`} />
            </Field>
            <Field label="Estado Civil">
              <select value={form.estadoCivil || ''} onChange={(e) => setCampo('estadoCivil', e.target.value)} className={cls()}>
                {estadosCiviles.map((ec) => <option key={ec.id} value={ec.nombre}>{ec.nombre}</option>)}
              </select>
            </Field>
            <Field label="Género">
              <select value={form.sexo || ''} onChange={(e) => setCampo('sexo', e.target.value)} className={cls()}>
                {generos.map((g) => <option key={g.id} value={g.clave}>{g.nombre}</option>)}
              </select>
            </Field>
            <Field label="Nacionalidad">
              <select value={form.nacionalidad || ''} onChange={(e) => setCampo('nacionalidad', e.target.value)} className={cls()}>
                {nacionalidades.map((n) => <option key={n.id} value={n.nombre}>{n.nombre}</option>)}
              </select>
            </Field>
            <Field label="Entidad Federativa">
              <select value={form.claveEntidad || ''} onChange={(e) => handleCambioEntidad(e.target.value)} className={cls()}>
                <option value="">Selecciona entidad...</option>
                {entidades.filter((e) => e.clave !== 'NE').map((e) => (
                  <option key={e.clave} value={e.clave}>{e.clave} - {e.nombre}</option>
                ))}
              </select>
            </Field>
            <Field label="Municipio" err={errores.municipio}>
              <select value={form.municipio || ''} disabled={!form.claveEntidad} onChange={(e) => setCampo('municipio', e.target.value)} className={cls(errores.municipio)}>
                <option value="">Selecciona municipio...</option>
                {municipios.map((m) => <option key={m.id} value={m.nombre}>{m.nombre}</option>)}
              </select>
            </Field>
            <Field label="Calle *" err={errores.calle}>
              <input maxLength={100} value={form.calle || ''} onChange={(e) => setCampo('calle', e.target.value)} className={cls(errores.calle)} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Núm. Ext *" err={errores.numeroExterior}>
                <input maxLength={10} value={form.numeroExterior || ''} onChange={(e) => setCampo('numeroExterior', e.target.value)} className={cls(errores.numeroExterior)} />
              </Field>
              <Field label="Núm. Int" err={errores.numeroInterior}>
                <input maxLength={10} value={form.numeroInterior || ''} onChange={(e) => setCampo('numeroInterior', e.target.value)} className={cls(errores.numeroInterior)} />
              </Field>
            </div>
            <Field label="Colonia *" err={errores.colonia}>
              <input maxLength={80} value={form.colonia || ''} onChange={(e) => setCampo('colonia', e.target.value)} className={cls(errores.colonia)} />
            </Field>
            <Field label="Código Postal *" err={errores.codigoPostal}>
              <input maxLength={5} value={form.codigoPostal || ''} onChange={(e) => setCampo('codigoPostal', e.target.value.replace(/\D/g, '').slice(0, 5))} className={`${cls(errores.codigoPostal)} font-mono`} />
            </Field>
            <Field label="Profesión">
              <select value={form.ocupacion || ''} onChange={(e) => setCampo('ocupacion', e.target.value)} className={cls()}>
                <option value="">Selecciona profesión...</option>
                {profesiones.map((p) => <option key={p.id} value={p.nombre}>{p.nombre}</option>)}
              </select>
            </Field>
            <Field label="Monto de Operación (Límite)">
              <select value={form.montoOperacionMax || ''} onChange={(e) => setCampo('montoOperacionMax', e.target.value)} className={cls()}>
                <option value="">Selecciona rango...</option>
                {montosOp.map((m) => <option key={m.id} value={m.maxAmount}>{m.descripcion}</option>)}
              </select>
            </Field>
            <Field label="Empresa *" err={errores.empresa}>
              <input maxLength={100} value={form.empresa || ''} onChange={(e) => setCampo('empresa', e.target.value)} className={cls(errores.empresa)} />
            </Field>
            <Field label="Ingreso Mensual ($ MXN) *" err={errores.ingresoMensual}>
              <input inputMode="decimal" value={form.ingresoMensual || ''} onChange={(e) => setCampo('ingresoMensual', e.target.value)} className={cls(errores.ingresoMensual)} />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold">
              Cerrar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {loading ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const cls = (err) =>
  `w-full px-3 py-1.5 text-xs bg-slate-50 border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
    err ? 'border-rose-400 focus:ring-rose-500/20' : 'border-slate-200 focus:ring-sky-500/20'
  }`;

const Field = ({ label, err, children }) => (
  <div>
    <label className="block text-[11px] font-bold text-slate-700 mb-1">{label}</label>
    {children}
    {err && <p className="text-[10px] text-rose-600 font-semibold mt-0.5">{err}</p>}
  </div>
);
