import React, { useState, useEffect } from 'react';
import { Heart, Activity, Thermometer, Eye, Shield, Save, Clock, MapPin, User, CheckCircle2, AlertCircle, ClipboardList, Ambulance } from 'lucide-react';
import { useUI } from '../context/UIContext';

const PlanillaPrehospitalaria = ({ mandoEstado }) => {
  const isGuardiaCerrada = mandoEstado?.estatus_mando === 'Cerrado';
  const { showAlert } = useUI();
  const [loading, setLoading] = useState(false);
  const [unidades, setUnidades] = useState([]);
  const initialFormData = {
    fecha: new Date().toISOString().split('T')[0],
    nro_servicio: '',
    hora_salida: '',
    hora_regreso: '',
    ubicacion: '',
    descripcion: '',
    detalles: {
      paciente_nombre: '',
      paciente_cedula: '',
      paciente_edad: '',
      paciente_sexo: '',
      signos_pulso: '',
      signos_resp: '',
      signos_pa: '',
      glasgow_ocular: 0,
      glasgow_verbal: 0,
      glasgow_motora: 0,
      glasgow_total: 0,
      pupilas_izq_reaccion: '',
      pupilas_izq_dilatacion: '',
      pupilas_der_reaccion: '',
      pupilas_der_dilatacion: '',
      trauma_cabeza: false,
      trauma_torax: false,
      trauma_abdomen: false,
      trauma_extremidades: false,
      lesiones: [],
      tratamientos: [],
      oxigeno_lpm: '',
      otros_tratamiento: '',
      transporte_tipo: '',
      estado_entrega: '',
      hora_entrega_diag: '',
      recibido_por: '',
      responsable1_nombre: '',
      responsable1_doc: '',
      responsable2_nombre: '',
      responsable2_doc: '',
      unidad_id: '',
      hospital_receptor: '',
      hora_entrega: '',
      recibe_nombre: ''
    }
  };

  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    fetchUnidades();
  }, []);

  const fetchUnidades = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/unidades`);
      const data = await res.json();
      setUnidades(data.filter(u => u.estatus === 'Operativa'));
    } catch (e) { console.error(e); }
  };

  // Calcular Glasgow automáticamente
  useEffect(() => {
    const total =
      Number(formData.detalles.glasgow_ocular) +
      Number(formData.detalles.glasgow_verbal) +
      Number(formData.detalles.glasgow_motora);

    if (total !== formData.detalles.glasgow_total) {
      setFormData(prev => ({
        ...prev,
        detalles: { ...prev.detalles, glasgow_total: total }
      }));
    }
  }, [formData.detalles.glasgow_ocular, formData.detalles.glasgow_verbal, formData.detalles.glasgow_motora]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const isDetalle = name in formData.detalles;

    if (isDetalle) {
      setFormData({
        ...formData,
        detalles: { ...formData.detalles, [name]: type === 'checkbox' ? checked : value }
      });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { paciente_nombre, paciente_cedula } = formData.detalles;
    if (!paciente_nombre || !paciente_cedula) {
      setLoading(false);
      return showAlert('El Nombre y la Cédula del paciente son obligatorios', 'error');
    }

    if (!formData.ubicacion) {
      setLoading(false);
      return showAlert('La ubicación del servicio es obligatoria', 'error');
    }

    const payload = {
      ...formData,
      usuario_cedula: JSON.parse(localStorage.getItem('usuario'))?.cedula
    };

    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/prehospitalaria`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al guardar el registro');
      }

      showAlert(`¡Registro #${data.num_servicio} guardado! El formulario ha sido limpiado.`, 'success');
      setFormData({ ...initialFormData, fecha: new Date().toISOString().split('T')[0] });
    } catch (error) {
      console.error(error);
      showAlert(error.message || 'Error de conexión con el servidor.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleLesion = (id) => {
    const prev = formData.detalles.lesiones;
    const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
    setFormData(p => ({ ...p, detalles: { ...p.detalles, lesiones: next } }));
  };

  const toggleTratamiento = (id) => {
    const prev = formData.detalles.tratamientos;
    const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
    setFormData(p => ({ ...p, detalles: { ...p.detalles, tratamientos: next } }));
  };

  const LESIONES = [
    { id: 'TEC', label: 'TEC' },
    { id: 'FRACTURA_ABIERTA', label: 'Fractura Abierta' },
    { id: 'POSIBLE_FRACTURA', label: 'Posible Fractura' },
    { id: 'LUXACION', label: 'Luxación' },
    { id: 'ESGUINSE', label: 'Esguinse' },
    { id: 'CONTUSION', label: 'Contusión' },
    { id: 'HEMORRAGIA', label: 'Hemorragia' },
    { id: 'AVULSION', label: 'Avulsión' },
    { id: 'ESCALPE', label: 'Escalpe' },
    { id: 'LACERACION', label: 'Laceración' },
    { id: 'ABRASION', label: 'Abrasión' },
    { id: 'TRAUMA', label: 'Trauma' },
    { id: 'HEMOTORAX', label: 'Hemotórax Máximo' },
    { id: 'APLASTAMIENTO', label: 'Aplastamiento' },
    { id: 'AMPUTACION', label: 'Amputación' },
    { id: 'PUNCION', label: 'Punción' },
    { id: 'MORDEDURA', label: 'Mordedura' },
    { id: 'PICADURA', label: 'Picadura' },
    { id: 'CUERPO_EXTRANO', label: 'Cuerpo Extraño' },
    { id: 'QUEMADURA', label: 'Quemadura' },
    { id: 'DOLOR', label: 'Dolor' },
    { id: 'ERITEMA', label: 'Eritema' },
    { id: 'EDEMA', label: 'Edema' },
    { id: 'HEMATOMA', label: 'Hematoma' },
    { id: 'TORAX_INESTABLE', label: 'Tórax Inestable' },
    { id: 'ABDOMEN_CERRADO', label: 'T. Abdomen Cerrado' },
  ];

  const TRATAMIENTOS = [
    { id: 'COLLAR_CERVICAL', label: 'Collar Cervical' },
    { id: 'INMOVILIZACION', label: 'Inmovilización' },
    { id: 'SUCCION', label: 'Succión Secreciones' },
    { id: 'HEMOSTASIS', label: 'Hemostasis (C.H)' },
    { id: 'RCP', label: 'R.C.P. (C.A.V.D.)' },
    { id: 'OTROS', label: 'Otros' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white rounded-2xl p-8 text-slate-900 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-black flex items-center uppercase tracking-tight">
              <Heart className="mr-3 w-7 h-7 text-rose-600" /> 
              Atención Prehospitalaria
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Registro Médico de Emergencias y Soporte Vital
            </p>
          </div>
          <div className="bg-rose-50 px-6 py-3 rounded-2xl border border-rose-100">
             <p className="text-[10px] font-black uppercase tracking-widest text-rose-400">Protocolo de Atención</p>
             <p className="text-xl font-black text-rose-700">APH-LEVEL-1</p>
          </div>
        </div>
        <Activity className="absolute -right-10 -bottom-10 w-64 h-64 text-rose-100 opacity-20" />
      </div>

      {isGuardiaCerrada && (
        <div className="bg-amber-50 border-2 border-amber-100 p-6 rounded-3xl flex items-center gap-4 shadow-sm animate-pulse">
          <div className="bg-amber-100 p-3 rounded-2xl">
            <Shield className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <p className="text-amber-900 font-black uppercase text-xs tracking-tight">Sistema en Modo Lectura</p>
            <p className="text-amber-600 font-bold text-[10px] uppercase tracking-widest mt-1">La guardia ha sido cerrada. No se pueden procesar nuevos registros de A.P.H. hasta la apertura de un nuevo mando.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Patient Data */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-8">
              <div className="flex items-center space-x-4 mb-2">
                 <div className="p-3 bg-rose-50 rounded-2xl"><User className="w-6 h-6 text-rose-500" /></div>
                 <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Identificación del Paciente</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Nombre Completo</label>
                  <input type="text" name="paciente_nombre" value={formData.detalles.paciente_nombre} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-rose-500 outline-none font-bold text-sm transition-all" placeholder="Nombre y Apellido" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Cédula / Documento</label>
                  <input type="text" name="paciente_cedula" value={formData.detalles.paciente_cedula} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-rose-500 outline-none font-bold text-sm transition-all" placeholder="V-00.000.000" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Edad</label>
                    <input type="number" name="paciente_edad" value={formData.detalles.paciente_edad} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-rose-500 outline-none font-bold text-sm transition-all" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Sexo</label>
                    <select name="paciente_sexo" value={formData.detalles.paciente_sexo} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-rose-500 outline-none font-black text-[10px] uppercase tracking-widest transition-all">
                      <option value="">...</option>
                      <option value="M">Masc</option>
                      <option value="F">Fem</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* ── DATOS DEL SERVICIO ── */}
              <div className="bg-slate-50 rounded-3xl border border-slate-100 p-6 space-y-4">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center">
                  <MapPin className="mr-2 w-4 h-4 text-rose-500" /> Datos del Servicio
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Nro. Servicio</label>
                    <input type="text" value={formData.nro_servicio}
                      onChange={e => setFormData({...formData, nro_servicio: e.target.value})}
                      disabled={isGuardiaCerrada}
                      placeholder="Ej: 2026-001"
                      className="w-full p-4 bg-white border-2 border-transparent rounded-2xl focus:border-rose-500 outline-none font-bold text-sm transition-all shadow-sm" />
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Fecha del Servicio</label>
                    <input type="date" name="fecha" value={formData.fecha}
                      onChange={e => setFormData({...formData, fecha: e.target.value})}
                      disabled={isGuardiaCerrada}
                      className="w-full p-4 bg-white border-2 border-transparent rounded-2xl focus:border-rose-500 outline-none font-bold text-sm transition-all shadow-sm" />
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Ubicación / Dirección <span className="text-rose-500">*</span></label>
                    <input type="text" name="ubicacion" value={formData.ubicacion}
                      onChange={e => setFormData({...formData, ubicacion: e.target.value})}
                      disabled={isGuardiaCerrada}
                      placeholder="Ej: Calle Principal, Sector Los Naranjos..."
                      className="w-full p-4 bg-white border-2 border-transparent rounded-2xl focus:border-rose-500 outline-none font-bold text-sm transition-all shadow-sm" />
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Hora de Salida</label>
                    <input type="time" name="hora_salida" value={formData.hora_salida}
                      onChange={e => setFormData({...formData, hora_salida: e.target.value})}
                      disabled={isGuardiaCerrada}
                      className="w-full p-4 bg-white border-2 border-transparent rounded-2xl focus:border-rose-500 outline-none font-bold text-sm transition-all shadow-sm" />
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Hora de Regreso</label>
                    <input type="time" name="hora_regreso" value={formData.hora_regreso}
                      onChange={e => setFormData({...formData, hora_regreso: e.target.value})}
                      disabled={isGuardiaCerrada}
                      className="w-full p-4 bg-white border-2 border-transparent rounded-2xl focus:border-rose-500 outline-none font-bold text-sm transition-all shadow-sm" />
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center">
                  <Activity className="mr-2 w-4 h-4 text-rose-500" /> Evaluación de Signos Vitales
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Pulso (lpm)</p>
                    <input type="text" name="signos_pulso" value={formData.detalles.signos_pulso} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-sm outline-none focus:border-rose-500 text-center" placeholder="-- bpm" />
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">Respiración (rpm)</p>
                    <input type="text" name="signos_resp" value={formData.detalles.signos_resp} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-sm outline-none focus:border-rose-500 text-center" placeholder="-- rpm" />
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-slate-400 uppercase mb-2 ml-1">P. Arterial (mmHg)</p>
                    <input type="text" name="signos_pa" value={formData.detalles.signos_pa} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-white border border-slate-100 rounded-2xl font-black text-sm outline-none focus:border-rose-500 text-center" placeholder="120/80" />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1 flex items-center">
                    <Thermometer className="w-3 h-3 mr-2 text-rose-500" /> Diagnóstico y Observaciones
                 </label>
                 <textarea name="descripcion" value={formData.descripcion} onChange={handleChange} disabled={isGuardiaCerrada} rows="5" className="w-full p-6 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-rose-500 outline-none font-medium text-sm leading-relaxed transition-all resize-none" placeholder="Describa el cuadro clínico y atenciones realizadas..."></textarea>
              </div>
            </div>
          </div>

          {/* Clinical Scales & Sidebar */}
          <div className="lg:col-span-4 space-y-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
               <div className="flex justify-between items-center mb-8">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Escala de Glasgow</h3>
                  <div className="bg-rose-600 px-4 py-2 rounded-2xl font-black text-xl shadow-lg shadow-rose-100 text-white animate-pulse">
                     {formData.detalles.glasgow_total}/15
                  </div>
               </div>
               <div className="space-y-6">
                  {['ocular', 'verbal', 'motora'].map(scale => (
                    <div key={scale}>
                       <label className="text-[8px] font-black uppercase tracking-widest text-slate-500 mb-2 block">{scale} response</label>
                       <select name={`glasgow_${scale}`} value={formData.detalles[`glasgow_${scale}`]} onChange={handleChange} disabled={isGuardiaCerrada} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-[10px] uppercase tracking-widest outline-none focus:bg-white focus:border-rose-500 transition-all">
                          <option value="0">Seleccionar...</option>
                          {scale === 'ocular' && <><option value="4">4-Espontánea</option><option value="3">3-Voz</option><option value="2">2-Dolor</option><option value="1">1-Ninguna</option></>}
                          {scale === 'verbal' && <><option value="5">5-Orientado</option><option value="4">4-Confuso</option><option value="3">3-Inapropiado</option><option value="2">2-Ininteligible</option><option value="1">1-Ninguna</option></>}
                          {scale === 'motora' && <><option value="6">6-Obedece</option><option value="5">5-Localiza</option><option value="4">4-Retira</option><option value="3">3-Flexión</option><option value="2">2-Extensión</option><option value="1">1-Ninguna</option></>}
                       </select>
                    </div>
                  ))}
               </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-6">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center">
                 <Eye className="w-4 h-4 mr-2 text-rose-500" /> Evaluación Pupilar
              </h3>
              {['izq', 'der'].map(ojo => (
                <div key={ojo} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                   <p className="text-[9px] font-black uppercase mb-3 text-slate-500">Ojo {ojo === 'izq' ? 'Izquierdo' : 'Derecho'}</p>
                   <div className="grid grid-cols-2 gap-2">
                      <select name={`pupilas_${ojo}_reaccion`} value={formData.detalles[`pupilas_${ojo}_reaccion`]} onChange={handleChange} disabled={isGuardiaCerrada} className="bg-white p-2 rounded-xl text-[9px] font-black uppercase tracking-widest outline-none border border-slate-100">
                         <option value="">Reacción</option><option value="Normal">Normal</option><option value="Lenta">Lenta</option><option value="Arreactiva">Arreactiva</option>
                      </select>
                      <select name={`pupilas_${ojo}_dilatacion`} value={formData.detalles[`pupilas_${ojo}_dilatacion`]} onChange={handleChange} disabled={isGuardiaCerrada} className="bg-white p-2 rounded-xl text-[9px] font-black uppercase tracking-widest outline-none border border-slate-100">
                         <option value="">Dilatación</option><option value="Normal">Normal</option><option value="Miosis">Miosis</option><option value="Midriasis">Midriasis</option>
                      </select>
                   </div>
                </div>
              ))}
            </div>


          </div>
        </div>

        {/* ═══════════════════════════════════════════════════
             SECCIÓN: LOCALIZACIÓN TRAUMA · LESIONES · TRATAMIENTO
        ═══════════════════════════════════════════════════ */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {/* Header de sección */}
          <div className="bg-slate-900 px-8 py-4 flex items-center gap-3">
            <ClipboardList className="w-5 h-5 text-rose-400" />
            <h2 className="font-black text-white text-[10px] uppercase tracking-[0.3em]">
              Localización del Trauma · Lesiones · Tratamiento
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">

            {/* ── Diagrama Corporal ── */}
            <div className="p-8 flex flex-col items-center">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Localización del Trauma</p>
              <div className="flex gap-8 justify-center">
                {/* Vista ADELANTE */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Adelante</span>
                  <svg viewBox="0 0 80 180" width="90" className="fill-slate-100 stroke-slate-400" strokeWidth="1">
                    {/* Cabeza */}
                    <ellipse cx="40" cy="18" rx="13" ry="16"
                      className={`cursor-pointer transition-colors ${formData.detalles.trauma_cabeza ? 'fill-rose-200 stroke-rose-500' : 'fill-slate-100 stroke-slate-400'}`}
                      onClick={() => !isGuardiaCerrada && handleChange({target:{name:'trauma_cabeza', checked:!formData.detalles.trauma_cabeza, type:'checkbox'}})} />
                    {/* Cuello */}
                    <rect x="34" y="33" width="12" height="8" rx="3"
                      className="fill-slate-100 stroke-slate-400" />
                    {/* Tórax */}
                    <rect x="22" y="41" width="36" height="50" rx="6"
                      className={`cursor-pointer transition-colors ${formData.detalles.trauma_torax ? 'fill-rose-200 stroke-rose-500' : 'fill-slate-100 stroke-slate-400'}`}
                      onClick={() => !isGuardiaCerrada && handleChange({target:{name:'trauma_torax', checked:!formData.detalles.trauma_torax, type:'checkbox'}})} />
                    {/* Abdomen */}
                    <rect x="24" y="91" width="32" height="35" rx="4"
                      className={`cursor-pointer transition-colors ${formData.detalles.trauma_abdomen ? 'fill-rose-200 stroke-rose-500' : 'fill-slate-100 stroke-slate-400'}`}
                      onClick={() => !isGuardiaCerrada && handleChange({target:{name:'trauma_abdomen', checked:!formData.detalles.trauma_abdomen, type:'checkbox'}})} />
                    {/* Brazo izq */}
                    <rect x="6" y="43" width="14" height="45" rx="5"
                      className={`cursor-pointer transition-colors ${formData.detalles.trauma_extremidades ? 'fill-rose-200 stroke-rose-500' : 'fill-slate-100 stroke-slate-400'}`}
                      onClick={() => !isGuardiaCerrada && handleChange({target:{name:'trauma_extremidades', checked:!formData.detalles.trauma_extremidades, type:'checkbox'}})} />
                    {/* Brazo der */}
                    <rect x="60" y="43" width="14" height="45" rx="5"
                      className={`cursor-pointer transition-colors ${formData.detalles.trauma_extremidades ? 'fill-rose-200 stroke-rose-500' : 'fill-slate-100 stroke-slate-400'}`}
                      onClick={() => !isGuardiaCerrada && handleChange({target:{name:'trauma_extremidades', checked:!formData.detalles.trauma_extremidades, type:'checkbox'}})} />
                    {/* Pierna izq */}
                    <rect x="24" y="127" width="14" height="45" rx="5"
                      className={`cursor-pointer transition-colors ${formData.detalles.trauma_extremidades ? 'fill-rose-200 stroke-rose-500' : 'fill-slate-100 stroke-slate-400'}`}
                      onClick={() => !isGuardiaCerrada && handleChange({target:{name:'trauma_extremidades', checked:!formData.detalles.trauma_extremidades, type:'checkbox'}})} />
                    {/* Pierna der */}
                    <rect x="42" y="127" width="14" height="45" rx="5"
                      className={`cursor-pointer transition-colors ${formData.detalles.trauma_extremidades ? 'fill-rose-200 stroke-rose-500' : 'fill-slate-100 stroke-slate-400'}`}
                      onClick={() => !isGuardiaCerrada && handleChange({target:{name:'trauma_extremidades', checked:!formData.detalles.trauma_extremidades, type:'checkbox'}})} />
                  </svg>
                </div>
                {/* Vista ATRÁS */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Atrás</span>
                  <svg viewBox="0 0 80 180" width="90" className="fill-slate-100 stroke-slate-400" strokeWidth="1">
                    <ellipse cx="40" cy="18" rx="13" ry="16" className="fill-slate-100 stroke-slate-400" />
                    <rect x="34" y="33" width="12" height="8" rx="3" className="fill-slate-100 stroke-slate-400" />
                    <rect x="22" y="41" width="36" height="50" rx="6" className="fill-slate-100 stroke-slate-400" />
                    <rect x="24" y="91" width="32" height="35" rx="4" className="fill-slate-100 stroke-slate-400" />
                    <rect x="6" y="43" width="14" height="45" rx="5" className="fill-slate-100 stroke-slate-400" />
                    <rect x="60" y="43" width="14" height="45" rx="5" className="fill-slate-100 stroke-slate-400" />
                    <rect x="24" y="127" width="14" height="45" rx="5" className="fill-slate-100 stroke-slate-400" />
                    <rect x="42" y="127" width="14" height="45" rx="5" className="fill-slate-100 stroke-slate-400" />
                  </svg>
                </div>
              </div>
              {/* Leyenda quick */}
              <div className="mt-6 w-full space-y-1.5">
                {[
                  { key: 'trauma_cabeza',       label: 'Cabeza' },
                  { key: 'trauma_torax',        label: 'Tórax' },
                  { key: 'trauma_abdomen',      label: 'Abdomen' },
                  { key: 'trauma_extremidades', label: 'Extremidades' },
                ].map(({ key, label }) => (
                  <button type="button" key={key}
                    onClick={() => !isGuardiaCerrada && handleChange({target:{name: key, checked: !formData.detalles[key], type:'checkbox'}})}
                    disabled={isGuardiaCerrada}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all ${formData.detalles[key] ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                    {label}
                    <div className={`w-4 h-4 rounded-full border-2 transition-all ${formData.detalles[key] ? 'bg-rose-500 border-rose-500' : 'border-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>

            {/* ── Localización de Lesiones ── */}
            <div className="p-8">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-5">Localización de las Lesiones</p>
              <div className="grid grid-cols-2 gap-1.5">
                {LESIONES.map((l, i) => {
                  const active = formData.detalles.lesiones.includes(l.id);
                  return (
                    <button type="button" key={l.id}
                      onClick={() => !isGuardiaCerrada && toggleLesion(l.id)}
                      disabled={isGuardiaCerrada}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-[9px] font-black uppercase tracking-tight transition-all text-left ${active ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-300'}`}>
                      <div className={`w-3.5 h-3.5 rounded flex-shrink-0 border-2 flex items-center justify-center transition-all ${active ? 'bg-rose-500 border-rose-500' : 'border-slate-300'}`}>
                        {active && <svg viewBox="0 0 10 10" className="w-2 h-2 fill-white"><path d="M1.5 5L4 7.5L8.5 2.5" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span className="leading-tight">{i + 1}. {l.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Tratamiento ── */}
            <div className="p-8 flex flex-col gap-6">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-5">Tratamiento</p>
                <div className="space-y-2">
                  {TRATAMIENTOS.map(t => {
                    const active = formData.detalles.tratamientos.includes(t.id);
                    return (
                      <button type="button" key={t.id}
                        onClick={() => !isGuardiaCerrada && toggleTratamiento(t.id)}
                        disabled={isGuardiaCerrada}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all text-left ${active ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-300'}`}>
                        <div className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all ${active ? 'bg-rose-500 border-rose-500' : 'border-slate-300'}`}>
                          {active && <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 fill-white"><path d="M1.5 5L4 7.5L8.5 2.5" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                        </div>
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Oxígeno LPM */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Oxígeno (L.P.M.)</label>
                <input type="text" name="oxigeno_lpm" value={formData.detalles.oxigeno_lpm}
                  onChange={handleChange} disabled={isGuardiaCerrada}
                  placeholder="Ej: 8"
                  className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-rose-500 outline-none font-black text-center text-sm transition-all" />
              </div>

              {/* Otros */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Otros Tratamientos</label>
                <textarea name="otros_tratamiento" value={formData.detalles.otros_tratamiento}
                  onChange={handleChange} disabled={isGuardiaCerrada} rows="3"
                  placeholder="Especifique..."
                  className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-rose-500 outline-none font-medium text-sm transition-all resize-none" />
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════
             SECCIÓN: DIAGNÓSTICO Y TRANSFERENCIA
        ═══════════════════════════════════════════════ */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-slate-900 px-8 py-4 flex items-center gap-3">
            <Ambulance className="w-5 h-5 text-rose-400" />
            <h2 className="font-black text-white text-[10px] uppercase tracking-[0.3em]">
              Diagnóstico y Transferencia del Paciente
            </h2>
          </div>

          <div className="p-8 space-y-6">
            {/* Fila 1: transporte + recibido por */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Paciente Transportado</label>
                <div className="flex gap-2">
                  {['Ambulancia', 'Particular'].map(opt => (
                    <button type="button" key={opt}
                      onClick={() => !isGuardiaCerrada && setFormData(p => ({...p, detalles:{...p.detalles, transporte_tipo: opt}}))}
                      disabled={isGuardiaCerrada}
                      className={`flex-1 py-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all ${formData.detalles.transporte_tipo === opt ? 'bg-slate-900 border-slate-900 text-white' : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-300'}`}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Estado en que se Entrega</label>
                <div className="flex gap-2">
                  {['Vivo', 'Muerto'].map(opt => (
                    <button type="button" key={opt}
                      onClick={() => !isGuardiaCerrada && setFormData(p => ({...p, detalles:{...p.detalles, estado_entrega: opt}}))}
                      disabled={isGuardiaCerrada}
                      className={`flex-1 py-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                        formData.detalles.estado_entrega === opt
                          ? opt === 'Vivo' ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-red-700 border-red-700 text-white'
                          : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-300'
                      }`}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Hora de Entrega</label>
                <input type="time" name="hora_entrega_diag" value={formData.detalles.hora_entrega_diag}
                  onChange={handleChange} disabled={isGuardiaCerrada}
                  className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-rose-500 outline-none font-black text-sm transition-all" />
              </div>
            </div>

            {/* Recibido por */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Recibido Por (Hospital / Centro)</label>
              <input type="text" name="recibido_por" value={formData.detalles.recibido_por}
                onChange={handleChange} disabled={isGuardiaCerrada}
                placeholder="Nombre del centro receptor o institución..."
                className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-rose-500 outline-none font-bold text-sm transition-all" />
            </div>

            {/* Responsables */}
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Responsables de la Atención</p>
              <div className="space-y-3">
                {[1, 2].map(n => (
                  <div key={n} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Nombre y Rango #{n}</label>
                      <input type="text"
                        name={`responsable${n}_nombre`}
                        value={formData.detalles[`responsable${n}_nombre`]}
                        onChange={handleChange} disabled={isGuardiaCerrada}
                        placeholder="Rango y Nombre..."
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:border-rose-400 font-bold text-xs transition-all" />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Firma / Sello</label>
                      <div className="w-full h-10 bg-white border border-dashed border-slate-300 rounded-xl flex items-center justify-center text-[9px] text-slate-300 font-black uppercase tracking-widest">
                        Firma
                      </div>
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Registro / Cédula</label>
                      <input type="text"
                        name={`responsable${n}_doc`}
                        value={formData.detalles[`responsable${n}_doc`]}
                        onChange={handleChange} disabled={isGuardiaCerrada}
                        placeholder="V-00.000.000"
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:border-rose-400 font-bold text-xs transition-all" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Selección de Vehículo */}
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                <Ambulance className="w-4 h-4 text-rose-500" /> Unidad / Vehículo Asignado
              </label>
              <select 
                name="unidad_id" 
                value={formData.detalles.unidad_id} 
                onChange={handleChange} disabled={isGuardiaCerrada}
                className="w-full p-4 bg-white border-2 border-transparent rounded-2xl focus:border-rose-500 outline-none font-black text-xs uppercase tracking-widest shadow-sm transition-all"
              >
                <option value="">Seleccione la unidad...</option>
                {unidades.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.tipo} — {u.placa} {u.cond_nombre ? `(Cond: ${u.cond_rango} ${u.cond_nombre})` : ''}
                  </option>
                ))}
              </select>
              {formData.detalles.unidad_id && (
                <div className="mt-4 p-4 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    </div>
                    <div>
                      <p className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Unidad Lista para el Servicio</p>
                      <p className="text-xs font-bold text-slate-700">Vehículo validado en el Parque Automotor</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Floating Action Bar */}
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-full max-w-xl px-4 z-50">
           <div className="bg-slate-900/90 backdrop-blur-2xl p-4 rounded-[32px] shadow-2xl border border-white/10 flex items-center justify-between gap-4">
              <div className="flex-1 px-4">
                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Estado de Firma</p>
                 <div className="flex items-center text-emerald-400 font-black text-[10px] uppercase">
                    <CheckCircle2 className="w-3 h-3 mr-2" /> Protocolo Validado
                 </div>
              </div>
              <button type="submit" disabled={loading || isGuardiaCerrada} className="bg-rose-600 hover:bg-rose-500 text-white font-black py-4 px-10 rounded-[24px] transition-all flex items-center gap-3 shadow-xl active:scale-95 disabled:opacity-50">
                 {loading ? 'Procesando...' : (isGuardiaCerrada ? 'Sistema Bloqueado' : <><Save className="w-5 h-5" /> Certificar Registro</>)}
              </button>
           </div>
        </div>
      </form>
    </div>
  );
};

export default PlanillaPrehospitalaria;
