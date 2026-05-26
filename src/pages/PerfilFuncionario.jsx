import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { User, FileText, AlertTriangle, Upload, Download, ArrowLeft, Calendar, Shield, ListChecks, X, Printer, MapPin, Phone } from 'lucide-react';
import { isRRHH, isComando } from '../utils/auth';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { useUI } from '../context/UIContext';
import { QRCodeSVG } from 'qrcode.react';

const PerfilFuncionario = ({ user }) => {
  const { showAlert } = useUI();
  const { id } = useParams();
  const [funcionario, setFuncionario] = useState(null);
  const [expedientes, setExpedientes] = useState([]);
  const [faltas, setFaltas] = useState([]);
  const [loading, setLoading] = useState(true);

  // Formularios
  const [archivosAsubir, setArchivosAsubir] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const pdfRef = useRef(null);
  
  const [motivoFalta, setMotivoFalta] = useState('');
  const [fechaFalta, setFechaFalta] = useState('');
  const [actaFalta, setActaFalta] = useState(null);

  const [showMissingModal, setShowMissingModal] = useState(false);
  const documentosRequeridos = [
    'Cédula de Identidad',
    'RIF',
    'Síntesis Curricular',
    'Título Académico',
    'Certificado Médico'
  ];

  const getFaltantes = () => {
    const subidos = expedientes.map(doc => doc.tipo_documento);
    return documentosRequeridos.filter(doc => !subidos.includes(doc));
  };

  useEffect(() => {
    fetchDatos();
  }, [id]);

  const fetchDatos = async () => {
    try {
      const resFunc = await fetch(`http://${window.location.hostname}:5000/api/funcionarios/${id}`);
      if (!resFunc.ok) throw new Error('Funcionario no encontrado');
      const funcData = await resFunc.json();
      setFuncionario(funcData);

      const resExp = await fetch(`http://${window.location.hostname}:5000/api/expedientes/${funcData.cedula}`);
      setExpedientes(await resExp.json());

      const resFaltas = await fetch(`http://${window.location.hostname}:5000/api/faltas/${funcData.cedula}`);
      setFaltas(await resFaltas.json());
    } catch (error) {
      console.error(error);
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
    const formData = new FormData();
    formData.append('cedula', funcionario.cedula);
    formData.append('usuario_cedula', user.cedula);
    const tipos = archivosAsubir.map(a => a.tipo);
    formData.append('tipos_documentos', JSON.stringify(tipos));
    archivosAsubir.forEach(a => formData.append('archivos', a.file));

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/expedientes`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        showAlert('Expediente actualizado exitosamente', 'success');
        setArchivosAsubir([]);
        fetchDatos();
      } else {
        showAlert('Error al subir archivos', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('Error de conexión', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const generarPDF = async () => {
    const element = pdfRef.current;
    if (!element) return;
    element.style.display = 'block';
    try {
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Ficha_${funcionario.cedula}.pdf`);
      showAlert('Ficha PDF generada correctamente', 'success');
    } catch (error) {
      console.error('Error generando PDF', error);
      showAlert('Hubo un error al generar el PDF', 'error');
    } finally {
      element.style.display = 'none';
    }
  };

  const handleSubirFalta = async (e) => {
    e.preventDefault();
    if (!fechaFalta || !motivoFalta) return showAlert('Complete todos los campos de la incidencia', 'warning');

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
        showAlert('Falta disciplinaria registrada', 'success');
        setMotivoFalta('');
        setFechaFalta('');
        setActaFalta(null);
        fetchDatos();
      } else {
        showAlert('Error al registrar falta', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('Error de conexión', 'error');
    }
  };

  if (loading) return <div className="p-20 text-center animate-pulse"><div className="w-12 h-12 bg-emerald-500 rounded-full mx-auto mb-4"></div><p className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em]">Analizando Expediente...</p></div>;
  if (!funcionario) return <div className="p-20 text-center text-red-500 font-black uppercase tracking-widest">Error: Registro no localizado</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center">
          <Link to={isRRHH(user.rango) ? "/admin/administracion" : "/admin/funcionarios"} className="p-4 mr-6 bg-white border-2 border-gray-100 rounded-[20px] hover:bg-gray-50 text-gray-400 hover:text-gray-900 transition-all shadow-sm">
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight leading-none">Hoja de Vida Digital</h2>
            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-2 flex items-center">
              <Shield className="w-3 h-3 mr-1.5" /> Expediente Certificado • {funcionario.codigo_funcionario || 'SIN CODIGO'}
            </p>
          </div>
        </div>
        <button onClick={generarPDF} className="w-full md:w-auto flex items-center justify-center bg-slate-900 hover:bg-black text-white font-black py-4 px-8 rounded-2xl transition-all shadow-xl shadow-slate-200 text-xs uppercase tracking-widest">
          <Printer className="w-4 h-4 mr-3" /> Exportar Ficha
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-10 rounded-[40px] shadow-sm border border-gray-100 flex flex-col items-center text-center relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-br from-emerald-500 to-emerald-600"></div>
             <div className="w-32 h-32 bg-white rounded-[32px] flex items-center justify-center mb-6 border-8 border-white shadow-xl relative z-10">
                <User className="w-14 h-14 text-emerald-600" />
             </div>
             <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight leading-tight">{funcionario.nombre} {funcionario.apellido}</h3>
             <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-2">V-{funcionario.cedula}</p>
             
             <div className="w-full space-y-6 text-left mt-10">
                <div className="bg-slate-50 p-6 rounded-[24px] border border-slate-100 space-y-4">
                   <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Rango Institucional</p>
                      <p className="font-black text-slate-800 text-sm flex items-center uppercase">{funcionario.rango}</p>
                   </div>
                   <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Asignación</p>
                      <p className="font-bold text-slate-600 text-xs uppercase">{funcionario.unidad || 'Pendiente por asignar'}</p>
                   </div>
                </div>

                <div className="space-y-4 px-2">
                   <div className="flex items-start gap-4">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-400"><Phone className="w-4 h-4" /></div>
                      <div>
                         <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Contacto Emergencia</p>
                         <p className="text-xs font-bold text-slate-700 mt-0.5">{funcionario.telefono_emergencia || 'No registrado'}</p>
                      </div>
                   </div>
                   <div className="flex items-start gap-4">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-400"><MapPin className="w-4 h-4" /></div>
                      <div>
                         <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Residencia Habital</p>
                         <p className="text-xs font-bold text-slate-700 mt-0.5 leading-relaxed">{funcionario.direccion || 'Sin dirección registrada'}</p>
                      </div>
                   </div>
                </div>

                  <div className={`w-full py-4 rounded-2xl text-center font-black uppercase text-[10px] tracking-[0.2em] ${funcionario.estatus === 'Activo' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                     Estado: {funcionario.estatus}
                  </div>

                  {/* QR de Identificación Digital */}
                  <div className="pt-8 border-t border-slate-100 flex flex-col items-center">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-4">Identificación Digital QR</p>
                    <div className="p-4 bg-white border-2 border-slate-50 rounded-[30px] shadow-sm">
                      <QRCodeSVG 
                        value={`http://${window.location.hostname}:5173/admin/funcionarios/${id}`} 
                        size={100}
                        level={"H"}
                        includeMargin={true}
                      />
                    </div>
                    <p className="text-[7px] font-bold text-slate-300 uppercase mt-4 max-w-[150px]">Válido para verificación técnica y médica en campo</p>
                  </div>
               </div>
            </div>
          </div>

        {/* Documents and Disciplinary Area */}
        <div className="lg:col-span-8 space-y-8">
           {/* DOCUMENTOS */}
           <div className="bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between">
                 <div className="flex items-center">
                    <div className="p-3 bg-blue-100 rounded-2xl mr-4"><FileText className="w-6 h-6 text-blue-600" /></div>
                    <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Expediente Administrativo</h3>
                 </div>
                 <button onClick={() => setShowMissingModal(true)} className="bg-white hover:bg-slate-50 border-2 border-slate-100 text-slate-600 font-black py-2 px-6 rounded-2xl text-[10px] uppercase tracking-widest transition-all flex items-center">
                    <ListChecks className="w-4 h-4 mr-2 text-blue-500" /> Auditoría de Documentos
                 </button>
              </div>

              {isRRHH(user.rango) && (
                 <div className="p-8 bg-blue-50/20 border-b border-blue-50">
                    <form onSubmit={handleSubirExpediente} className="space-y-6">
                       <div className="flex flex-col md:flex-row items-end gap-6">
                          <div className="flex-1 w-full">
                             <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Cargar Nuevos Documentos (PDF/IMG)</label>
                             <div className="relative group">
                                <input type="file" multiple accept=".pdf,image/*" onChange={handleFileSelect} className="absolute inset-0 opacity-0 cursor-pointer z-20" />
                                <div className="w-full p-4 border-2 border-dashed border-slate-200 rounded-2xl bg-white text-center group-hover:border-blue-400 transition-all">
                                   <p className="text-xs font-bold text-slate-400 uppercase">Click para explorar o arrastrar archivos</p>
                                </div>
                             </div>
                          </div>
                          {archivosAsubir.length > 0 && (
                             <button type="submit" disabled={isUploading} className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-black py-4 px-10 rounded-2xl transition-all shadow-lg shadow-blue-100 flex items-center justify-center text-[10px] uppercase tracking-widest disabled:opacity-50">
                                {isUploading ? 'Procesando...' : <><Upload className="w-4 h-4 mr-3" /> Iniciar Carga</>}
                             </button>
                          )}
                       </div>
                       {archivosAsubir.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             {archivosAsubir.map((arch, idx) => (
                                <div key={idx} className="flex items-center gap-3 bg-white p-3 rounded-2xl border-2 border-blue-100 shadow-sm">
                                   <div className="flex-1 min-w-0">
                                      <p className="text-[10px] font-black text-slate-400 uppercase truncate mb-1">{arch.file.name}</p>
                                      <select value={arch.tipo} onChange={(e) => updateTipoArchivo(idx, e.target.value)} className="w-full p-2 border border-slate-100 rounded-xl text-[10px] font-black uppercase outline-none focus:border-blue-500">
                                         {documentosRequeridos.map(req => <option key={req} value={req}>{req}</option>)}
                                         <option value="Otro">Otro Documento</option>
                                      </select>
                                   </div>
                                   <button type="button" onClick={() => removeArchivo(idx)} className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-all"><X className="w-5 h-5" /></button>
                                </div>
                             ))}
                          </div>
                       )}
                    </form>
                 </div>
              )}

              <div className="divide-y divide-gray-50">
                 {expedientes.length === 0 ? (
                    <div className="p-16 text-center text-slate-300 font-black uppercase text-[10px] tracking-widest italic">Expediente vacío por el momento</div>
                 ) : expedientes.map(doc => (
                    <div key={doc.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                       <div className="flex items-center">
                          <div className="w-2 h-2 bg-blue-500 rounded-full mr-4 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                          <div>
                             <p className="font-black text-slate-800 uppercase text-xs tracking-tight">{doc.tipo_documento}</p>
                             <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Registrado el {new Date(doc.fecha_subida).toLocaleDateString()}</p>
                          </div>
                       </div>
                       <a href={`http://${window.location.hostname}:5000${doc.ruta_archivo}`} target="_blank" rel="noopener noreferrer" className="flex items-center text-[10px] font-black text-blue-600 hover:bg-blue-100 bg-blue-50 px-5 py-3 rounded-xl transition-all uppercase tracking-widest">
                          <Download className="w-4 h-4 mr-2" /> Descargar
                       </a>
                    </div>
                 ))}
              </div>
           </div>

           {/* FALTAS */}
           <div className="bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-red-50 bg-red-50/50 flex items-center">
                 <div className="p-3 bg-red-100 rounded-2xl mr-4"><AlertTriangle className="w-6 h-6 text-red-600" /></div>
                 <h3 className="font-black text-red-800 uppercase text-xs tracking-widest">Historial Disciplinario</h3>
              </div>

              {isComando(user.rango) && (
                 <div className="p-8 bg-white border-b border-gray-50">
                    <form onSubmit={handleSubirFalta} className="space-y-6">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="md:col-span-2">
                             <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Descripción de la Falta</label>
                             <input type="text" value={motivoFalta} onChange={e => setMotivoFalta(e.target.value)} required className="w-full p-4 border-2 border-gray-50 rounded-2xl outline-none focus:border-red-500 font-bold" placeholder="EJ: INASISTENCIA SIN JUSTIFICATIVO MÉDICO" />
                          </div>
                          <div>
                             <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Fecha del Suceso</label>
                             <input type="date" value={fechaFalta} onChange={e => setFechaFalta(e.target.value)} required className="w-full p-4 border-2 border-gray-50 rounded-2xl outline-none focus:border-red-500 font-bold" />
                          </div>
                          <div>
                             <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Soporte Escaneado</label>
                             <input type="file" accept=".pdf,image/*" onChange={e => setActaFalta(e.target.files[0])} className="w-full text-xs font-bold text-slate-400" />
                          </div>
                       </div>
                       <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-4 rounded-2xl transition-all shadow-xl shadow-red-100 text-[10px] uppercase tracking-widest flex items-center justify-center">
                          <AlertTriangle className="w-4 h-4 mr-3" /> Certificar Incidencia Disciplinaria
                       </button>
                    </form>
                 </div>
              )}

              <div className="divide-y divide-gray-50">
                 {faltas.length === 0 ? (
                    <div className="p-16 text-center text-slate-300 font-black uppercase text-[10px] tracking-widest italic">Personal sin registros de faltas</div>
                 ) : faltas.map(falta => (
                    <div key={falta.id} className="p-8 hover:bg-red-50/20 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-6">
                       <div>
                          <p className="font-black text-slate-900 uppercase text-sm tracking-tight">{falta.motivo}</p>
                          <div className="flex items-center text-[10px] font-black text-red-400 uppercase tracking-widest mt-2">
                             <Calendar className="w-3 h-3 mr-2" /> Falta cometida el {new Date(falta.fecha_falta).toLocaleDateString()}
                          </div>
                       </div>
                       {falta.ruta_acta && (
                          <a href={`http://${window.location.hostname}:5000${falta.ruta_acta}`} target="_blank" rel="noopener noreferrer" className="flex items-center text-[10px] font-black text-red-600 hover:bg-red-100 bg-red-50 px-6 py-3 rounded-xl transition-all uppercase tracking-widest border border-red-100">
                             <Download className="w-4 h-4 mr-2" /> Ver Acta
                          </a>
                       )}
                    </div>
                 ))}
              </div>
           </div>
        </div>
      </div>

      {/* MODAL FALTANTES */}
      {showMissingModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
            <div className="bg-slate-900 p-8 flex items-center justify-between text-white">
              <h3 className="font-black uppercase text-xs tracking-widest flex items-center"><ListChecks className="w-6 h-6 mr-3 text-blue-400" /> Auditoría</h3>
              <button onClick={() => setShowMissingModal(false)} className="hover:bg-white/20 p-2 rounded-full transition-all"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-10">
              {getFaltantes().length === 0 ? (
                <div className="text-center space-y-6">
                  <div className="w-20 h-20 bg-emerald-100 rounded-[30px] flex items-center justify-center mx-auto"><Shield className="w-10 h-10 text-emerald-600" /></div>
                  <div>
                    <p className="font-black uppercase text-slate-900 text-lg tracking-tight">Expediente al 100%</p>
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-2">Certificado por RRHH</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">Documentos pendientes por consignar:</p>
                  {getFaltantes().map((doc, idx) => (
                    <div key={idx} className="flex items-center text-xs font-black text-slate-700 bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 uppercase tracking-tight">
                      <AlertTriangle className="w-4 h-4 mr-3 text-amber-500" /> {doc}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-8 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button onClick={() => setShowMissingModal(false)} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-black transition-all">Entendido</button>
            </div>
          </div>
        </div>
      )}

      {/* PDF TEMPLATE */}
      <div ref={pdfRef} className="absolute top-[-9999px] left-[-9999px] w-[800px] p-10 bg-white text-black font-sans">
        <div className="flex items-center justify-between border-b-8 border-slate-900 pb-8 mb-10">
           <img src="/logo.jpg" alt="Logo" className="w-32 h-32 object-contain" />
           <div className="text-right">
              <h1 className="text-4xl font-black uppercase leading-none">Hoja de Vida</h1>
              <p className="text-xl font-black text-slate-400 mt-2">Cuerpo de Bomberos • INPARQUES</p>
           </div>
        </div>
        <div className="grid grid-cols-2 gap-12 mb-12">
           <div className="space-y-4">
              <p className="text-xs font-black text-slate-400 uppercase underline mb-4">Datos del Funcionario</p>
              <p className="text-lg"><strong>Cédula:</strong> V-{funcionario.cedula}</p>
              <p className="text-lg"><strong>Nombres:</strong> {funcionario.nombre} {funcionario.apellido}</p>
              <p className="text-lg"><strong>Rango:</strong> {funcionario.rango}</p>
              <p className="text-lg"><strong>Código:</strong> {funcionario.codigo_funcionario}</p>
           </div>
           <div className="space-y-4">
              <p className="text-xs font-black text-slate-400 uppercase underline mb-4">Estatus Técnico</p>
              <p className="text-lg"><strong>Adscripción:</strong> {funcionario.unidad || '---'}</p>
              <p className="text-lg"><strong>Estado:</strong> {funcionario.estatus}</p>
           </div>
        </div>
        <div className="mt-10">
           <h3 className="text-xl font-black uppercase mb-6 bg-slate-100 p-4 border-l-8 border-slate-900">Auditoría Legal de Expediente</h3>
           <table className="w-full border-collapse">
              <thead>
                 <tr className="border-b-2 border-black">
                    <th className="p-4 text-left font-black uppercase text-sm">Documento Requerido</th>
                    <th className="p-4 text-center font-black uppercase text-sm">Validación RRHH</th>
                 </tr>
              </thead>
              <tbody>
                 {documentosRequeridos.map(doc => {
                    const subido = expedientes.some(e => e.tipo_documento === doc);
                    return (
                       <tr key={doc} className="border-b border-gray-200">
                          <td className="p-4 font-bold">{doc}</td>
                          <td className={`p-4 text-center font-black ${subido ? 'text-green-600' : 'text-red-600'}`}>{subido ? '[ ENTREGADO ]' : '[ FALTANTE ]'}</td>
                       </tr>
                    );
                 })}
              </tbody>
           </table>
        </div>
      </div>
    </div>
  );
};

export default PerfilFuncionario;
