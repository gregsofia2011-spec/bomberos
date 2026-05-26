import React, { useState, useEffect } from 'react';
import { Search, Shield, AlertTriangle, Calendar, User, Phone, MapPin, Printer, Download, FileText, CheckCircle2 } from 'lucide-react';
import { useUI } from '../context/UIContext';

const GestionFuncionarios = ({ user }) => {
  const { showAlert } = useUI();
  const [searchCedula, setSearchCedula] = useState('');
  const [funcionario, setFuncionario] = useState(null);
  const [faltas, setFaltas] = useState([]);
  const [loading, setLoading] = useState(false);

  // Formulario para nueva falta
  const [motivoFalta, setMotivoFalta] = useState('');
  const [fechaFalta, setFechaFalta] = useState('');
  const [actaFalta, setActaFalta] = useState(null);

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!searchCedula) return;
    setLoading(true);
    setFuncionario(null);
    setFaltas([]);

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/funcionarios/cedula/${searchCedula}`);
      if (res.ok) {
        const data = await res.json();
        setFuncionario(data);
        fetchFaltas(data.cedula);
        showAlert('Funcionario localizado en el Escalafón', 'success');
      } else {
        showAlert('Funcionario no encontrado en la base de datos', 'error');
      }
    } catch (err) {
      showAlert('Error de conexión con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchFaltas = async (cedula) => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/faltas/${cedula}`);
      if (res.ok) {
        const data = await res.json();
        setFaltas(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubirFalta = async (e) => {
    e.preventDefault();
    if (!fechaFalta || !motivoFalta) return showAlert('Complete la descripción y fecha de la falta', 'warning');

    const formData = new FormData();
    formData.append('cedula', funcionario.cedula);
    formData.append('motivo', motivoFalta);
    formData.append('fecha_falta', fechaFalta);
    formData.append('usuario_cedula', user.cedula);
    if (actaFalta) formData.append('acta', actaFalta);

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/faltas`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        showAlert('Incidencia disciplinaria registrada con éxito', 'success');
        setMotivoFalta('');
        setFechaFalta('');
        setActaFalta(null);
        fetchFaltas(funcionario.cedula);
      } else {
        showAlert('Error al registrar la falta', 'error');
      }
    } catch (err) {
      showAlert('Error de conexión', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header con Buscador único por Cédula */}
      <div className="bg-white rounded-[40px] p-8 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center">
            <div className="w-16 h-16 bg-slate-900 rounded-[24px] flex items-center justify-center mr-6 shadow-xl shadow-slate-200">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter leading-none">Escalafón Institucional</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2 flex items-center">
                <span className="w-3 h-3 mr-2 bg-slate-900 rounded-full animate-pulse" /> Consulta y Control Disciplinario
              </p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="relative w-full md:w-96 group">
            <input 
              type="text" 
              value={searchCedula} 
              onChange={(e) => setSearchCedula(e.target.value)}
              placeholder="BUSCAR POR CÉDULA (Ej: 12345678)" 
              className="w-full pl-14 pr-4 py-5 bg-slate-50 border-2 border-transparent rounded-3xl focus:bg-white focus:border-slate-900 outline-none text-xs font-black uppercase tracking-widest transition-all shadow-inner"
            />
            <Search className="w-6 h-6 text-slate-300 absolute left-5 top-1/2 -translate-y-1/2 group-focus-within:text-slate-900 transition-colors" />
          </form>
        </div>
        <Shield className="absolute -right-10 -bottom-10 w-64 h-64 text-slate-50 opacity-50 rotate-12" />
      </div>

      {!funcionario ? (
        <div className="flex flex-col items-center justify-center p-24 border-4 border-dashed border-slate-100 rounded-[60px] bg-white/50">
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl mb-8">
            <Search className="w-10 h-10 text-slate-100" />
          </div>
          <h4 className="text-xl font-black text-slate-300 uppercase tracking-widest">Ingrese Cédula del Funcionario</h4>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-4 text-center max-w-xs leading-loose">
            El sistema consultará los datos maestros de RRHH para habilitar la carga disciplinaria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Datos del Funcionario (Solo Lectura) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-10 rounded-[40px] shadow-sm border border-slate-100 flex flex-col items-center text-center relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-24 bg-slate-900"></div>
               <div className="w-32 h-32 bg-white rounded-[32px] flex items-center justify-center mb-6 border-8 border-white shadow-xl relative z-10 overflow-hidden">
                  <User className="w-14 h-14 text-slate-200" />
               </div>
               <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight leading-tight">{funcionario.nombre} {funcionario.apellido}</h3>
               <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-2">V-{funcionario.cedula}</p>
               
               <div className="w-full space-y-6 text-left mt-10">
                  <div className="bg-slate-50 p-6 rounded-[24px] border border-slate-100 space-y-4">
                     <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Jerarquía Actual</p>
                        <p className="font-black text-slate-800 text-sm flex items-center uppercase">{funcionario.rango}</p>
                     </div>
                     <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Unidad de Adscripción</p>
                        <p className="font-bold text-slate-600 text-xs uppercase">{funcionario.unidad || 'PENDIENTE'}</p>
                     </div>
                  </div>

                  <div className="space-y-4 px-2">
                     <div className="flex items-start gap-4">
                        <div className="p-2 bg-slate-100 rounded-lg text-slate-400"><Phone className="w-4 h-4" /></div>
                        <div>
                           <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Teléfono</p>
                           <p className="text-xs font-bold text-slate-700 mt-0.5">{funcionario.telefono_emergencia || '---'}</p>
                        </div>
                     </div>
                     <div className="flex items-start gap-4">
                        <div className="p-2 bg-slate-100 rounded-lg text-slate-400"><MapPin className="w-4 h-4" /></div>
                        <div>
                           <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Residencia</p>
                           <p className="text-xs font-bold text-slate-700 mt-0.5 leading-relaxed">{funcionario.direccion || '---'}</p>
                        </div>
                     </div>
                  </div>

                  <div className={`w-full py-4 rounded-2xl text-center font-black uppercase text-[10px] tracking-[0.2em] border ${funcionario.estatus === 'Activo' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                     Estatus Operativo: {funcionario.estatus}
                  </div>
               </div>
            </div>
          </div>

          {/* Historial Disciplinario (Editable) */}
          <div className="lg:col-span-8 space-y-8">
             <div className="bg-white rounded-[40px] shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-8 border-b border-red-50 bg-red-50/50 flex items-center">
                   <div className="p-3 bg-red-100 rounded-2xl mr-4"><AlertTriangle className="w-6 h-6 text-red-600" /></div>
                   <h3 className="font-black text-red-800 uppercase text-xs tracking-widest">Gestión de Historial Disciplinario</h3>
                </div>

                <div className="p-8 bg-white border-b border-slate-50">
                   <form onSubmit={handleSubirFalta} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="md:col-span-2">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Descripción de la Falta o Incidencia</label>
                            <input 
                              type="text" 
                              value={motivoFalta} 
                              onChange={e => setMotivoFalta(e.target.value)} 
                              required 
                              className="w-full p-5 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-bold text-sm transition-all shadow-sm" 
                              placeholder="EJ: BOLETA DE AUSENCIA / FALTA AL REGLAMENTO" 
                            />
                         </div>
                         <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Fecha del Suceso</label>
                            <input 
                              type="date" 
                              value={fechaFalta} 
                              onChange={e => setFechaFalta(e.target.value)} 
                              required 
                              className="w-full p-5 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-bold text-sm transition-all shadow-sm" 
                            />
                         </div>
                         <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Boleta Escaneada (Opcional)</label>
                            <input 
                              type="file" 
                              accept=".pdf,image/*" 
                              onChange={e => setActaFalta(e.target.files[0])} 
                              className="w-full text-[10px] font-black text-slate-400 uppercase" 
                            />
                         </div>
                      </div>
                      <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-5 rounded-3xl transition-all shadow-xl shadow-red-100 uppercase text-[10px] tracking-[0.2em] flex items-center justify-center">
                         <AlertTriangle className="w-4 h-4 mr-3" /> Certificar Registro Disciplinario
                      </button>
                   </form>
                </div>

                <div className="divide-y divide-slate-50">
                   {faltas.length === 0 ? (
                      <div className="p-20 text-center text-slate-300 font-black uppercase text-[10px] tracking-widest italic">
                        El funcionario no presenta incidencias registradas.
                      </div>
                   ) : faltas.map(falta => (
                      <div key={falta.id} className="p-8 hover:bg-red-50/20 transition-colors flex items-center justify-between group">
                         <div>
                            <p className="font-black text-slate-900 uppercase text-sm tracking-tight">{falta.motivo}</p>
                            <div className="flex items-center text-[10px] font-black text-red-400 uppercase tracking-widest mt-2">
                               <Calendar className="w-3 h-3 mr-2" /> Ocurrido el {new Date(falta.fecha_falta).toLocaleDateString('es-VE')}
                            </div>
                         </div>
                         {falta.ruta_acta && (
                           <a href={`http://${window.location.hostname}:5000${falta.ruta_acta}`} target="_blank" rel="noopener noreferrer" className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 hover:bg-red-600 hover:text-white transition-all shadow-sm">
                              <FileText className="w-5 h-5" />
                           </a>
                         )}
                      </div>
                   ))}
                </div>
             </div>
             
             <div className="bg-emerald-50 p-8 rounded-[40px] border-2 border-dashed border-emerald-200 flex items-center gap-6">
                <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-sm text-emerald-500 flex-shrink-0">
                   <CheckCircle2 className="w-8 h-8" />
                </div>
                <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest leading-loose">
                   Los cambios realizados en este historial se sincronizan automáticamente con el expediente maestro de RRHH para procesos de evaluación y ascenso.
                </p>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionFuncionarios;
