import React, { useState, useEffect } from 'react';
import { Briefcase, Save, Clock, MapPin, Users, Truck, CheckCircle2, Droplets, Shield, HelpCircle } from 'lucide-react';
import { useUI } from '../context/UIContext';

const PlanillaServiciosVarios = ({ mandoEstado }) => {
  const isGuardiaCerrada = mandoEstado?.estatus_mando === 'Cerrado';
  const { showAlert } = useUI();
  const [loading, setLoading] = useState(false);
  const [unidades, setUnidades] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [formData, setFormData] = useState({
    nro_servicio: '',
    fecha: new Date().toISOString().split('T')[0],
    hora_salida: '',
    hora_regreso: '',
    ubicacion: '',
    descripcion: '',
    detalles: {
      subtipo_servicio: '',
      unidad_id: '',
      funcionarios_ids: [],
      voluntarios: ''
    }
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [resU, resF] = await Promise.all([
        fetch(`http://${window.location.hostname}:5000/api/unidades`),
        fetch(`http://${window.location.hostname}:5000/api/funcionarios`)
      ]);
      const dataU = await resU.json();
      const dataF = await resF.json();
      setUnidades(dataU.filter(u => u.estatus === 'Operativa'));
      setFuncionarios(dataF.filter(f => f.estatus === 'Activo'));
    } catch (e) { console.error(e); }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (['subtipo_servicio', 'unidad_id', 'voluntarios'].includes(name)) {
      setFormData({
        ...formData,
        detalles: { ...formData.detalles, [name]: value }
      });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const toggleFuncionario = (cedula) => {
    const prev = formData.detalles.funcionarios_ids;
    const next = prev.includes(cedula) ? prev.filter(id => id !== cedula) : [...prev, cedula];
    setFormData({
      ...formData,
      detalles: { ...formData.detalles, funcionarios_ids: next }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      ...formData,
      usuario_cedula: JSON.parse(localStorage.getItem('usuario'))?.cedula
    };

    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/servicios-varios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Error al guardar el registro');

      const data = await response.json();
      showAlert(`¡Servicio registrado! #${data.num_servicio}`, 'success');
      setFormData({
        nro_servicio: '',
        fecha: new Date().toISOString().split('T')[0],
        hora_salida: '',
        hora_regreso: '',
        ubicacion: '',
        descripcion: '',
        detalles: { subtipo_servicio: '', unidad_id: '', funcionarios_ids: [], voluntarios: '' }
      });
    } catch (error) {
      showAlert('Error de conexión con el servidor.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const SERVICIOS_TIPOS = [
    { id: 'SERVICIO DE AGUA / CISTERNA', label: 'Servicio de Agua / Cisterna', icon: <Droplets className="w-5 h-5" /> },
    { id: 'PREVENCIÓN / APOYO', label: 'Prevención / Apoyo', icon: <Shield className="w-5 h-5" /> },
    { id: 'OTRO SERVICIO ESPECIAL', label: 'Otro Servicio Especial', icon: <HelpCircle className="w-5 h-5" /> }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white rounded-2xl p-8 text-slate-900 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-black flex items-center uppercase tracking-tight">
              <Briefcase className="mr-3 w-7 h-7 text-indigo-600" /> 
              Servicios Varios
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Registro de Apoyo Institucional y Servicios Especiales
            </p>
          </div>
          <div className="bg-indigo-50 px-6 py-3 rounded-2xl border border-indigo-100">
             <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Módulo Operativo</p>
             <p className="text-xl font-black text-indigo-700">GENERAL SERVICES</p>
          </div>
        </div>
        <Briefcase className="absolute -right-10 -bottom-10 w-64 h-64 text-indigo-100 opacity-20" />
      </div>

      {isGuardiaCerrada && (
        <div className="bg-amber-50 border-2 border-amber-100 p-6 rounded-3xl flex items-center gap-4 shadow-sm animate-pulse">
          <div className="bg-amber-100 p-3 rounded-2xl">
            <Shield className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <p className="text-amber-900 font-black uppercase text-xs tracking-tight">Sistema en Modo Lectura</p>
            <p className="text-amber-600 font-bold text-[10px] uppercase tracking-widest mt-1">La guardia ha sido cerrada. No se pueden procesar nuevos reportes de servicios hasta que se abra el nuevo mando.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 pb-20">
        {/* Selector de Tipo de Servicio */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Seleccione el Tipo de Servicio</p>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SERVICIOS_TIPOS.map(tipo => (
                <button
                  key={tipo.id}
                  type="button"
                  onClick={() => !isGuardiaCerrada && setFormData({...formData, detalles: {...formData.detalles, subtipo_servicio: tipo.id}})}
                  disabled={isGuardiaCerrada}
                  className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all gap-3 ${
                    formData.detalles.subtipo_servicio === tipo.id 
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' 
                    : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-indigo-300'
                  }`}
                >
                  {tipo.icon}
                  <span className="text-[10px] font-black uppercase tracking-widest text-center">{tipo.label}</span>
                </button>
              ))}
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Ubicación del Servicio</label>
                  <div className="relative">
                     <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                     <input type="text" name="ubicacion" value={formData.ubicacion} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-indigo-500 outline-none font-bold text-sm transition-all" placeholder="Dirección o punto de referencia..." />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Número de Servicio</label>
                  <input 
                    type="text" 
                    name="nro_servicio" 
                    value={formData.nro_servicio} 
                    onChange={handleChange} 
                    disabled={isGuardiaCerrada} 
                    placeholder="Ej: 2026-001"
                    className="w-full p-4 bg-slate-900 text-white rounded-2xl outline-none font-black text-sm tracking-widest transition-all focus:ring-4 focus:ring-indigo-500/20" 
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1 flex items-center gap-2">
                    <Truck className="w-3 h-3 text-indigo-500" /> Unidad Asignada
                  </label>
                  <select name="unidad_id" value={formData.detalles.unidad_id} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-indigo-500 outline-none font-black text-[10px] uppercase tracking-widest transition-all">
                    <option value="">Seleccione vehículo...</option>
                    {unidades.map(u => (
                      <option key={u.id} value={u.id}>{u.tipo} — {u.placa}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100">
                 <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center">
                    <Clock className="mr-2 w-4 h-4 text-indigo-500" /> Cronometría Operativa
                 </h3>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Fecha</p>
                      <input type="date" name="fecha" value={formData.fecha} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-xs outline-none focus:border-indigo-500" />
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Hora Salida</p>
                      <input type="time" name="hora_salida" value={formData.hora_salida} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-xs outline-none focus:border-indigo-500" />
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Hora Regreso</p>
                      <input type="time" name="hora_regreso" value={formData.hora_regreso} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-xs outline-none focus:border-indigo-500" />
                    </div>
                 </div>
              </div>

              <div className="space-y-4">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Detalle del Servicio</label>
                 <textarea name="descripcion" value={formData.descripcion} onChange={handleChange} rows="6" required disabled={isGuardiaCerrada} className="w-full p-6 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-indigo-500 outline-none font-medium text-sm leading-relaxed transition-all resize-none" placeholder="Escriba aquí los pormenores del servicio realizado..."></textarea>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-8">
            {/* Funcionarios */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-6">
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <Users className="w-4 h-4 mr-2 text-indigo-500" /> Tripulación (Efectivos)
               </h3>
               <div className="border-2 border-slate-100 rounded-2xl p-4 max-h-64 overflow-y-auto space-y-2">
                 {funcionarios.map(f => (
                   <label key={f.cedula} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border ${
                     formData.detalles.funcionarios_ids.includes(f.cedula) 
                     ? 'bg-indigo-50 border-indigo-200' 
                     : 'hover:bg-slate-50 border-transparent'
                   }`}>
                     <input 
                       type="checkbox" 
                       checked={formData.detalles.funcionarios_ids.includes(f.cedula)}
                       onChange={() => !isGuardiaCerrada && toggleFuncionario(f.cedula)}
                       disabled={isGuardiaCerrada}
                       className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                     />
                     <div>
                       <p className="text-xs font-black text-slate-800 uppercase">{f.rango}</p>
                       <p className="text-[10px] font-bold text-slate-500">{f.nombre} {f.apellido}</p>
                     </div>
                   </label>
                 ))}
               </div>
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-center italic">
                 {formData.detalles.funcionarios_ids.length} Funcionarios seleccionados
               </p>
            </div>

            {/* Grupos Voluntarios */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-6">
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <HelpCircle className="w-4 h-4 mr-2 text-indigo-500" /> Grupos Voluntarios
               </h3>
               <textarea 
                 name="voluntarios" 
                 value={formData.detalles.voluntarios} 
                 onChange={handleChange} 
                 disabled={isGuardiaCerrada}
                 className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-xs outline-none focus:border-indigo-500 h-24 resize-none" 
                 placeholder="Nombre de grupos o personal voluntario de apoyo..."
               />
            </div>

            <div className="bg-indigo-50 p-8 rounded-2xl border-2 border-dashed border-indigo-200 flex flex-col items-center justify-center text-center space-y-4">
               <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-sm text-indigo-500">
                  <Briefcase className="w-8 h-8" />
               </div>
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-loose italic">
                  Este registro generará automáticamente un correlativo oficial en el Libro de Novedades.
               </p>
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-50">
           <div className="bg-slate-900/90 backdrop-blur-2xl p-4 rounded-[32px] shadow-2xl border border-white/10 flex items-center justify-between gap-4">
              <div className="flex-1 px-4 text-left">
                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Estatus del Reporte</p>
                 <div className="flex items-center text-indigo-400 font-black text-[10px] uppercase">
                    <CheckCircle2 className="w-3 h-3 mr-2" /> Protocolo Verificado
                 </div>
              </div>
              <button type="submit" disabled={loading || isGuardiaCerrada} className="bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-10 rounded-[24px] transition-all flex items-center gap-3 shadow-xl active:scale-95 disabled:opacity-50">
                 {loading ? 'Procesando...' : (isGuardiaCerrada ? 'Sistema Bloqueado' : <><Save className="w-5 h-5" /> Certificar Servicio</>)}
              </button>
           </div>
        </div>
      </form>
    </div>
  );
};

export default PlanillaServiciosVarios;
