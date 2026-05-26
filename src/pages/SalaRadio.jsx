import React, { useState, useEffect, useRef } from 'react';
import { Radio, Flame, HeartPulse, HardHat, Truck, MapPin, Clock, Plus, X, Send, Activity, Users, Shield, AlertTriangle, Circle, ChevronRight, Crosshair } from 'lucide-react';
import { useUI } from '../context/UIContext';
import { io } from 'socket.io-client';

const SalaRadio = ({ user, mandoEstado }) => {
  const { showAlert } = useUI();
  const isGuardiaCerrada = mandoEstado?.estatus_mando === 'Cerrado';
  const [data, setData] = useState({ servicios: [], unidades: [], mando: {}, roles: {}, funcionarios: [] });
  const [loading, setLoading] = useState(true);
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [incidentType, setIncidentType] = useState('');
  const [showMandoAlerta, setShowMandoAlerta] = useState(false);
  const feedRef = useRef(null);

  const [formData, setFormData] = useState({
    ubicacion: '',
    descripcion: '',
    unidad_placa: '',
    reportado_por: '',
    latitud: null,
    longitud: null
  });

  const fetchData = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/sala-radio`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const socket = io(`http://${window.location.hostname}:5000`);
    socket.on('nueva_emergencia', () => { fetchData(); });
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [data.servicios]);

  useEffect(() => {
    if (data.mando?.estatus_mando && data.mando.estatus_mando === 'Cerrado') {
      const timer = setTimeout(() => setShowMandoAlerta(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [data.mando]);

  const capturarUbicacion = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setFormData(prev => ({ ...prev, latitud: pos.coords.latitude, longitud: pos.coords.longitude }));
        showAlert('Coordenadas capturadas', 'success');
      }, () => showAlert('Error al capturar ubicación', 'error'));
    }
  };

  const abrirFormulario = (tipo) => {
    setIncidentType(tipo);
    setFormData({ ubicacion: '', descripcion: '', unidad_placa: '', reportado_por: '', latitud: null, longitud: null });
    setShowIncidentForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.ubicacion) return showAlert('La ubicación es obligatoria', 'error');

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/sala-radio/incidente`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: incidentType,
          ...formData,
          usuario_cedula: user?.cedula || 'Radio'
        })
      });

      if (res.ok) {
        showAlert('Incidente registrado desde Sala de Radio', 'success');
        setShowIncidentForm(false);
        fetchData();
      } else {
        const err = await res.json();
        showAlert(err.error || 'Error al registrar', 'error');
      }
    } catch (e) {
      showAlert('Error de conexión', 'error');
    }
  };

  const getTipoIcon = (tipo) => {
    if (tipo?.toLowerCase().includes('incendio')) return <Flame className="w-4 h-4 text-orange-500" />;
    if (tipo?.toLowerCase().includes('prehospitalaria') || tipo?.toLowerCase().includes('aph')) return <HeartPulse className="w-4 h-4 text-red-500" />;
    if (tipo?.toLowerCase().includes('rescate')) return <HardHat className="w-4 h-4 text-blue-500" />;
    return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  };

  const getTipoColor = (tipo) => {
    if (tipo?.toLowerCase().includes('incendio')) return 'bg-orange-50 border-orange-200 text-orange-700';
    if (tipo?.toLowerCase().includes('prehospitalaria') || tipo?.toLowerCase().includes('aph')) return 'bg-red-50 border-red-200 text-red-700';
    if (tipo?.toLowerCase().includes('rescate')) return 'bg-blue-50 border-blue-200 text-blue-700';
    return 'bg-amber-50 border-amber-200 text-amber-700';
  };

  const unidadesOperativas = data.unidades.filter(u => u.estatus === 'Operativa' || !u.estatus);
  const unidadesAsignadas = data.unidades.filter(u => u.comandante_cedula);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2.5rem] p-8 text-white shadow-2xl border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl border border-emerald-400/30 flex items-center justify-center backdrop-blur-sm">
                <Radio className="w-8 h-8 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-2xl font-black uppercase tracking-tight">Sala de Radio</h1>
                <p className="text-emerald-300/70 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">Centro de Despacho y Comunicaciones</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-white/10 px-5 py-3 rounded-2xl border border-white/10 backdrop-blur-sm">
                <p className="text-[8px] font-bold text-emerald-300/70 uppercase tracking-widest">Sección</p>
                <p className="font-black text-sm">{data.mando?.seccion_activa || '---'}</p>
              </div>
              <div className={`px-5 py-3 rounded-2xl border backdrop-blur-sm ${data.mando?.estatus_mando === 'Abierto' ? 'bg-emerald-500/20 border-emerald-400/30' : 'bg-red-500/20 border-red-400/30'}`}>
                <p className="text-[8px] font-bold text-white/70 uppercase tracking-widest">Guardia</p>
                <p className="font-black text-sm flex items-center gap-2">
                  <Circle className={`w-2 h-2 fill-current ${data.mando?.estatus_mando === 'Abierto' ? 'text-emerald-400' : 'text-red-400'}`} />
                  {data.mando?.estatus_mando === 'Abierto' ? 'ABIERTA' : 'CERRADA'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showMandoAlerta && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[200] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 animate-in zoom-in duration-300 text-center">
            <div className="bg-amber-50 p-8">
              <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-10 h-10 text-amber-600" />
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Sin Sección Activa</h3>
              <p className="text-amber-700 font-bold text-xs uppercase tracking-widest mt-2">Guardia Cerrada</p>
            </div>
            <div className="p-8">
              <p className="text-slate-600 font-bold text-sm leading-relaxed">
                No hay ninguna sección abierta en este momento. Debe esperar a que un Jefe de Sección realice la apertura de guardia para poder registrar incidentes.
              </p>
              <button
                onClick={() => setShowMandoAlerta(false)}
                className="mt-8 w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl transition-all text-xs uppercase tracking-[0.2em] shadow-lg"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {isGuardiaCerrada && (
        <div className="bg-red-50 border-2 border-red-100 p-4 rounded-2xl flex items-center gap-3">
          <Shield className="w-5 h-5 text-red-500" />
          <p className="text-red-600 font-black uppercase text-[10px] tracking-widest">Guardia cerrada — Solo lectura</p>
        </div>
      )}

      {showIncidentForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in zoom-in duration-300">
            <div className="bg-slate-900 p-6 flex justify-between items-center">
              <h3 className="text-white font-black uppercase text-xs tracking-widest flex items-center gap-3">
                {getTipoIcon(incidentType)}
                Nuevo Incidente: {incidentType}
              </h3>
              <button onClick={() => setShowIncidentForm(false)} className="text-white/50 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Ubicación *</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                    <input type="text" required value={formData.ubicacion} onChange={e => setFormData({ ...formData, ubicacion: e.target.value })} placeholder="Sector, Parque, Referencia" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-emerald-500 outline-none font-bold text-sm transition-all" />
                  </div>
                  <button type="button" onClick={capturarUbicacion} className="bg-slate-900 text-white p-4 rounded-2xl hover:bg-black transition-all">
                    <Crosshair className="w-5 h-5" />
                  </button>
                </div>
                {formData.latitud && (
                  <p className="text-[8px] font-bold text-emerald-600 mt-1 uppercase tracking-widest">GPS: {formData.latitud.toFixed(6)}, {formData.longitud.toFixed(6)}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Unidad</label>
                  <select value={formData.unidad_placa} onChange={e => setFormData({ ...formData, unidad_placa: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-xs outline-none focus:border-emerald-500">
                    <option value="">Sin asignar</option>
                    {unidadesOperativas.map(u => (
                      <option key={u.id} value={u.placa}>{u.tipo} • {u.placa}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Reportado por</label>
                  <input type="text" value={formData.reportado_por} onChange={e => setFormData({ ...formData, reportado_por: e.target.value })} placeholder="Nombre del reportante" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-xs outline-none focus:border-emerald-500" />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Detalles / Novedades</label>
                <textarea value={formData.descripcion} onChange={e => setFormData({ ...formData, descripcion: e.target.value })} rows={4} placeholder="Información adicional recibida por radio..." className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-medium text-sm outline-none focus:border-emerald-500 resize-none" />
              </div>

              <button type="submit" disabled={isGuardiaCerrada} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-5 rounded-2xl transition-all text-xs uppercase tracking-[0.2em] shadow-lg flex items-center justify-center gap-3">
                <Send className="w-4 h-4" /> Despachar Incidente
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
            <div className="bg-slate-900 px-6 py-4 flex items-center justify-between">
              <h2 className="text-white font-black text-xs uppercase tracking-[0.2em] flex items-center gap-3">
                <Activity className="w-4 h-4 text-emerald-400" /> Incidentes del Día
              </h2>
              <span className="bg-white/10 text-white text-[9px] font-black px-3 py-1.5 rounded-full tracking-widest">{data.servicios.length}</span>
            </div>
            <div ref={feedRef} className="divide-y divide-slate-50 max-h-[480px] overflow-y-auto">
              {data.servicios.length === 0 ? (
                <div className="p-12 text-center">
                  <Radio className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400 font-black text-xs uppercase tracking-widest">Sin incidentes registrados hoy</p>
                  <p className="text-slate-300 text-[9px] font-bold mt-2 tracking-wider">Los reportes entrantes aparecerán aquí</p>
                </div>
              ) : data.servicios.map((svc, i) => (
                <div key={svc.id} className="p-5 hover:bg-slate-50 transition-colors group">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-slate-300 group-hover:bg-emerald-500 transition-colors"></div>
                      {i < data.servicios.length - 1 && <div className="w-px flex-1 bg-slate-100 my-1"></div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${getTipoColor(svc.tipo_servicio)}`}>
                          {getTipoIcon(svc.tipo_servicio)}
                          {svc.tipo_servicio}
                        </span>
                        <span className="text-[9px] font-black text-slate-400 tracking-wider">#{svc.num_servicio}</span>
                        {svc.unidad && (
                          <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1">
                            <Truck className="w-3 h-3" /> {svc.unidad}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-sm">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="font-bold text-slate-700 truncate">{svc.ubicacion}</span>
                      </div>
                      {svc.descripcion && (
                        <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">{svc.descripcion}</p>
                      )}
                      {svc.detalles?.reportado_por && (
                        <p className="mt-1 text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                          Reportó: {svc.detalles.reportado_por}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-200 group-hover:text-slate-400 transition-colors flex-shrink-0 mt-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 space-y-2">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
              <Radio className="w-4 h-4" /> Registrar Incidente
            </h2>
            <button onClick={() => abrirFormulario('Incendio')} disabled={isGuardiaCerrada} className={`w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-dashed transition-all ${isGuardiaCerrada ? 'opacity-50 cursor-not-allowed border-slate-100' : 'border-orange-200 hover:bg-orange-50 hover:border-orange-400'}`}>
              <div className="p-3 bg-orange-100 rounded-xl"><Flame className="w-5 h-5 text-orange-600" /></div>
              <div className="text-left">
                <p className="font-black text-xs uppercase tracking-wider text-slate-800">Incendio</p>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Forestal / Estructural</p>
              </div>
            </button>
            <button onClick={() => abrirFormulario('Prehospitalaria')} disabled={isGuardiaCerrada} className={`w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-dashed transition-all ${isGuardiaCerrada ? 'opacity-50 cursor-not-allowed border-slate-100' : 'border-red-200 hover:bg-red-50 hover:border-red-400'}`}>
              <div className="p-3 bg-red-100 rounded-xl"><HeartPulse className="w-5 h-5 text-red-600" /></div>
              <div className="text-left">
                <p className="font-black text-xs uppercase tracking-wider text-slate-800">Prehospitalaria</p>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Atención / APH</p>
              </div>
            </button>
            <button onClick={() => abrirFormulario('Rescate')} disabled={isGuardiaCerrada} className={`w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-dashed transition-all ${isGuardiaCerrada ? 'opacity-50 cursor-not-allowed border-slate-100' : 'border-blue-200 hover:bg-blue-50 hover:border-blue-400'}`}>
              <div className="p-3 bg-blue-100 rounded-xl"><HardHat className="w-5 h-5 text-blue-600" /></div>
              <div className="text-left">
                <p className="font-black text-xs uppercase tracking-wider text-slate-800">Rescate</p>
                <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Montaña / Vehicular</p>
              </div>
            </button>
          </div>

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
              <Truck className="w-4 h-4" /> Unidades ({unidadesOperativas.length})
            </h2>
            <div className="space-y-2">
              {unidadesOperativas.length === 0 ? (
                <p className="text-slate-300 text-[10px] font-bold text-center py-4">Sin unidades registradas</p>
              ) : unidadesOperativas.map(u => (
                <div key={u.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Truck className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="font-black text-xs uppercase tracking-wider text-slate-700">{u.tipo}</p>
                      <p className="text-[9px] font-bold text-slate-400">{u.placa}</p>
                    </div>
                  </div>
                  <div className={`px-2.5 py-1 rounded-full text-[7px] font-black uppercase tracking-widest ${u.comandante_cedula ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                    {u.comandante_cedula ? 'Despachada' : 'Base'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
              <Users className="w-4 h-4" /> Personal Activo
            </h2>
            <div className="space-y-2">
              {data.funcionarios.length === 0 ? (
                <p className="text-slate-300 text-[10px] font-bold text-center py-4">Sin personal activo</p>
              ) : data.funcionarios.slice(0, 6).map(f => (
                <div key={f.id} className="flex items-center justify-between p-2">
                  <div>
                    <p className="font-bold text-xs text-slate-700">{f.nombre} {f.apellido}</p>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">{f.rango}</p>
                  </div>
                  <span className="text-[8px] font-black text-slate-300">{f.cedula}</span>
                </div>
              ))}
              {data.funcionarios.length > 6 && (
                <p className="text-center text-[9px] font-bold text-slate-400 pt-2 border-t border-slate-50">
                  +{data.funcionarios.length - 6} más
                </p>
              )}
            </div>
          </div>

          {data.mando?.estatus_mando === 'Abierto' && data.roles?.jefe_servicios_cedula && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
              <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest mb-1">Jefe de Servicios</p>
              <p className="font-black text-sm text-emerald-800">C.I: {data.roles.jefe_servicios_cedula}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SalaRadio;
