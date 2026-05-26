import React, { useState, useEffect, useRef } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Book, Check, Download, Plus, Clock, Edit3, Save, X, Calendar, AlertTriangle, Users, ChevronDown } from 'lucide-react';
import { useUI } from '../context/UIContext';

// Importación del logo desde la carpeta assets
import logoInparques from '../assets/logo_inparques.png';

const RUTINAS = [
  { hora: '06:00', clasificacion: 'Rutina', descripcion: 'Se iza la Bandera Nacional. Personal recibe el servicio sin novedad.', isRed: true },
  { hora: '08:55', clasificacion: 'Rutina', descripcion: 'Se efectúa el cambio de guardia entre las secciones. Personal entrante recibe el servicio.', isRed: true },
  { hora: '12:00', clasificacion: 'Rutina', descripcion: 'Toque de Meridiano. Personal se dirige a consumir sus alimentos.', isRed: false },
  { hora: '18:00', clasificacion: 'Rutina', descripcion: 'Se efectúa el Arrío de la Bandera Nacional.', isRed: true },
  { hora: '21:00', clasificacion: 'Rutina', descripcion: 'Toque de Retreta. Personal de guardia nocturna asume el control del cuartel.', isRed: false }
];

const LibroNovedades = ({ user, mandoEstado }) => {
  const isGuardiaCerrada = mandoEstado?.estatus_mando === 'Cerrado';
  const { showAlert } = useUI();
  const [fechaSeleccionada, setFechaSeleccionada] = useState(new Date().toISOString().split('T')[0]);
  const [novedades, setNovedades] = useState([]);
  const [cuadroGuardia, setCuadroGuardia] = useState(null);
  
  const [showNuevaNovedad, setShowNuevaNovedad] = useState(false);
  const [nuevaHora, setNuevaHora] = useState('');
  const [nuevaClasificacion, setNuevaClasificacion] = useState('Incendio');
  const [nuevaDescripcion, setNuevaDescripcion] = useState('');
  
  const [unidades, setUnidades] = useState([]);
  const [selectedUnidadId, setSelectedUnidadId] = useState('');
  
  const [showCuadroGuardia, setShowCuadroGuardia] = useState(false);
  const [turnosGuardia, setTurnosGuardia] = useState([
    { turno: '21:00 - 23:00', responsables: [] },
    { turno: '23:00 - 01:00', responsables: [] },
    { turno: '01:00 - 03:00', responsables: [] },
    { turno: '03:00 - 05:00', responsables: [] },
    { turno: '05:00 - 06:00', responsables: [] },
  ]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [showPersonalDropdown, setShowPersonalDropdown] = useState(null);

  const pdfRef = useRef(null);
  const generatingRef = useRef(false);

  useEffect(() => {
    fetchNovedades(fechaSeleccionada);
    fetchUnidades();
    fetchFuncionarios();
  }, [fechaSeleccionada]);

  const fetchFuncionarios = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/funcionarios`);
      const data = await res.json();
      setFuncionarios(data.filter(f => f.estatus === 'Activo'));
    } catch (e) { console.error(e); }
  };

  const fetchUnidades = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/unidades`);
      const data = await res.json();
      setUnidades(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUnidadChange = (e) => {
    const unidadId = e.target.value;
    setSelectedUnidadId(unidadId);
    if (!unidadId) return;

    const u = unidades.find(un => un.id.toString() === unidadId);
    if (u) {
      let efectivosCount = 0;
      try {
        if (u.tripulacion_ids) efectivosCount = JSON.parse(u.tripulacion_ids).length;
      } catch (err) {}
      
      const volCount = u.voluntarios ? u.voluntarios.split(',').filter(v => v.trim() !== '').length : 0;
      const cmdte = u.cmdte_nombre ? `${u.cmdte_rango} ${u.cmdte_nombre} ${u.cmdte_apellido}` : 'Responsable Sin Asignar';
      
      const txt = `Unidad ${u.tipo} placas ${u.placa} despachada. Al mando del ${cmdte} con ${efectivosCount} efectivos y ${volCount} voluntarios.`;
      
      setNuevaDescripcion(prev => {
        if (prev) return `${txt}\n${prev}`;
        return txt;
      });
    }
  };

  const fetchNovedades = async (fecha) => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/novedades/${fecha}`);
      const data = await res.json();
      
      if (data.length === 0 && fecha === new Date().toISOString().split('T')[0] && !generatingRef.current) {
        generatingRef.current = true;
        await generarRutinasAutomaticas(fecha);
        generatingRef.current = false;
      } else {
        setNovedades(data);
      }

      const resGuardias = await fetch(`http://${window.location.hostname}:5000/api/guardias/${fecha}`);
      const dataGuardias = await resGuardias.json();
      if (dataGuardias) {
        setCuadroGuardia(dataGuardias.cuadro);
        const migrados = (dataGuardias.cuadro || []).map(t => ({
          ...t,
          responsables: Array.isArray(t.responsables) ? t.responsables : (t.responsable ? [t.responsable] : [])
        }));
        setTurnosGuardia(migrados);
      } else {
        setCuadroGuardia(null);
      }
    } catch (error) {
      console.error('Error fetching novedades:', error);
    }
  };

  const generarRutinasAutomaticas = async (fecha) => {
    for (let r of RUTINAS) {
      await fetch(`http://${window.location.hostname}:5000/api/novedades`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha, hora: r.hora, clasificacion: r.clasificacion, descripcion: r.descripcion, usuario_cedula: user.cedula
        })
      });
    }
    const res = await fetch(`http://${window.location.hostname}:5000/api/novedades/${fecha}`);
    const data = await res.json();
    setNovedades(data);
  };

  const handleAgregarNovedad = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/novedades`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: fechaSeleccionada,
          hora: nuevaHora,
          clasificacion: nuevaClasificacion,
          descripcion: nuevaDescripcion,
          usuario_cedula: user.cedula
        })
      });
      if (res.ok) {
        showAlert('Novedad guardada correctamente', 'success');
        setShowNuevaNovedad(false);
        setNuevaHora('');
        setNuevaDescripcion('');
        setSelectedUnidadId('');
        fetchNovedades(fechaSeleccionada);
      } else {
        showAlert('Error al guardar novedad', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('Error de conexión', 'error');
    }
  };

  const toggleEfectivo = (idx, cedula) => {
    const newT = [...turnosGuardia];
    const exists = newT[idx].responsables.includes(cedula);
    if (exists) {
      newT[idx].responsables = newT[idx].responsables.filter(c => c !== cedula);
    } else {
      if (newT[idx].responsables.length >= 3) {
        showAlert('Máximo 3 efectivos por turno', 'warning');
        return;
      }
      newT[idx].responsables = [...newT[idx].responsables, cedula];
    }
    setTurnosGuardia(newT);
  };

  const handleGuardarCuadro = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/guardias`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: fechaSeleccionada,
          cuadro: turnosGuardia,
          usuario_cedula: user.cedula
        })
      });
      if (res.ok) {
        showAlert('Cuadro de guardia actualizado', 'success');
        setShowCuadroGuardia(false);
        fetchNovedades(fechaSeleccionada);
      } else {
        showAlert('Error al guardar cuadro', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('Error de conexión', 'error');
    }
  };

  const exportarPDF = async () => {
    const element = pdfRef.current;
    if (!element) return;
    
    element.style.opacity = '1';
    element.style.zIndex = '50';
    
    try {
      // Tiempo de espera para asegurar carga de imágenes de assets
      await new Promise(resolve => setTimeout(resolve, 1000));
      const canvas = await html2canvas(element, { scale: 1.5, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Libro_Novedades_${fechaSeleccionada}.pdf`);
      showAlert('PDF generado exitosamente', 'success');
    } catch (error) {
      console.error('Error generando PDF', error);
      showAlert(`Error generando PDF: ${error.message}`, 'error');
    } finally {
      element.style.opacity = '0';
      element.style.zIndex = '-1000';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      
      {/* Header y Controles */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center">
            <Book className="w-7 h-7 text-slate-600" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight leading-none">Libro de Novedades</h1>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Parte Diario Institucional</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="flex-1 md:w-48 bg-gray-50 rounded-2xl px-4 py-3 border-2 border-gray-100 flex items-center shadow-inner">
            <Calendar className="w-4 h-4 mr-3 text-gray-400" />
            <input 
              type="date" 
              value={fechaSeleccionada} 
              onChange={(e) => setFechaSeleccionada(e.target.value)}
              className="bg-transparent border-none focus:ring-0 text-xs font-black text-gray-700 outline-none w-full uppercase"
            />
          </div>
          <button onClick={exportarPDF} className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-black text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg transition-all hover:scale-105">
            <Download className="w-4 h-4 mr-2" /> PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <button 
          onClick={() => setShowNuevaNovedad(true)} 
          disabled={isGuardiaCerrada}
          className={`group bg-white p-6 rounded-3xl border-2 border-dashed transition-all flex items-center justify-center gap-4 ${isGuardiaCerrada ? 'opacity-50 cursor-not-allowed border-gray-100' : 'border-gray-200 hover:border-amber-500 hover:bg-amber-50/30'}`}
        >
          <div className={`p-3 rounded-2xl transition-transform ${isGuardiaCerrada ? 'bg-gray-100' : 'bg-amber-100 group-hover:scale-110'}`}>
            <Edit3 className={`w-6 h-6 ${isGuardiaCerrada ? 'text-gray-400' : 'text-amber-600'}`} />
          </div>
          <span className={`font-black uppercase text-xs tracking-widest ${isGuardiaCerrada ? 'text-gray-400' : 'text-gray-600 group-hover:text-amber-700'}`}>
            {isGuardiaCerrada ? 'Sistema de Redacción Bloqueado' : 'Redactar Nueva Novedad'}
          </span>
        </button>
        <button 
          onClick={() => setShowCuadroGuardia(true)} 
          className="group bg-white p-6 rounded-3xl border-2 border-dashed transition-all flex items-center justify-center gap-4 border-gray-200 hover:border-blue-500 hover:bg-blue-50/30"
        >
          <div className="p-3 rounded-2xl transition-transform bg-blue-100 group-hover:scale-110">
            <Clock className="w-6 h-6 text-blue-600" />
          </div>
          <span className="font-black uppercase text-xs tracking-widest text-gray-600 group-hover:text-blue-700">
            Cuadro de Guardia Nocturna
          </span>
        </button>
      </div>

      {isGuardiaCerrada && (
        <div className="bg-red-50 border-2 border-red-100 p-4 rounded-2xl text-center">
          <p className="text-red-600 font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4" /> La guardia actual está CERRADA. No se permiten nuevos registros.
          </p>
        </div>
      )}

      {/* Cuaderno Visual (UI) */}
      <div className="bg-white rounded-[40px] shadow-2xl border-8 border-slate-100 overflow-hidden relative">
        <div className="bg-[#fdfaf6] min-h-[600px]">
          
          <div className="border-b-4 border-amber-200/50 p-8 bg-[#f5f0e6]/50">
            <h2 className="text-2xl font-black text-center text-slate-900 uppercase tracking-[0.2em] mb-2">Cuerpo de Bomberos</h2>
            <div className="flex items-center justify-center gap-4">
               <div className="h-[2px] bg-amber-300 w-12 rounded-full"></div>
               <p className="text-center text-xs font-black text-amber-800 uppercase tracking-widest">Digital Log • {new Date(fechaSeleccionada).toLocaleDateString('es-VE', { weekday: 'long', day: '2-digit', month: 'long' })}</p>
               <div className="h-[2px] bg-amber-300 w-12 rounded-full"></div>
            </div>
          </div>

          <div className="p-8">
            <div className="bg-white rounded-3xl border-2 border-amber-100 shadow-sm overflow-hidden">
              <table className="w-full border-collapse">
                <tbody>
                  {novedades.map((nov) => {
                    const isRoutineRed = ['06:00', '08:55', '18:00'].includes(nov.hora) || nov.clasificacion === 'Rutina';
                    const isService = ['INCENDIO', 'PREHOSPITALARIA', 'RESCATE', 'SERVICIOS_VARIOS'].includes(nov.clasificacion);
                    
                    return (
                      <tr key={nov.id} className={`border-b border-amber-50 last:border-0 group hover:bg-amber-50/30 transition-colors ${isRoutineRed ? 'text-red-600' : 'text-slate-800'}`}>
                        <td className="w-40 align-top p-0 relative border-r border-amber-50">
                          <div className="flex flex-col">
                            <div className={`text-center py-4 font-black text-xs uppercase tracking-widest ${isRoutineRed ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-400'}`}>
                              {nov.hora} HRS
                            </div>
                            <div className="flex flex-col border-y border-emerald-100/50">
                              {nov.correlativo && (
                                <div className="text-center py-2 font-black text-emerald-600 text-[10px] tracking-widest bg-emerald-50/30">
                                  L-{nov.correlativo}
                                </div>
                              )}
                              {nov.num_servicio && (
                                <div className="text-center py-2 font-black text-slate-600 text-[10px] tracking-widest bg-slate-100 border-t border-slate-200/50">
                                  S-{nov.num_servicio}
                                </div>
                              )}
                            </div>
                            
                            {nov.clasificacion !== 'Rutina' && (
                              <div className="p-4 flex flex-col items-center">
                                <span className={`px-3 py-1 rounded-full text-[7px] font-black uppercase tracking-[0.2em] mb-2 ${
                                  isService ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'
                                }`}>
                                  {nov.clasificacion}
                                </span>
                                {isService && (
                                  <div className="flex items-center gap-1 text-[8px] font-black text-emerald-600 uppercase tracking-widest animate-pulse">
                                    <Check className="w-2 h-2" /> Auto
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className={`p-8 align-top text-justify font-serif text-lg leading-relaxed ${isRoutineRed ? 'font-black italic text-red-700' : 'text-slate-800'}`}>
                          {nov.descripcion}
                          {nov.estatus === 'Pendiente' && (
                            <span className="ml-3 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-800 uppercase tracking-widest">
                              Pendiente por Firma
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Nueva Novedad */}
      {showNuevaNovedad && (
        <div className="fixed inset-0 bg-slate-500/20 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in duration-300 border border-slate-100">
            <div className="bg-slate-50 p-8 flex justify-between items-center border-b border-slate-100">
              <h3 className="text-xl font-black uppercase tracking-tight flex items-center text-slate-900"><Edit3 className="w-6 h-6 mr-3 text-amber-600"/> Redacción en Grafito</h3>
              <button onClick={() => setShowNuevaNovedad(false)} className="hover:bg-red-50 p-2 rounded-full transition-all text-red-400"><X className="w-6 h-6"/></button>
            </div>
            <form onSubmit={handleAgregarNovedad} className="p-10 space-y-6">
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Cronología (Hora)</label>
                  <input type="time" value={nuevaHora} onChange={e => setNuevaHora(e.target.value)} required disabled={isGuardiaCerrada} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-amber-500 font-bold text-lg"/>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Naturaleza / Clasificación</label>
                  <select value={nuevaClasificacion} onChange={e => setNuevaClasificacion(e.target.value)} disabled={isGuardiaCerrada} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-amber-500 font-black uppercase text-xs tracking-widest">
                    <option value="Incendio">🔥 Incendio</option>
                    <option value="Rescate">🏔️ Rescate</option>
                    <option value="Prehospitalaria">🚑 Prehospitalaria</option>
                    <option value="Servicio">🛠️ Servicio Especial</option>
                    <option value="Novedad">👥 Novedad del Personal</option>
                    <option value="Vehículos">🚒 Unidades Vehiculares</option>
                    <option value="Instalaciones">🏢 Instalaciones</option>
                    <option value="Rutina">📋 Rutina</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Asociar Unidad Operativa (Opcional)</label>
                <select 
                  value={selectedUnidadId} 
                  onChange={handleUnidadChange}
                  disabled={isGuardiaCerrada}
                  className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                >
                  <option value="">-- Sin unidad vinculada --</option>
                  {unidades.map(u => (
                    <option key={u.id} value={u.id}>{u.tipo} - [ {u.placa} ]</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Cuerpo del Parte</label>
                <textarea 
                  value={nuevaDescripcion} 
                  onChange={e => setNuevaDescripcion(e.target.value)} 
                  required 
                  rows="6"
                  placeholder="Redacte minuciosamente los hechos ocurridos..."
                  disabled={isGuardiaCerrada}
                  className="w-full p-6 border-2 border-gray-100 rounded-[30px] outline-none focus:border-amber-500 font-serif text-lg leading-relaxed shadow-inner"
                ></textarea>
              </div>
              <div className="flex justify-end pt-4">
                <button type="submit" disabled={isGuardiaCerrada} className="w-full bg-slate-900 hover:bg-black text-white px-8 py-5 rounded-3xl font-black uppercase text-xs tracking-[0.2em] shadow-2xl shadow-slate-200 transition-all hover:scale-[1.02] active:scale-[0.98]">
                  Confirmar Registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cuadro de Guardias */}
      {showCuadroGuardia && (
        <div className="fixed inset-0 bg-slate-500/20 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden animate-in zoom-in duration-300 border border-slate-100">
            <div className="bg-slate-50 p-8 flex justify-between items-center border-b border-slate-100">
              <h3 className="text-xl font-black uppercase tracking-tight flex items-center text-slate-900"><Clock className="w-6 h-6 mr-3 text-blue-600"/> Guardia Nocturna</h3>
              <button onClick={() => setShowCuadroGuardia(false)} className="hover:bg-red-50 p-2 rounded-full transition-all text-red-400"><X className="w-6 h-6"/></button>
            </div>
            <div className="p-10 space-y-4">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Seleccione el personal de vigilancia (máx. 3 por turno).</p>
              {turnosGuardia.map((g, idx) => (
                <div key={idx} className="space-y-2 group">
                  <div className="flex items-center gap-4">
                    <div className="w-40 bg-slate-100 p-4 rounded-2xl text-[10px] font-black text-slate-500 text-center uppercase tracking-widest border-2 border-transparent group-hover:bg-blue-50 group-hover:text-blue-600 transition-all flex-shrink-0">{g.turno}</div>
                    <div className="flex-1 relative">
                      <button
                        type="button"
                        onClick={() => setShowPersonalDropdown(showPersonalDropdown === idx ? null : idx)}
                        className="w-full flex items-center justify-between p-4 border-2 border-gray-50 rounded-2xl bg-gray-50 outline-none focus:border-blue-500 transition-all text-sm"
                      >
                        <span className={g.responsables.length === 0 ? 'text-slate-400 font-bold' : 'text-slate-700 font-bold'}>
                          {g.responsables.length === 0
                            ? 'Seleccionar personal...'
                            : `${g.responsables.length} efectivo${g.responsables.length > 1 ? 's' : ''}`}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showPersonalDropdown === idx ? 'rotate-180' : ''}`} />
                      </button>
                      {showPersonalDropdown === idx && (
                        <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-2xl shadow-xl max-h-52 overflow-y-auto">
                          {funcionarios.length === 0 ? (
                            <p className="p-4 text-[10px] text-slate-400 font-bold text-center">Sin personal activo</p>
                          ) : funcionarios.map(f => {
                            const selected = g.responsables.includes(f.cedula);
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => toggleEfectivo(idx, f.cedula)}
                                className={`w-full flex items-center justify-between p-3.5 text-left hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0 ${selected ? 'bg-blue-50' : ''}`}
                              >
                                <div>
                                  <p className="font-bold text-xs text-slate-700">{f.nombre} {f.apellido}</p>
                                  <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">{f.rango} • {f.cedula}</p>
                                </div>
                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${selected ? 'bg-blue-500 border-blue-500' : 'border-slate-300'}`}>
                                  {selected && <Check className="w-3 h-3 text-white" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                  {g.responsables.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 ml-44">
                      {g.responsables.map(cedula => {
                        const f = funcionarios.find(f => f.cedula === cedula);
                        return (
                          <span key={cedula} className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 border border-blue-200 rounded-full text-[8px] font-black text-blue-700 uppercase tracking-wider">
                            {f ? `${f.nombre} ${f.apellido}` : cedula}
                            <button type="button" onClick={() => toggleEfectivo(idx, cedula)} className="hover:text-red-500 ml-1">&times;</button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
              <div className="flex justify-end pt-8">
                <button onClick={handleGuardarCuadro} className="w-full bg-slate-900 hover:bg-black text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-[0.2em] shadow-xl transition-all hover:scale-[1.02]">
                  <Save className="w-4 h-4 mr-3" /> Certificar Cuadro
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF Template (Hidden) */}
      <div ref={pdfRef} className="absolute top-0 left-0 w-[900px] p-10 pointer-events-none opacity-0 -z-[1000] bg-white text-black font-serif">
        <div className="flex justify-between items-center mb-8 border-b-4 border-black pb-6">
          <img src="/logo.jpg" alt="Logo" className="w-24 h-24 object-contain" />
          <div className="text-center flex-1">
            <h3 className="font-black text-sm uppercase leading-tight">Inparques • Bomberos Forestales</h3>
            <h3 className="font-bold text-xs uppercase leading-tight mt-1">Ministerio del Poder Popular para Ecosocialismo</h3>
            <p className="text-xs italic mt-2">División de Operaciones • Cuartel Central</p>
          </div>
          {/* Logo Derecho sustituido por la imagen de Assets */}
          <img src={logoInparques} alt="Logo Inparques" className="w-24 h-24 object-contain" />
        </div>

        <h2 className="text-2xl font-black text-center uppercase mb-12 tracking-[0.3em] underline">Parte Diario de Guardia</h2>

        <div className="mb-10 text-lg font-bold flex justify-between uppercase">
          <p>Fecha: {new Date(fechaSeleccionada).toLocaleDateString('es-VE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</p>
          <p>Correlativo: {new Date(fechaSeleccionada).getFullYear()}-XXX</p>
        </div>

        <table className="w-full border-2 border-black border-collapse mb-12">
          <tbody>
            {novedades.map((nov, i) => {
              const isRoutineRed = ['06:00', '08:55', '18:00'].includes(nov.hora);
              return (
                <tr key={i} className="border-b border-black">
                  <td className="w-32 border-r border-black p-2 text-center align-top">
                    <div className="font-black text-[10px] mb-2">{nov.hora} HRS</div>
                    {nov.correlativo && <div className="text-[8px] font-black mb-1 border-b border-black pb-1">L-{nov.correlativo}</div>}
                    {nov.num_servicio && <div className="text-[8px] font-bold">S-{nov.num_servicio}</div>}
                  </td>
                  <td className={`p-6 text-justify leading-relaxed ${isRoutineRed ? 'font-black' : ''}`} style={{ color: isRoutineRed ? '#cc0000' : '#000000' }}>
                    {nov.descripcion}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {cuadroGuardia && (
           <div className="page-break">
             <h4 className="font-black uppercase text-center mb-4 text-sm bg-gray-100 p-2 border border-black">Cuadro de Guardias Nocturnas</h4>
             <table className="w-full border border-black border-collapse text-xs">
                {cuadroGuardia.map((g, i) => {
                  const nombres = (Array.isArray(g.responsables) ? g.responsables : (g.responsable ? [g.responsable] : [])).map(ced => {
                    const f = funcionarios.find(f => f.cedula === ced);
                    return f ? `${f.rango} ${f.nombre} ${f.apellido}` : ced;
                  }).join(', ');
                  return (
                    <tr key={i} className="border-b border-black">
                      <td className="w-48 p-2 border-r border-black font-black uppercase bg-gray-50">{g.turno}</td>
                      <td className="p-2 font-bold uppercase">{nombres || '---'}</td>
                    </tr>
                  );
                })}
             </table>
           </div>
        )}
      </div>

    </div>
  );
};

export default LibroNovedades;