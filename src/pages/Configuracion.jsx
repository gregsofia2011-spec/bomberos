import React, { useState, useEffect, useRef } from 'react';
import {
  Settings, Database, Trash2, Zap, AlertTriangle, RefreshCw,
  HardDrive, BarChart, Download, Palette, Sun, Moon, Upload,
  X, Check, RotateCcw, Image, Archive, FileDown, Shield
} from 'lucide-react';
import { useUI } from '../context/UIContext';
import { useTheme, DEFAULT_THEME } from '../context/ThemeContext';

/* ── Color presets ───────────────────────────────────── */
const SIDEBAR_PRESETS = [
  { name: 'Rojo Institucional', color: '#991b1b' },
  { name: 'Crimson',            color: '#7f1d1d' },
  { name: 'Azul Marina',        color: '#1e3a5f' },
  { name: 'Azul Real',          color: '#1d4ed8' },
  { name: 'Verde Bosque',       color: '#14532d' },
  { name: 'Verde Esmeralda',    color: '#065f46' },
  { name: 'Índigo',             color: '#312e81' },
  { name: 'Pizarra Oscura',     color: '#1e293b' },
  { name: 'Carbón',             color: '#18181b' },
];

const ACCENT_PRESETS = [
  { name: 'Rojo',     color: '#dc2626' },
  { name: 'Naranja',  color: '#ea580c' },
  { name: 'Ámbar',    color: '#d97706' },
  { name: 'Azul',     color: '#2563eb' },
  { name: 'Verde',    color: '#16a34a' },
  { name: 'Índigo',   color: '#4f46e5' },
  { name: 'Púrpura',  color: '#9333ea' },
  { name: 'Teal',     color: '#0d9488' },
];

/* ── Mini sidebar preview ────────────────────────────── */
const SidebarPreview = ({ sidebarColor, logoUrl }) => (
  <div
    className="w-28 rounded-2xl overflow-hidden shadow-xl flex flex-col"
    style={{ backgroundColor: sidebarColor, minHeight: 200 }}
  >
    <div className="p-3 flex flex-col items-center border-b border-white/10">
      <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center mb-2 border border-white/20">
        {logoUrl
          ? <img src={logoUrl} alt="" className="w-full h-full object-contain rounded-xl" />
          : <Image className="w-5 h-5 text-white/50" />}
      </div>
      <div className="h-2 w-12 bg-white/70 rounded-full mb-1" />
      <div className="h-1.5 w-8 bg-white/30 rounded-full" />
    </div>
    <div className="p-3 space-y-2 flex-1">
      {[...Array(4)].map((_, i) => (
        <div
          key={i}
          className={`h-5 rounded-lg flex items-center px-2 ${i === 0 ? 'bg-white/20' : ''}`}
        >
          <div className={`h-1.5 rounded-full ${i === 0 ? 'w-10 bg-white' : 'w-8 bg-white/30'}`} />
        </div>
      ))}
    </div>
  </div>
);

