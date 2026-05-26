import React, { useState, useEffect } from 'react';
import { Activity, Users, Truck, ShieldCheck, Save, CheckCircle2, RotateCcw, Utensils, Footprints, Baby, MapPin } from 'lucide-react';
import { useUI } from '../context/UIContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const Dashboard = ({ user, activeRoles, onRolesUpdate }) => {
  const { showAlert, showConfirm } = useUI();
  const [stats, setStats] = useState({
    totalServicios: 0,
    funcionariosActivos: 0,
    unidadesOperativas: 0
  });
  const [loading, setLoading] = useState(true);
  const [funcionarios, setFuncionarios] = useState([]);
  const [serviciosRecientes, setServiciosRecientes] = useState([]);
  
  const [nombramientos, setNombramientos] = useState({
    jefe_servicios_cedula: '',
    cuartelero_cedula: '',
    recorrida_cedula: '',
    partero_cedula: '',
    cocina_json: []
  });

  const [mandoEstado, setMandoEstado] = useState({ seccion_activa: '', estatus_mando: 'Cerrado' });
  const isJefeSeccion = user?.rango === 'Jefe de Sección';

  useEffect(() => {
    fetchStats();
    fetchFuncionarios();
    fetchMandoEstado();
    fetchServicios();
  }, []);

  const fetchServicios = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/servicios`);
      const data = await res.json();
      setServiciosRecientes(data.filter(s => s.latitud && s.longitud));
    } catch (e) { console.error(e); }
  };

  const fetchMandoEstado = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/mando/estado`);
      const data = await res.json();
      setMandoEstado(data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (activeRoles) {
      setNombramientos({
        jefe_servicios_cedula: activeRoles.jefe_servicios_cedula || '',
        cuartelero_cedula: activeRoles.cuartelero_cedula || '',
        recorrida_cedula: activeRoles.recorrida_cedula || '',
        partero_cedula: activeRoles.partero_cedula || '',
        cocina_json: Array.isArray(activeRoles.cocina_json) ? activeRoles.cocina_json : []
      });
    }
  }, [activeRoles]);

  const fetchFuncionarios = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/funcionarios`);
      const data = await res.json();
      setFuncionarios(data.filter(f => f.estatus === 'Activo'));
    } catch (error) { console.error(error); }
  };

  const handleAssignRoles = async (e) => {
    e.preventDefault();
    try {
      await fetch(`http://${window.location.hostname}:5000/api/roles-diarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...nombramientos,
          asignado_por_cedula: user?.cedula
        })
      });
      if (onRolesUpdate) onRolesUpdate();
      showAlert('Nombramientos operativos actualizados.', 'success');
    } catch(err) {
      console.error(err);
      showAlert('Error al guardar nombramientos', 'error');
    }
  };

  const handleAperturaGuardia = () => {
    showConfirm(`¿Desea iniciar formalmente la guardia de la Sección ${user.seccion}?`, async () => {
      try {
        const res = await fetch(`http://${window.location.hostname}:5000/api/mando/apertura`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seccion: user.seccion, usuario_cedula: user.cedula })
        });
        if (res.ok) {
          showAlert(`¡Guardia ACTIVA para la Sección ${user.seccion}!`, 'success');
          fetchMandoEstado();
          if (onRolesUpdate) onRolesUpdate();
        }
      } catch (e) { showAlert('Error al abrir guardia', 'error'); }
    });
  };

  const handleEntregaGuardia = () => {
    showConfirm("¡ALERTA DE ENTREGA! Se guardará un respaldo de toda la actividad actual y se reseteará el parque automotor para la siguiente sección. ¿Está seguro de entregar la guardia?", async () => {
      try {
        const res = await fetch(`http://${window.location.hostname}:5000/api/mando/entrega`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seccion: user.seccion, usuario_cedula: user.cedula })
        });
        if (res.ok) {
          showAlert('Guardia ENTREGADA. Información respaldada y sistema reseteado.', 'success');
          fetchMandoEstado();
          if (onRolesUpdate) onRolesUpdate();
          setTimeout(() => window.location.reload(), 2000);
        }
      } catch (e) { showAlert('Error al entregar guardia', 'error'); }
    });
  };

  const toggleCocina = (cedula) => {
    const current = nombramientos.cocina_json;
    if (current.includes(cedula)) {
      setNombramientos({...nombramientos, cocina_json: current.filter(id => id !== cedula)});
    } else {
      setNombramientos({...nombramientos, cocina_json: [...current, cedula]});
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/estadisticas`);
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Cards de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl border border-white/10 flex items-center justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden relative glass">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full -mr-8 -mt-8 blur-2xl group-hover:bg-blue-500/20 transition-all"></div>
          <div>
            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Servicios Totales</p>
            <h3 className="text-4xl font-bold text-slate-900 dark:text-white mt-2 tracking-tight">{loading ? '...' : stats.totalServicios}</h3>
            <div className="flex items-center gap-2 mt-4">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
              <p className="text-[9px] text-blue-600 dark:text-blue-400 font-medium uppercase tracking-tighter">Histórico Activo</p>
            </div>
          </div>
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 dark:shadow-none group-hover:rotate-6 transition-transform">
            <Activity className="w-8 h-8 text-white" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl border border-white/10 flex items-center justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden relative glass">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full -mr-8 -mt-8 blur-2xl group-hover:bg-emerald-500/20 transition-all"></div>
          <div>
            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Fuerza de Tarea</p>
            <h3 className="text-4xl font-bold text-slate-900 dark:text-white mt-2 tracking-tight">{loading ? '...' : stats.funcionariosActivos}</h3>
            <div className="flex items-center gap-2 mt-4">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium uppercase tracking-tighter">Personal de Guardia</p>
            </div>
          </div>
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200 dark:shadow-none group-hover:rotate-6 transition-transform">
            <Users className="w-8 h-8 text-white" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl border border-white/10 flex items-center justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden relative glass">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full -mr-8 -mt-8 blur-2xl group-hover:bg-indigo-500/20 transition-all"></div>
          <div>
            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Parque Automotor</p>
            <h3 className="text-4xl font-bold text-slate-900 dark:text-white mt-2 tracking-tight">{loading ? '...' : stats.unidadesOperativas}</h3>
            <div className="flex items-center gap-2 mt-4">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
              <p className="text-[9px] text-indigo-600 dark:text-indigo-400 font-medium uppercase tracking-tighter">Unidades Listas</p>
            </div>
          </div>
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200 dark:shadow-none group-hover:rotate-6 transition-transform">
            <Truck className="w-8 h-8 text-white" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Nombramientos Expandidos */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-6 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-medium text-slate-900 dark:text-white flex items-center uppercase text-xs tracking-widest">
              <ShieldCheck className="w-5 h-5 mr-3 text-emerald-600" />
              Roles Operativos de la Guardia
            </h3>
            <span className="text-[10px] bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20 px-3 py-1 rounded-full font-medium uppercase tracking-tighter shadow-sm">
              {activeRoles?.fecha_guardia || new Date().toLocaleDateString()}
            </span>
          </div>
          
          <form onSubmit={handleAssignRoles} className="p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center">
                    <RotateCcw className="w-3 h-3 mr-2" /> Jefe de los Servicios
                  </label>
                  <select 
                    value={nombramientos.jefe_servicios_cedula}
                    onChange={e => setNombramientos({...nombramientos, jefe_servicios_cedula: e.target.value})}
                    className="w-full p-4 border-2 border-gray-100 rounded-2xl focus:border-indigo-500 outline-none font-medium text-sm"
                  >
                    <option value="">-- Seleccionar --</option>
                    {funcionarios.map(f => (
                      <option key={f.cedula} value={f.cedula}>{f.rango} {f.nombre} {f.apellido}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center">
                    <ShieldCheck className="w-3 h-3 mr-2" /> Cuartelero / Operador
                  </label>
                  <select 
                    value={nombramientos.cuartelero_cedula}
                    onChange={e => setNombramientos({...nombramientos, cuartelero_cedula: e.target.value})}
                    className="w-full p-4 border-2 border-gray-100 rounded-2xl focus:border-indigo-500 outline-none font-medium text-sm"
                  >
                    <option value="">-- Seleccionar --</option>
                    {funcionarios.map(f => (
                      <option key={f.cedula} value={f.cedula}>{f.rango} {f.nombre} {f.apellido}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center">
                    <Footprints className="w-3 h-3 mr-2" /> Recorrida
                  </label>
                  <select 
                    value={nombramientos.recorrida_cedula}
                    onChange={e => setNombramientos({...nombramientos, recorrida_cedula: e.target.value})}
                    className="w-full p-4 border-2 border-gray-100 rounded-2xl focus:border-indigo-500 outline-none font-medium text-sm"
                  >
                    <option value="">-- Seleccionar --</option>
                    {funcionarios.map(f => (
                      <option key={f.cedula} value={f.cedula}>{f.rango} {f.nombre} {f.apellido}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center">
                    <Baby className="w-3 h-3 mr-2" /> Partero / Otros
                  </label>
                  <select 
                    value={nombramientos.partero_cedula}
                    onChange={e => setNombramientos({...nombramientos, partero_cedula: e.target.value})}
                    className="w-full p-4 border-2 border-gray-100 rounded-2xl focus:border-indigo-500 outline-none font-medium text-sm"
                  >
                    <option value="">-- Seleccionar --</option>
                    {funcionarios.map(f => (
                      <option key={f.cedula} value={f.cedula}>{f.rango} {f.nombre} {f.apellido}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center">
                  <Utensils className="w-3 h-3 mr-2" /> Personal de Cocina (Selección Múltiple)
                </label>
                <div className="bg-slate-50 rounded-2xl p-4 h-[300px] overflow-y-auto border-2 border-slate-100">
                  {funcionarios.map(f => (
                    <div 
                      key={f.cedula} 
                      onClick={() => toggleCocina(f.cedula)}
                      className={`p-3 mb-2 rounded-xl cursor-pointer transition-all flex items-center justify-between ${
                        nombramientos.cocina_json.includes(f.cedula) 
                        ? 'bg-slate-900 text-white' 
                        : 'bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-medium uppercase">{f.nombre} {f.apellido}</span>
                      {nombramientos.cocina_json.includes(f.cedula) && <CheckCircle2 className="w-4 h-4" />}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button type="submit" disabled={mandoEstado.estatus_mando === 'Cerrado'} className="w-full bg-slate-900 hover:bg-black text-white font-bold py-5 rounded-2xl shadow-xl transition-all flex items-center justify-center uppercase text-xs tracking-widest disabled:opacity-50">
              <Save className="w-5 h-5 mr-3" /> Publicar Nombramientos Oficiales
            </button>
          </form>
        </div>

        {/* Mapa de Incidentes Recientes */}
        <div className="lg:col-span-8 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[500px]">
          <div className="bg-slate-50 p-6 flex items-center justify-between border-b border-slate-100">
            <h3 className="font-bold text-slate-900 flex items-center uppercase text-xs tracking-widest">
              <MapPin className="w-5 h-5 mr-3 text-red-600" />
              Mapa de Incidentes en Tiempo Real
            </h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cobertura Waraira Repano / PN</span>
          </div>
          <div className="flex-1 z-0">
            <MapContainer center={[10.5, -66.8]} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {serviciosRecientes.map((s) => (
                <Marker key={s.id} position={[s.latitud, s.longitud]}>
                  <Popup>
                    <div className="p-2">
                      <p className="font-bold text-red-600 uppercase text-[10px]">{s.tipo_servicio}</p>
                      <p className="font-medium text-slate-800 text-[11px] mt-1">{s.ubicacion}</p>
                      <p className="text-[9px] text-slate-400 mt-2">Nro: {s.num_servicio}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>

        {/* Panel de Control de Mando */}
        <div className="lg:col-span-4 space-y-8">
          {isJefeSeccion ? (
            <div className={`rounded-3xl p-1 shadow-xl transition-all duration-500 ${
              mandoEstado.estatus_mando === 'Abierto' && mandoEstado.seccion_activa === user.seccion 
              ? 'bg-gradient-to-br from-emerald-400 to-emerald-600' 
              : 'bg-gradient-to-br from-red-400 to-red-600'
            }`}>
              <div className="bg-white rounded-[22px] p-8 h-full flex flex-col justify-between space-y-8">
                <div className="text-center space-y-4">
                  <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center shadow-inner ${
                    mandoEstado.estatus_mando === 'Abierto' && mandoEstado.seccion_activa === user.seccion 
                    ? 'bg-emerald-50 text-emerald-500' 
                    : 'bg-red-50 text-red-500'
                  }`}>
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 uppercase tracking-tight">
                      Mando: Sección {user.seccion}
                    </h2>
                    <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${
                      mandoEstado.estatus_mando === 'Abierto' ? 'text-emerald-500' : 'text-red-500'
                    }`}>
                      {mandoEstado.estatus_mando === 'Abierto' ? 'OPERACIONES ACTIVAS' : 'SISTEMA BLOQUEADO'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {mandoEstado.estatus_mando === 'Cerrado' ? (
                    <button 
                      onClick={handleAperturaGuardia}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-6 rounded-2xl shadow-lg shadow-emerald-100 transition-all uppercase text-xs tracking-[0.2em] animate-pulse"
                    >
                      Abrir Guardia
                    </button>
                  ) : mandoEstado.seccion_activa === user.seccion ? (
                    <button 
                      onClick={handleEntregaGuardia}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-6 rounded-2xl shadow-lg shadow-red-100 transition-all uppercase text-xs tracking-[0.2em]"
                    >
                      Entregar Guardia
                    </button>
                  ) : (
                    <div className="p-6 bg-red-50 border border-red-100 rounded-2xl text-center">
                       <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">⚠️ Sin Autorización</p>
                       <p className="text-[9px] text-red-400 font-medium mt-2 uppercase">Mando activo por Sección {mandoEstado.seccion_activa}</p>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <p className="text-[10px] text-slate-400 font-medium uppercase text-center italic">
                    {mandoEstado.estatus_mando === 'Abierto' 
                      ? `Guardia iniciada a las ${new Date(mandoEstado.fecha_apertura).toLocaleTimeString()}`
                      : 'Esperando relevo oficial'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 rounded-3xl p-12 text-center space-y-6">
              <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto text-white">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-white font-bold uppercase text-sm tracking-widest">Personal Subalterno</h3>
              <p className="text-slate-400 text-xs font-medium uppercase tracking-wide leading-relaxed">
                Usted pertenece a la Sección {user.seccion || 'N/A'}. Las operaciones son controladas por su Jefe de Sección.
              </p>
            </div>
          )}

          <div className="bg-white rounded-3xl p-8 border border-slate-100 flex flex-col items-center justify-center text-center">
            <img src="/logo.jpg" alt="Logo" className="w-24 h-24 object-contain mb-6 grayscale opacity-30" />
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em]">INPARQUES</h4>
            <p className="text-[8px] font-bold text-slate-300 uppercase tracking-widest mt-2">V 2.0 - 2026</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
