import React, { useState } from 'react';
import { Shield, LifeBuoy, Mountain, Droplets, HelpCircle, Save, Clock, MapPin, Users, Hammer, CheckCircle2 } from 'lucide-react';
import { useUI } from '../context/UIContext';

const PlanillaRescateOtros = ({ mandoEstado }) => {
  const isGuardiaCerrada = mandoEstado?.estatus_mando === 'Cerrado';
  const { showAlert } = useUI();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nro_servicio: '',
    fecha: new Date().toISOString().split('T')[0],
    hora_salida: '',
    hora_regreso: '',
    ubicacion: '',
    descripcion: '',
    detalles: {
      subtipo_servicio: '',
      equipos_usados: '',
      personas_involucradas: ''
    }
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (['subtipo_servicio', 'equipos_usados', 'personas_involucradas'].includes(name)) {
      setFormData({
        ...formData,
        detalles: { ...formData.detalles, [name]: value }
      });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      ...formData,
      usuario_cedula: JSON.parse(localStorage.getItem('usuario'))?.cedula
    };

    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/rescate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Error al guardar el registro');

      const data = await response.json();
      showAlert(`¡Registro guardado exitosamente! Servicio #${data.num_servicio}`, 'success');
      setFormData({
        nro_servicio: '',
        fecha: new Date().toISOString().split('T')[0], 
        hora_salida: '', 
        hora_regreso: '', 
        ubicacion: '', 
        descripcion: '', 
        detalles: { subtipo_servicio: '', equipos_usados: '', personas_involucradas: '' }
      });
    } catch (error) {
      showAlert('Error de conexión con el servidor.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white rounded-2xl p-8 text-slate-900 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-black flex items-center uppercase tracking-tight">
              <LifeBuoy className="mr-3 w-7 h-7 text-amber-600" /> 
              Rescate y Servicios Especiales
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Registro Técnico de Operaciones de Salvamento y Apoyo
            </p>
          </div>
          <div className="bg-amber-50 px-6 py-3 rounded-2xl border border-amber-100">
             <p className="text-[10px] font-black uppercase tracking-widest text-amber-600">Tipo de Misión</p>
             <p className="text-xl font-black text-amber-700">SAR / SPECIAL OPS</p>
          </div>
        </div>
        <Mountain className="absolute -right-10 -bottom-10 w-64 h-64 text-amber-100 opacity-20" />
      </div>

      {isGuardiaCerrada && (
        <div className="bg-amber-50 border-2 border-amber-100 p-6 rounded-3xl flex items-center gap-4 shadow-sm animate-pulse">
          <div className="bg-amber-100 p-3 rounded-2xl">
            <Shield className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <p className="text-amber-900 font-black uppercase text-xs tracking-tight">Sistema en Modo Lectura</p>
            <p className="text-amber-600 font-bold text-[10px] uppercase tracking-widest mt-1">La guardia ha sido cerrada. Se requiere apertura de mando para nuevos registros operativos.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Lugar del Incidente</label>
                  <div className="relative">
                     <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                     <input type="text" name="ubicacion" value={formData.ubicacion} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-amber-500 outline-none font-bold text-sm transition-all" placeholder="Referencia geográfica..." />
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
                     className="w-full p-4 bg-slate-900 text-white rounded-2xl outline-none font-black text-sm tracking-widest transition-all focus:ring-4 focus:ring-amber-500/20" 
                   />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Categoría de Servicio</label>
                  <div className="relative">
                     <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                     <select name="subtipo_servicio" value={formData.detalles.subtipo_servicio} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-amber-500 outline-none font-black text-[10px] uppercase tracking-widest transition-all">
                        <option value="">Seleccionar...</option>
                        <option value="Rescate Vehicular">Rescate Vehicular</option>
                        <option value="Rescate Alta Montaña">Rescate Alta Montaña</option>
                        <option value="Servicio de Agua">Servicio de Agua / Cisterna</option>
                        <option value="Prevención / Apoyo Institucional">Prevención / Apoyo</option>
                        <option value="Otro">Otro Servicio Especial</option>
                     </select>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100">
                 <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center">
                    <Clock className="mr-2 w-4 h-4 text-amber-500" /> Cronometría Operativa
                 </h3>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Fecha</p>
                      <input type="date" name="fecha" value={formData.fecha} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-xs outline-none focus:border-amber-500" />
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Hora Salida</p>
                      <input type="time" name="hora_salida" value={formData.hora_salida} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-xs outline-none focus:border-amber-500" />
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Hora Regreso</p>
                      <input type="time" name="hora_regreso" value={formData.hora_regreso} onChange={handleChange} required disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-xs outline-none focus:border-amber-500" />
                    </div>
                 </div>
              </div>

              <div className="space-y-4">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Relato de las Operaciones</label>
                 <textarea name="descripcion" value={formData.descripcion} onChange={handleChange} disabled={isGuardiaCerrada} rows="6" className="w-full p-6 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-amber-500 outline-none font-medium text-sm leading-relaxed transition-all resize-none" placeholder="Describa el despliegue, maniobras y resultados..."></textarea>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-8">
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <Users className="w-4 h-4 mr-2 text-amber-500" /> Personal e Impacto
               </h3>
               <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase block mb-3 ml-1">Personas Involucradas</label>
                  <input type="number" name="personas_involucradas" value={formData.detalles.personas_involucradas} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-slate-800 outline-none focus:border-amber-500 text-center" placeholder="0" />
               </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-6">
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                  <Hammer className="w-4 h-4 mr-2 text-amber-500" /> Equipamiento Técnico
               </h3>
               <div className="space-y-4">
                  <label className="text-[9px] font-black text-slate-400 uppercase block mb-1 ml-1">Equipos Utilizados</label>
                  <textarea name="equipos_usados" value={formData.detalles.equipos_usados} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-sm outline-none focus:border-amber-500 h-32 resize-none" placeholder="Ej: Cuerdas, Mosquetones, Quijada de Vida..."></textarea>
               </div>
            </div>

            <div className="bg-slate-50 p-8 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center space-y-4">
               <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-sm">
                  <Droplets className="w-8 h-8 text-blue-400" />
               </div>
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-loose">
                  Recuerde certificar el uso de consumibles hídricos si aplica.
               </p>
            </div>
          </div>
        </div>

        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-50">
           <div className="bg-slate-900/90 backdrop-blur-2xl p-4 rounded-[32px] shadow-2xl border border-white/10 flex items-center justify-between gap-4">
              <div className="flex-1 px-4 text-left">
                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Estatus del Formulario</p>
                 <div className="flex items-center text-amber-400 font-black text-[10px] uppercase">
                    <CheckCircle2 className="w-3 h-3 mr-2" /> Datos Completos
                 </div>
              </div>
              <button type="submit" disabled={loading || isGuardiaCerrada} className="bg-amber-600 hover:bg-amber-500 text-white font-black py-4 px-10 rounded-[24px] transition-all flex items-center gap-3 shadow-xl active:scale-95 disabled:opacity-50">
                 {loading ? 'Sincronizando...' : (isGuardiaCerrada ? 'Sistema Bloqueado' : <><Save className="w-5 h-5" /> Guardar Informe</>)}
              </button>
           </div>
        </div>
      </form>
    </div>
  );
};

export default PlanillaRescateOtros;