/* ══════════════════════════════════════════════════════ */
const Configuracion = ({ user }) => {
  const { showAlert, showConfirm } = useUI();
  const { theme, updateTheme, resetTheme } = useTheme();

  const [dbStats, setDbStats]         = useState(null);
  const [loading, setLoading]         = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [backupInfo, setBackupInfo]   = useState(null);
  const [backupLoading, setBackupLoading] = useState(false);

  // Local appearance state (pending apply)
  const [localTheme, setLocalTheme] = useState({ ...theme });
  const logoInputRef = useRef(null);

  // Sync if theme changes externally
  useEffect(() => { setLocalTheme({ ...theme }); }, [theme]);

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/mantenimiento/stats-db`);
      if (res.ok) setDbStats(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 Bytes';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleApplyTheme = () => {
    updateTheme(localTheme);
    showAlert('¡Apariencia aplicada correctamente!', 'success');
  };

  const handleResetTheme = () => {
    showConfirm('¿Restaurar la apariencia por defecto?', () => {
      resetTheme();
      setLocalTheme({ ...DEFAULT_THEME });
      showAlert('Apariencia restaurada por defecto', 'success');
    });
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      showAlert('El archivo es muy grande. Máximo 500 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setLocalTheme(prev => ({ ...prev, logoUrl: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLocalTheme(prev => ({ ...prev, logoUrl: null }));
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleMaintenanceAction = (action, tipo = null) => {
    const confirmMsg = action === 'optimizar'
      ? '¿Desea optimizar la base de datos? Esto puede tomar unos segundos.'
      : `¿Está SEGURO de vaciar los registros de ${tipo === 'logs' ? 'Errores' : 'Auditoría'}? Esta acción no se puede deshacer.`;

    showConfirm(confirmMsg, async () => {
      setActionLoading(tipo ? `vaciar-${tipo}` : action);
      try {
        const url  = action === 'optimizar' ? 'optimizar' : 'vaciar-logs';
        const body = action === 'optimizar'
          ? { usuario_cedula: user.cedula }
          : { tipo, usuario_cedula: user.cedula };

        const res = await fetch(`http://${window.location.hostname}:5000/api/mantenimiento/${url}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          const data = await res.json();
          showAlert(data.message || 'Acción completada con éxito', 'success');
          fetchStats();
        } else {
          const err = await res.json();
          showAlert(err.error || 'No se pudo procesar la solicitud', 'error');
        }
      } catch {
        showAlert('Error de conexión con el servidor', 'error');
      } finally {
        setActionLoading(null);
      }
    });
  };

  const handleBackupCompleto = async () => {
    setBackupLoading(true);
    setBackupInfo(null);
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/mantenimiento/respaldo-completo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario_cedula: user?.cedula || 'Sistema' })
      });
      const data = await res.json();
      if (data.success) {
        setBackupInfo(data);
        showAlert('Respaldo completo generado exitosamente', 'success');
      } else {
        showAlert(data.error || 'Error al generar respaldo', 'error');
      }
    } catch (e) {
      showAlert('Error de conexión con el servidor', 'error');
    } finally {
      setBackupLoading(false);
    }
  };

  /* ─────────────────────────────────────────────────── */
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">

      {/* ── Header ───────────────────────────────────── */}
      <div className="bg-white rounded-2xl p-8 text-slate-900 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-black mb-2 flex items-center uppercase tracking-tight">
            <Settings className="mr-3 w-8 h-8 text-blue-600" /> Configuración del Sistema
          </h1>
          <p className="text-slate-400 opacity-90 max-w-2xl text-lg font-medium">
            Mantenimiento, optimización y personalización visual de la plataforma.
          </p>
        </div>
        <Database className="absolute -right-8 -bottom-8 w-64 h-64 text-slate-100 opacity-20 rotate-12" />
      </div>

      {/* ══ SECCIÓN APARIENCIA ════════════════════════ */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">

        {/* Header sección */}
        <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-gradient-to-r from-gray-50/60 to-white">
          <div>
            <h2 className="text-xl font-black text-gray-800 uppercase tracking-tight flex items-center">
              <Palette className="mr-3 w-6 h-6 text-purple-500" /> Apariencia del Sistema
            </h2>
            <p className="text-gray-400 text-xs font-bold mt-1 uppercase tracking-widest">
              Personaliza colores, logotipo y modo visual.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleResetTheme}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-all text-xs font-black uppercase tracking-widest"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar
            </button>
            <button
              onClick={handleApplyTheme}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-black text-xs uppercase tracking-widest shadow-lg hover:scale-105 transition-all"
              style={{ backgroundColor: localTheme.accentColor }}
            >
              <Check className="w-4 h-4" /> Aplicar cambios
            </button>
          </div>
        </div>

        <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-10">

          {/* ── Preview ──────────────────────────────── */}
          <div className="flex flex-col items-center gap-4">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] self-start">Vista previa</p>
            <SidebarPreview sidebarColor={localTheme.sidebarColor} logoUrl={localTheme.logoUrl} />
            <div
              className="w-28 h-8 rounded-xl shadow-md flex items-center justify-center text-[10px] font-black text-white uppercase tracking-widest"
              style={{ backgroundColor: localTheme.accentColor }}
            >
              Acento
            </div>
          </div>

          {/* ── Controls ─────────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">

            {/* Modo Claro / Oscuro */}
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Modo de visualización</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'light', label: 'Modo Claro', Icon: Sun,  desc: 'Fondo blanco y gris claro' },
                  { value: 'dark',  label: 'Modo Oscuro', Icon: Moon, desc: 'Fondo oscuro y contrastado' },
                ].map(({ value, label, Icon, desc }) => (
                  <button
                    key={value}
                    onClick={() => setLocalTheme(p => ({ ...p, mode: value }))}
                    className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all hover:scale-[1.02] ${
                      localTheme.mode === value
                        ? 'border-transparent shadow-lg scale-[1.02]'
                        : 'border-gray-100 hover:border-gray-200'
                    }`}
                    style={localTheme.mode === value
                      ? { backgroundColor: localTheme.accentColor + '18', borderColor: localTheme.accentColor }
                      : {}}
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center"
                      style={localTheme.mode === value
                        ? { backgroundColor: localTheme.accentColor, color: 'white' }
                        : { backgroundColor: '#f1f5f9', color: '#64748b' }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="text-center">
                      <p className="font-black text-gray-800 text-sm">{label}</p>
                      <p className="text-gray-400 text-[10px] font-bold">{desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Color del Sidebar */}
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Color del panel lateral</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {SIDEBAR_PRESETS.map(({ name, color }) => (
                  <button
                    key={color}
                    title={name}
                    onClick={() => setLocalTheme(p => ({ ...p, sidebarColor: color }))}
                    className="w-8 h-8 rounded-xl transition-all hover:scale-110 hover:shadow-lg"
                    style={{
                      backgroundColor: color,
                      outline: localTheme.sidebarColor === color ? `3px solid ${color}` : 'none',
                      outlineOffset: '2px',
                      boxShadow: localTheme.sidebarColor === color ? `0 0 0 2px white, 0 0 0 4px ${color}` : '',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Personalizado</label>
                <input
                  type="color"
                  value={localTheme.sidebarColor}
                  onChange={e => setLocalTheme(p => ({ ...p, sidebarColor: e.target.value }))}
                  className="w-10 h-10 rounded-xl cursor-pointer border border-gray-200"
                />
                <span className="font-mono text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                  {localTheme.sidebarColor}
                </span>
              </div>
            </div>

            {/* Color de Acento */}
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Color de acento (botones y resaltados)</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {ACCENT_PRESETS.map(({ name, color }) => (
                  <button
                    key={color}
                    title={name}
                    onClick={() => setLocalTheme(p => ({ ...p, accentColor: color }))}
                    className="w-8 h-8 rounded-xl transition-all hover:scale-110 hover:shadow-lg"
                    style={{
                      backgroundColor: color,
                      boxShadow: localTheme.accentColor === color ? `0 0 0 2px white, 0 0 0 4px ${color}` : '',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Personalizado</label>
                <input
                  type="color"
                  value={localTheme.accentColor}
                  onChange={e => setLocalTheme(p => ({ ...p, accentColor: e.target.value }))}
                  className="w-10 h-10 rounded-xl cursor-pointer border border-gray-200"
                />
                <span className="font-mono text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                  {localTheme.accentColor}
                </span>
              </div>
            </div>

            {/* Logotipo */}
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Logotipo institucional</p>
              <div className="flex items-center gap-4">
                {/* Preview logo */}
                <div className="w-16 h-16 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden">
                  {localTheme.logoUrl
                    ? <img src={localTheme.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    : <Image className="w-7 h-7 text-gray-300" />}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="logo-upload"
                    className="cursor-pointer flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-black uppercase tracking-widest hover:bg-black transition-all hover:scale-105"
                  >
                    <Upload className="w-3.5 h-3.5" /> Subir logotipo
                  </label>
                  <input
                    id="logo-upload"
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                  {localTheme.logoUrl && (
                    <button
                      onClick={handleRemoveLogo}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-100 text-red-500 text-xs font-black uppercase tracking-widest hover:bg-red-50 transition-all"
                    >
                      <X className="w-3.5 h-3.5" /> Eliminar
                    </button>
                  )}
                </div>
                <p className="text-gray-400 text-[10px] font-bold leading-relaxed max-w-xs">
                  PNG, JPG o SVG. Máximo 500 KB.<br />
                  Se almacena localmente en el navegador.
                </p>
              </div>
            </div>

          </div>{/* end controls */}
        </div>{/* end grid */}
      </div>{/* end apariencia section */}

      {/* ══ ESTADÍSTICAS + MANTENIMIENTO ══════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Statistics Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-black text-gray-800 mb-6 flex items-center uppercase text-xs tracking-widest">
              <BarChart className="mr-2 text-blue-600 w-5 h-5" /> Estado de Datos
            </h2>
            {loading ? (
              <div className="py-12 flex justify-center">
                <RefreshCw className="animate-spin text-gray-300" />
              </div>
            ) : dbStats ? (
              <div className="space-y-4">
                <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100/50 flex items-center justify-between">
                  <div className="flex items-center text-blue-800">
                    <HardDrive size={18} className="mr-2" />
                    <span className="text-[10px] font-black uppercase tracking-wider">Tamaño DB</span>
                  </div>
                  <span className="text-xl font-black text-blue-900">{formatSize(dbStats.fileSize)}</span>
                </div>
                <div className="space-y-3 mt-6">
                  {Object.entries(dbStats.counts).map(([table, count]) => (
                    <div key={table} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors px-2 rounded-lg">
                      <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest">{table.replace('_', ' ')}</span>
                      <span className="text-xs font-black text-gray-800 bg-white border border-gray-200 px-3 py-1 rounded-full shadow-sm">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-gray-400 py-8">Error al cargar estadísticas.</p>
            )}
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden group border border-white/10">
            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-emerald-500/20 transition-all"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -ml-16 -mb-16"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-emerald-500/20 rounded-2xl border border-emerald-400/30 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-black uppercase text-sm tracking-tight">Respaldo del Sistema</h3>
                  <p className="text-slate-400 text-[9px] font-bold uppercase tracking-widest mt-0.5">Copia de Seguridad</p>
                </div>
              </div>

              <div className="bg-white/5 rounded-2xl p-5 border border-white/10 mb-6 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Base de Datos</span>
                  <span className="font-black text-emerald-400">{dbStats ? formatSize(dbStats.fileSize) : '---'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Archivos Adjuntos</span>
                  <span className="font-black text-blue-400">{dbStats ? 'Incluidos' : '---'}</span>
                </div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Último Respaldo</span>
                  <span className="font-black text-white">{backupInfo?.fecha || 'Nunca'}</span>
                </div>
              </div>

              <div className="space-y-3">
                <a
                  href={`http://${window.location.hostname}:5000/api/mantenimiento/respaldo`}
                  className="w-full flex items-center justify-between bg-white/10 hover:bg-white/15 border border-white/10 rounded-2xl px-5 py-4 transition-all hover:scale-[1.02] active:scale-[0.98] no-underline"
                >
                  <div className="flex items-center gap-3">
                    <Database className="w-5 h-5 text-blue-400" />
                    <div className="text-left">
                      <p className="font-black text-xs uppercase tracking-wider text-white">BD sola</p>
                      <p className="text-slate-400 text-[8px] font-bold uppercase tracking-widest">Solo base de datos</p>
                    </div>
                  </div>
                  <Download className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
                </a>

                <button
                  onClick={handleBackupCompleto}
                  disabled={backupLoading}
                  className="w-full flex items-center justify-between bg-emerald-600 hover:bg-emerald-700 rounded-2xl px-5 py-4 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed border border-emerald-400/30"
                >
                  <div className="flex items-center gap-3">
                    <Archive className={`w-5 h-5 text-emerald-200 ${backupLoading ? 'animate-bounce' : ''}`} />
                    <div className="text-left">
                      <p className="font-black text-xs uppercase tracking-wider text-white">
                        {backupLoading ? 'Generando...' : 'Respaldo Completo'}
                      </p>
                      <p className="text-emerald-200/70 text-[8px] font-bold uppercase tracking-widest">
                        {backupLoading ? 'Comprimiendo BD + archivos...' : 'BD + Archivos adjuntos (ZIP)'}
                      </p>
                    </div>
                  </div>
                  {backupLoading ? (
                    <RefreshCw className="w-4 h-4 text-emerald-200 animate-spin" />
                  ) : (
                    <Archive className="w-4 h-4 text-emerald-200" />
                  )}
                </button>
              </div>

              {backupInfo?.success && (
                <div className="mt-4 bg-emerald-500/20 border border-emerald-400/30 rounded-2xl p-4 flex items-center justify-between animate-in fade-in">
                  <div className="flex items-center gap-3">
                    <FileDown className="w-5 h-5 text-emerald-400" />
                    <div>
                      <p className="font-black text-xs uppercase tracking-wider text-emerald-300">Respaldo listo</p>
                      <p className="text-emerald-200/60 text-[8px] font-bold">{backupInfo.filename} ({formatSize(backupInfo.size)})</p>
                    </div>
                  </div>
                  <a
                    href={backupInfo.url}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-black px-5 py-2.5 rounded-xl transition-all text-[9px] uppercase tracking-widest no-underline flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5" /> DESCARGAR
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Maintenance Actions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-8 border-b border-gray-50 bg-gray-50/30">
              <h2 className="text-xl font-black text-gray-800 uppercase tracking-tight">Tareas de Mantenimiento</h2>
              <p className="text-gray-400 text-xs font-bold mt-1 uppercase tracking-widest">Optimización y limpieza profunda de registros.</p>
            </div>
            <div className="divide-y divide-gray-50">

              {/* Optimizar */}
              <div className="p-10 hover:bg-gray-50/50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                  <div className="space-y-2 max-w-md">
                    <h3 className="text-lg font-black text-gray-800 flex items-center uppercase tracking-tight">
                      <Zap className="mr-3 text-yellow-500 w-6 h-6" /> Optimizar Núcleo
                    </h3>
                    <p className="text-gray-500 text-sm leading-relaxed font-medium">
                      Ejecuta el comando <code className="bg-gray-100 px-1 rounded font-mono">VACUUM</code> para compactar la base de datos y acelerar las consultas.
                    </p>
                  </div>
                  <button
                    onClick={() => handleMaintenanceAction('optimizar')}
                    disabled={actionLoading === 'optimizar'}
                    className="flex-shrink-0 px-8 py-4 bg-slate-900 text-white font-black rounded-2xl transition-all shadow-xl shadow-slate-200 flex items-center uppercase text-xs tracking-widest hover:bg-black disabled:opacity-50 hover:scale-105"
                  >
                    {actionLoading === 'optimizar' ? <RefreshCw className="animate-spin mr-3" /> : <Database className="mr-3 w-4 h-4" />}
                    Ejecutar VACUUM
                  </button>
                </div>
              </div>

              {/* Vaciar logs */}
              <div className="p-10 hover:bg-gray-50/50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                  <div className="space-y-2 max-w-md">
                    <h3 className="text-lg font-black text-gray-800 flex items-center uppercase tracking-tight">
                      <Trash2 className="mr-3 text-red-500 w-6 h-6" /> Vaciar Errores
                    </h3>
                    <p className="text-gray-500 text-sm leading-relaxed font-medium">
                      Elimina el historial técnico de errores de sistema para liberar espacio en registros de monitoreo.
                    </p>
                  </div>
                  <button
                    onClick={() => handleMaintenanceAction('vaciar', 'logs')}
                    disabled={actionLoading === 'vaciar-logs'}
                    className="flex-shrink-0 px-8 py-4 border-2 border-red-100 text-red-600 hover:bg-red-50 font-black rounded-2xl transition-all flex items-center uppercase text-xs tracking-widest disabled:opacity-50 hover:scale-105"
                  >
                    {actionLoading === 'vaciar-logs' ? <RefreshCw className="animate-spin mr-3" /> : <Trash2 className="mr-3 w-4 h-4" />}
                    Borrar Logs
                  </button>
                </div>
              </div>

              {/* Vaciar auditoría */}
              <div className="p-10 hover:bg-gray-50/50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                  <div className="space-y-2 max-w-md">
                    <h3 className="text-lg font-black text-gray-800 flex items-center uppercase tracking-tight">
                      <Trash2 className="mr-3 text-orange-500 w-6 h-6" /> Vaciar Auditoría
                    </h3>
                    <p className="text-gray-500 text-sm leading-relaxed font-medium">
                      Elimina el historial de acciones administrativas. <span className="text-orange-600 font-bold">¡Cuidado!</span> Se perderá la trazabilidad de los cambios.
                    </p>
                  </div>
                  <button
                    onClick={() => handleMaintenanceAction('vaciar', 'auditoria')}
                    disabled={actionLoading === 'vaciar-auditoria'}
                    className="flex-shrink-0 px-8 py-4 border-2 border-orange-100 text-orange-600 hover:bg-orange-50 font-black rounded-2xl transition-all flex items-center uppercase text-xs tracking-widest disabled:opacity-50 hover:scale-105"
                  >
                    {actionLoading === 'vaciar-auditoria' ? <RefreshCw className="animate-spin mr-3" /> : <Trash2 className="mr-3 w-4 h-4" />}
                    Borrar Auditoría
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Configuracion;
