import React, { useState, useRef } from 'react';
import { Users, Search, Plus, Save, AlertTriangle, FileText, Download, Upload, X, Shield, Calendar, MapPin, Phone, Printer, ListChecks, AlertCircle } from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { isRRHH, isComando } from '../utils/auth';
import { useUI } from '../context/UIContext';

const FichaRRHH = ({ user }) => {
  const { showAlert } = useUI();
  const [searchCedula, setSearchCedula] = useState('');
  const [loading, setLoading] = useState(false);
  const [showFaltantesModal, setShowFaltantesModal] = useState(false);

  // Estado principal del funcionario
  const [isExistingUser, setIsExistingUser] = useState(false);
  const [funcionarioId, setFuncionarioId] = useState(null);
  const [formData, setFormData] = useState({
    cedula: '', nombre: '', apellido: '', rango: 'Por Asignar', contrasena: '', 
    direccion: '', telefono_emergencia: '', unidad: '', fecha_ingreso: ''
  });

  // Expedientes y Faltas (solo para usuarios existentes)
  const [expedientes, setExpedientes] = useState([]);
  const [faltas, setFaltas] = useState([]);

  // Subida de archivos
  const [archivosAsubir, setArchivosAsubir] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  
  // Registro de Faltas
  const [motivoFalta, setMotivoFalta] = useState('');
  const [fechaFalta, setFechaFalta] = useState('');
  const [actaFalta, setActaFalta] = useState(null);

  const pdfRef = useRef(null);

  const documentosRequeridos = [
    'Expediente Consolidado (Único PDF)',
    'Foto Tipo Carnet',
    'Cédula de Identidad',
    'RIF',
    'Síntesis Curricular',
    'Título Académico',
    'Antecedentes Penales',
    'Certificado Médico',
    'Reposo Médico',
    'Otro'
  ];

  const documentosBasicos = ['Cédula de Identidad', 'RIF', 'Síntesis Curricular', 'Título Académico', 'Antecedentes Penales', 'Certificado Médico'];
  
  const fotoPerfil = expedientes.find(e => e.tipo_documento === 'Foto Tipo Carnet');
  const tieneExpedienteConsolidado = expedientes.some(e => e.tipo_documento === 'Expediente Consolidado (Único PDF)');
  
  const docsFaltantes = (() => {
    let faltan = [];
    if (!tieneExpedienteConsolidado) {
      faltan = documentosBasicos.filter(req => !expedientes.some(e => e.tipo_documento === req));
    }
    if (!fotoPerfil) {
      faltan.push('Foto Tipo Carnet');
    }
    return faltan;
  })();

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!searchCedula) return;
    setLoading(true);
    
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/funcionarios/cedula/${searchCedula}`);
      if (res.ok) {
        const data = await res.json();
        setFormData({
          cedula: data.cedula || '',
          nombre: data.nombre || '',
          apellido: data.apellido || '',
          rango: data.rango || 'Por Asignar',
          contrasena: '', 
          direccion: data.direccion || '',
          telefono_emergencia: data.telefono_emergencia || '',
          unidad: data.unidad || '',
          fecha_ingreso: data.fecha_ingreso || ''
        });
        setFuncionarioId(data.id);
        setIsExistingUser(true);
        showAlert('Funcionario localizado', 'success');
        fetchAdicionales(data.cedula);
      } else {
        setFormData({
          cedula: searchCedula, nombre: '', apellido: '', rango: 'Por Asignar', contrasena: '',
          direccion: '', telefono_emergencia: '', unidad: '', fecha_ingreso: ''
        });
        setFuncionarioId(null);
        setIsExistingUser(false);
        setExpedientes([]);
        setFaltas([]);
        showAlert('Usuario no encontrado. Puede realizar un "Nuevo Registro".', 'warning');
      }
    } catch (err) {
      showAlert('Error de conexión', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdicionales = async (cedula) => {
    try {
      const resExp = await fetch(`http://${window.location.hostname}:5000/api/expedientes/${cedula}`);
      if (resExp.ok) setExpedientes(await resExp.json());
      const resFaltas = await fetch(`http://${window.location.hostname}:5000/api/faltas/${cedula}`);
      if (resFaltas.ok) setFaltas(await resFaltas.json());
    } catch (e) {
      console.error(e);
    }
  };

  const handleCrearNuevo = () => {
    setSearchCedula('');
    setFormData({
      cedula: '', nombre: '', apellido: '', rango: 'Por Asignar', contrasena: '', 
      direccion: '', telefono_emergencia: '', unidad: '', fecha_ingreso: ''
    });
    setFuncionarioId(null);
    setIsExistingUser(false);
    setExpedientes([]);
    setFaltas([]);
  };

  const handleSaveFuncionario = async (e) => {
    e.preventDefault();
    setLoading(true);
    const payload = { ...formData, usuario_cedula: user.cedula };
    try {
      let res;
      if (isExistingUser) {
        if (!payload.contrasena) delete payload.contrasena;
        res = await fetch(`http://${window.location.hostname}:5000/api/funcionarios/${funcionarioId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`http://${window.location.hostname}:5000/api/funcionarios`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      const data = await res.json();
      if (!res.ok) {
        showAlert(data.error || 'Error al guardar los datos.', 'error');
      } else {
        showAlert(isExistingUser ? 'Datos actualizados correctamente.' : 'Nuevo funcionario registrado.', 'success');
        if (!isExistingUser && data.id) {
          setIsExistingUser(true);
          setFuncionarioId(data.id);
          setSearchCedula(formData.cedula);
        }
      }
    } catch (err) {
      showAlert('Error de conexión', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const newArchivos = files.map(file => ({ file, tipo: 'Otro' }));
    setArchivosAsubir([...archivosAsubir, ...newArchivos]);
    e.target.value = null;
  };

  const updateTipoArchivo = (index, tipo) => {
    const newArchivos = [...archivosAsubir];
    newArchivos[index].tipo = tipo;
    setArchivosAsubir(newArchivos);
  };

  const removeArchivo = (index) => {
    setArchivosAsubir(archivosAsubir.filter((_, i) => i !== index));
  };

  const handleSubirExpediente = async (e) => {
    e.preventDefault();
    if (archivosAsubir.length === 0) return showAlert('Seleccione al menos un archivo', 'warning');
    setIsUploading(true);
    const dFormData = new FormData();
    dFormData.append('cedula', formData.cedula);
    dFormData.append('usuario_cedula', user.cedula);
    const tipos = archivosAsubir.map(a => a.tipo);
    dFormData.append('tipos_documentos', JSON.stringify(tipos));
    archivosAsubir.forEach(a => dFormData.append('archivos', a.file));
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/expedientes`, { method: 'POST', body: dFormData });
      if (res.ok) {
        showAlert('Archivos subidos correctamente.', 'success');
        setArchivosAsubir([]);
        fetchAdicionales(formData.cedula);
      } else {
        showAlert('Error al subir archivos.', 'error');
      }
    } catch (err) {
      showAlert('Error de conexión', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubirFalta = async (e) => {
    e.preventDefault();
    if (!fechaFalta || !motivoFalta) return showAlert('Complete todos los campos de la incidencia', 'warning');
    const fData = new FormData();
    fData.append('cedula', formData.cedula);
    fData.append('motivo', motivoFalta);
    fData.append('fecha_falta', fechaFalta);
    fData.append('usuario_cedula', user.cedula);
    if (actaFalta) fData.append('acta', actaFalta);
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/faltas`, { method: 'POST', body: fData });
      if (res.ok) {
        showAlert('Falta registrada correctamente.', 'success');
        setMotivoFalta('');
        setFechaFalta('');
        setActaFalta(null);
        fetchAdicionales(formData.cedula);
      } else {
        showAlert('Error al registrar falta.', 'error');
      }
    } catch (err) {
      showAlert('Error de conexión', 'error');
    }
  };

  const generarPDF = async () => {
    const element = pdfRef.current;
    if (!element) return;
    try {
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Ficha_${formData.cedula}.pdf`);
      showAlert('Ficha PDF generada', 'success');
    } catch (error) {
      showAlert('Error generando PDF', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center">
          <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center mr-6 shadow-xl border border-slate-100 relative overflow-hidden group">
            {fotoPerfil ? (
              <img src={`http://${window.location.hostname}:5000${fotoPerfil.ruta_archivo}`} alt="Perfil" className="w-full h-full object-cover" />
            ) : (
              <Users className="w-8 h-8 text-emerald-600" />
            )}
            <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight leading-none">Módulo de Personal</h2>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2 flex items-center">
              <span className="w-3 h-3 mr-2 bg-emerald-500 rounded-full animate-pulse" /> Control Central de Recursos Humanos
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <form onSubmit={handleSearch} className="relative flex-1 md:w-72 group">
            <input 
              type="text" 
              value={searchCedula} 
              onChange={(e) => setSearchCedula(e.target.value)}
              placeholder="Buscar CI: 12345678" 
              className="w-full pl-12 pr-4 py-4 bg-white border-2 border-slate-100 rounded-2xl focus:border-slate-900 outline-none text-xs font-black uppercase tracking-widest shadow-sm transition-all"
            />
            <Search className="w-5 h-5 text-slate-300 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-slate-900 transition-colors" />
          </form>
          <button onClick={handleCrearNuevo} className="bg-slate-900 hover:bg-black text-white p-4 rounded-2xl transition-all flex items-center justify-center shadow-xl shadow-slate-200">
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Profile Card & Basic Info */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-bl-[100px] -mr-8 -mt-8"></div>
             <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8 flex items-center">
                <Shield className="w-4 h-4 mr-2 text-slate-900" /> Identificación Base
             </h3>

             <form onSubmit={handleSaveFuncionario} className="space-y-6">
                <div className="space-y-4">
                   <div>
                      <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Documento de Identidad</label>
                      <input type="text" value={formData.cedula} onChange={e => setFormData({...formData, cedula: e.target.value})} disabled={isExistingUser} required className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-slate-900 outline-none font-bold text-sm disabled:text-slate-400 transition-all" />
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                         <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Nombres</label>
                         <input type="text" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} required className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-slate-900 outline-none font-bold text-sm transition-all" />
                      </div>
                      <div>
                         <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Apellidos</label>
                         <input type="text" value={formData.apellido} onChange={e => setFormData({...formData, apellido: e.target.value})} required className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-slate-900 outline-none font-bold text-sm transition-all" />
                      </div>
                   </div>
                   <div>
                      <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">Jerarquía Institucional</label>
                      <select value={formData.rango} onChange={e => setFormData({...formData, rango: e.target.value})} className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-slate-900 outline-none font-black text-[10px] uppercase tracking-widest transition-all">
                        <option value="Por Asignar">-- Seleccionar Rango --</option>
                        <option value="Bombero Raso">Bombero Raso</option>
                        <option value="Distinguido">Distinguido</option>
                        <option value="Cabo Segundo">Cabo Segundo</option>
                        <option value="Cabo Primero">Cabo Primero</option>
                        <option value="Sargento Segundo">Sargento Segundo</option>
                        <option value="Sargento Primero">Sargento Primero</option>
                        <option value="Sargento Mayor">Sargento Mayor</option>
                        <option value="Subteniente">Subteniente</option>
                        <option value="Teniente">Teniente</option>
                        <option value="Capitán">Capitán</option>
                        <option value="Mayor">Mayor</option>
                        <option value="Teniente Coronel">Teniente Coronel</option>
                        <option value="Coronel">Coronel</option>
                      </select>
                   </div>
                </div>

                <div className="pt-6 space-y-4">
                   <button type="submit" disabled={loading} className="w-full bg-slate-900 hover:bg-black text-white font-black py-5 px-6 rounded-3xl transition-all shadow-xl shadow-slate-200 flex items-center justify-center uppercase text-[10px] tracking-widest">
                      <Save className="w-4 h-4 mr-3" /> {isExistingUser ? 'Sincronizar Perfil' : 'Dar de Alta'}
                   </button>
                   {isExistingUser && (
                     <button type="button" onClick={generarPDF} className="w-full bg-white border-2 border-slate-100 text-slate-600 font-black py-4 rounded-3xl hover:bg-slate-50 transition-all uppercase text-[9px] tracking-widest flex items-center justify-center">
                        <Printer className="w-4 h-4 mr-3" /> Ficha de Archivo PDF
                     </button>
                   )}
                </div>
             </form>
          </div>
        </div>

        {/* Detailed Info & Dossier Area */}
        <div className="lg:col-span-8 space-y-8">
           {isExistingUser ? (
             <>
               {/* Dossier Section */}
               <div className="bg-white rounded-[40px] shadow-sm border border-slate-100 overflow-hidden">
                  <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                     <div className="flex items-center">
                        <div className="p-3 bg-blue-100 rounded-2xl mr-4"><FileText className="w-6 h-6 text-blue-600" /></div>
                        <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Recaudos y Expediente</h3>
                     </div>
                     <button onClick={() => setShowFaltantesModal(true)} className={`px-5 py-2.5 rounded-2xl font-black text-[9px] uppercase tracking-widest transition-all ${docsFaltantes.length > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {docsFaltantes.length > 0 ? `Pendientes: ${docsFaltantes.length}` : 'Expediente al Día'}
                     </button>
                  </div>
                  
                  <div className="p-8 border-b border-slate-50 bg-white">
                     <form onSubmit={handleSubirExpediente} className="space-y-6">
                        <div className="flex flex-col md:flex-row items-end gap-6">
                           <div className="flex-1 w-full">
                              <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Anexar Soportes Digitales</label>
                              <div className="relative">
                                 <input type="file" multiple accept="image/*,application/pdf" capture="environment" onChange={handleFileSelect} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                                 <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl text-center bg-slate-50 group-hover:bg-white transition-all">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Click para capturar o subir archivos</p>
                                 </div>
                              </div>
                           </div>
                           {archivosAsubir.length > 0 && (
                             <button type="submit" disabled={isUploading} className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-black py-4 px-10 rounded-2xl transition-all shadow-lg shadow-blue-100 uppercase text-[10px] tracking-widest">
                                {isUploading ? '...' : 'Subir'}
                             </button>
                           )}
                        </div>
                        {archivosAsubir.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             {archivosAsubir.map((arch, idx) => (
                                <div key={idx} className="bg-slate-50 p-3 rounded-2xl border-2 border-blue-100 flex items-center justify-between">
                                   <div className="min-w-0 flex-1">
                                      <p className="text-[8px] font-black text-slate-400 uppercase truncate mb-1">{arch.file.name}</p>
                                      <select value={arch.tipo} onChange={(e) => updateTipoArchivo(idx, e.target.value)} className="w-full bg-white border border-slate-100 rounded-xl text-[10px] font-bold outline-none">
                                         {documentosRequeridos.map(req => <option key={req} value={req}>{req}</option>)}
                                      </select>
                                   </div>
                                   <button type="button" onClick={() => removeArchivo(idx)} className="p-2 text-red-400 hover:bg-red-50 rounded-xl ml-2"><X className="w-4 h-4" /></button>
                                </div>
                             ))}
                          </div>
                        )}
                     </form>
                  </div>

                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
                     {expedientes.map(doc => (
                        <div key={doc.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                           <div>
                              <p className="font-black text-slate-700 text-xs uppercase tracking-tight">{doc.tipo_documento}</p>
                              <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mt-1">Registrado el {new Date(doc.fecha_subida).toLocaleDateString()}</p>
                           </div>
                           <a href={`http://${window.location.hostname}:5000${doc.ruta_archivo}`} target="_blank" rel="noopener noreferrer" className="p-3 bg-white border border-slate-100 text-slate-400 hover:text-blue-600 rounded-xl shadow-sm transition-all">
                              <Download className="w-5 h-5" />
                           </a>
                        </div>
                     ))}
                  </div>
               </div>

               {/* Disciplinary Section */}
               <div className="bg-white rounded-[40px] shadow-sm border border-slate-100 overflow-hidden">
                  <div className="p-8 border-b border-red-50 bg-red-50/50 flex items-center">
                     <div className="p-3 bg-red-100 rounded-2xl mr-4"><AlertTriangle className="w-6 h-6 text-red-600" /></div>
                     <h3 className="font-black text-red-800 uppercase text-xs tracking-widest">Registro Disciplinario</h3>
                  </div>

                  <div className="p-8 bg-white border-b border-slate-50">
                     <form onSubmit={handleSubirFalta} className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
                        <div className="md:col-span-2">
                           <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Descripción del Suceso</label>
                           <input type="text" value={motivoFalta} onChange={e => setMotivoFalta(e.target.value)} required className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-bold text-sm transition-all" placeholder="EJ: INCUMPLIMIENTO DE GUARDIA" />
                        </div>
                        <div>
                           <label className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Fecha</label>
                           <input type="date" value={fechaFalta} onChange={e => setFechaFalta(e.target.value)} required className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-bold text-sm transition-all" />
                        </div>
                        <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-4 rounded-2xl transition-all shadow-lg shadow-red-100 uppercase text-[10px] tracking-widest">
                           Certificar
                        </button>
                     </form>
                  </div>

                  <div className="divide-y divide-slate-50">
                     {faltas.map(falta => (
                        <div key={falta.id} className="p-6 hover:bg-red-50/20 transition-colors flex items-center justify-between">
                           <div>
                              <p className="font-black text-red-900 text-xs uppercase tracking-tight">{falta.motivo}</p>
                              <p className="text-[9px] font-black text-red-400 uppercase tracking-widest mt-1">Ocurrido el {new Date(falta.fecha_falta).toLocaleDateString()}</p>
                           </div>
                           {falta.ruta_acta && (
                             <a href={`http://${window.location.hostname}:5000${falta.ruta_acta}`} target="_blank" rel="noopener noreferrer" className="p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 transition-all">
                                <FileText className="w-5 h-5" />
                             </a>
                           )}
                        </div>
                     ))}
                  </div>
               </div>
             </>
           ) : (
             <div className="flex flex-col items-center justify-center p-20 border-4 border-dashed border-slate-100 rounded-[60px] bg-slate-50/50">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl mb-8">
                   <Search className="w-10 h-10 text-slate-200" />
                </div>
                <h4 className="text-xl font-black text-slate-300 uppercase tracking-widest">En Espera de Datos</h4>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-4 text-center max-w-xs leading-loose">Realice una búsqueda por cédula o registre un nuevo funcionario para habilitar los módulos de expediente y disciplina.</p>
             </div>
           )}
        </div>
      </div>

      {/* --- HIDDEN PDF TEMPLATE --- */}
      <div ref={pdfRef} className="absolute top-[-9999px] left-[-9999px] w-[800px] p-12 bg-white text-black font-sans">
         <div className="flex justify-between items-center border-b-8 border-slate-900 pb-10 mb-12">
            <img src="/logo.jpg" alt="Logo" className="w-32 h-32 object-contain" />
            <div className="text-right">
               <h1 className="text-5xl font-black uppercase tracking-tighter">Hoja de Vida</h1>
               <p className="text-xl font-black text-slate-400 mt-2">Personal Bomberil • INPARQUES</p>
            </div>
         </div>
         <div className="grid grid-cols-2 gap-16 mb-16">
            <div className="space-y-6">
               <h3 className="text-sm font-black uppercase tracking-widest border-b-2 border-slate-900 pb-2">Información de Identidad</h3>
               <p className="text-xl"><strong>Cédula:</strong> V-{formData.cedula}</p>
               <p className="text-xl"><strong>Nombres:</strong> {formData.nombre} {formData.apellido}</p>
               <p className="text-xl"><strong>Jerarquía:</strong> {formData.rango}</p>
            </div>
            <div className="space-y-6">
               <h3 className="text-sm font-black uppercase tracking-widest border-b-2 border-slate-900 pb-2">Datos Operativos</h3>
               <p className="text-xl"><strong>Adscripción:</strong> {formData.unidad || '---'}</p>
               <p className="text-xl"><strong>Ingreso:</strong> {formData.fecha_ingreso || '---'}</p>
            </div>
         </div>
         <div className="space-y-10">
            <div className="bg-slate-50 p-8 rounded-3xl border-2 border-slate-900">
               <h4 className="font-black uppercase text-center text-lg mb-6">Certificación de Expediente</h4>
               <table className="w-full text-left">
                  <thead className="border-b-2 border-slate-900">
                     <tr><th className="p-4 font-black uppercase text-sm">Recaudo</th><th className="p-4 text-center font-black uppercase text-sm">Validación</th></tr>
                  </thead>
                  <tbody>
                     {documentosBasicos.map(doc => {
                        const subido = expedientes.some(e => e.tipo_documento === doc);
                        return <tr key={doc} className="border-b border-slate-200"><td className="p-4 font-bold text-lg">{doc}</td><td className={`p-4 text-center font-black text-lg ${subido ? 'text-green-600' : 'text-red-600'}`}>{subido ? 'CONSIGNADO' : 'PENDIENTE'}</td></tr>
                     })}
                  </tbody>
               </table>
            </div>
         </div>
      </div>

      {/* --- FALTANTES MODAL --- */}
      {showFaltantesModal && (
        <div className="fixed inset-0 z-[100] bg-slate-500/20 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
           <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300 border border-slate-100">
              <div className="bg-slate-50 p-8 flex items-center justify-between border-b border-slate-100">
                 <h3 className="font-black uppercase text-xs tracking-widest text-slate-900">Recaudos Pendientes</h3>
                 <button onClick={() => setShowFaltantesModal(false)} className="p-2 hover:bg-red-50 rounded-full transition-all text-red-500"><X className="w-6 h-6" /></button>
              </div>
              <div className="p-10 space-y-4">
                 {docsFaltantes.map((doc, idx) => (
                    <div key={idx} className="p-4 bg-red-50 rounded-2xl border-2 border-red-100 flex items-center text-[10px] font-black text-red-900 uppercase tracking-tight">
                       <AlertCircle className="w-4 h-4 mr-3" /> {doc}
                    </div>
                 ))}
              </div>
              <div className="p-8 bg-slate-50 border-t border-slate-100">
                 <button onClick={() => setShowFaltantesModal(false)} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest">Cerrar Auditoría</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default FichaRRHH;
