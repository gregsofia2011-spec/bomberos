import React, { useState, useEffect, useRef } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Download, Clock, Shield, Flame, MapPin, Truck, Layout, FileText } from 'lucide-react';
import logoInparques from '../assets/logo.jpg';
import { useUI } from '../context/UIContext';
import SignatureCanvas from 'react-signature-canvas';
import { Crosshair } from 'lucide-react';

const PlanillaIncendio = ({ mandoEstado }) => {
  const isGuardiaCerrada = mandoEstado?.estatus_mando === 'Cerrado';
  const { showAlert } = useUI();
  const [unidadesDB, setUnidadesDB] = useState([]);
  const initialFormData = {
    nro_servicio: '',
    fecha: new Date().toISOString().split('T')[0],
    ubicacion: '',
    hora_reporte: '',
    hora_salida: '',
    hora_llegada: '',
    hora_control: '',
    hora_regreso: '',
    duracion_total: '0h 0m',
    tipo_incendio: '',
    tipo_vegetacion: '',
    hectareas: '',
    vehiculo_seleccionado: '',
    recursos_usados: [],
    descripcion: '',
    latitud: null,
    longitud: null,
    firma_jefe_seccion: null
  };
  const [formData, setFormData] = useState(initialFormData);
  const signatureRef = useRef(null);

  const opcionesRecursos = ["Herramientas Manuales", "Batifuegos", "Motobomba", "Corte", "Cisterna", "Apoyo Aéreo", "EPP"];

  useEffect(() => {
    const fetchVehiculos = async () => {
      try {
        const res = await fetch(`http://${window.location.hostname}:5000/api/unidades`);
        const data = await res.json();
        setUnidadesDB(data);
      } catch (e) {
        console.error("Error cargando vehículos:", e);
      }
    };
    fetchVehiculos();
  }, []);

  useEffect(() => {
    if (formData.hora_reporte && formData.hora_regreso) {
      const [h1, m1] = formData.hora_reporte.split(':').map(Number);
      const [h2, m2] = formData.hora_regreso.split(':').map(Number);
      let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
      if (diff < 0) diff += 1440;
      setFormData(prev => ({ ...prev, duracion_total: `${Math.floor(diff / 60)}h ${diff % 60}m` }));
    }
  }, [formData.hora_reporte, formData.hora_regreso]);

  const generarHTMLPDF = () => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Planilla Incendio</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; padding: 48px; background: white; color: black; width: 800px; margin: 0 auto; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #b91c1c; padding-bottom: 16px; margin-bottom: 24px; }
          .logo { width: 80px; height: 80px; object-fit: contain; }
          .titulo-principal { text-align: center; text-transform: uppercase; font-weight: bold; }
          .titulo-principal p:first-child { font-size: 10px; }
          .titulo-principal p:last-child { font-size: 20px; color: #b91c1c; }
          .servicio-box { border: 2px solid black; padding: 8px; text-align: center; min-width: 100px; }
          .servicio-box p:first-child { font-size: 8px; font-weight: bold; }
          .servicio-box p:last-child { font-size: 18px; font-weight: bold; }
          .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 24px; font-size: 14px; }
          .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; font-size: 11px; font-style: italic; }
          .seccion-titulo { font-size: 10px; font-weight: bold; background-color: #f3f4f6; padding: 4px; margin-bottom: 8px; text-transform: uppercase; }
          .detalles-siniestro { margin-bottom: 24px; }
          .relato { margin-bottom: 40px; min-height: 400px; }
          .relato-texto { font-size: 13px; text-align: justify; line-height: 1.5; }
          .firmas { display: grid; grid-template-columns: repeat(2, 1fr); gap: 80px; padding-top: 40px; }
          .firma { border-top: 1px solid black; text-align: center; font-size: 9px; font-weight: bold; padding-top: 8px; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${logoInparques}" class="logo" alt="logo" />
          <div class="titulo-principal">
            <p>Inparques - Bomberos Forestales</p>
            <p>Planilla de Registro de Incendio</p>
          </div>
          <div class="servicio-box">
            <p>SERVICIO NRO</p>
            <p>${formData.nro_servicio || '---'}</p>
          </div>
        </div>
        <div class="grid-2">
          <p><strong>FECHA:</strong> ${formData.fecha}</p>
          <p><strong>UBICACIÓN:</strong> ${formData.ubicacion}</p>
          <p><strong>UNIDAD:</strong> ${formData.vehiculo_seleccionado}</p>
          <p><strong>DURACIÓN:</strong> ${formData.duracion_total}</p>
        </div>
        <div class="detalles-siniestro">
          <div class="seccion-titulo">Detalles del Siniestro</div>
          <div class="grid-3">
            <p><strong>Veg:</strong> ${formData.tipo_vegetacion}</p>
            <p><strong>Hectáreas:</strong> ${formData.hectareas}</p>
            <p><strong>Recursos:</strong> ${formData.recursos_usados.join(', ')}</p>
          </div>
        </div>
        <div class="relato">
          <div class="seccion-titulo">Relato de las Operaciones</div>
          <div class="relato-texto">${formData.descripcion || 'Sin descripción'}</div>
        </div>
        <div class="firmas">
          <div class="firma">Jefe de Comisión</div>
          <div class="firma">Radio Operador</div>
        </div>
      </body>
      </html>
    `;
  };

  const exportarPDF = async () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.top = '-9999px';
    iframe.style.left = '-9999px';
    iframe.style.width = '800px';
    iframe.style.height = '600px';
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(generarHTMLPDF());
    iframe.contentDocument.close();
    await new Promise(resolve => setTimeout(resolve, 500));
    try {
      const canvas = await html2canvas(iframe.contentDocument.body, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Planilla_Incendio_${formData.nro_servicio || 'S-N'}.pdf`);
      showAlert('Planilla de incendio generada', 'success');
    } catch (error) {
      console.error("Error:", error);
      showAlert("Error al generar reporte", 'error');
    } finally {
      document.body.removeChild(iframe);
    }
  };

  const toggleRecurso = (r) => {
    const n = formData.recursos_usados.includes(r)
      ? formData.recursos_usados.filter(x => x !== r)
      : [...formData.recursos_usados, r];
    setFormData({ ...formData, recursos_usados: n });
  };

  const capturarUbicacion = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setFormData(prev => ({ 
          ...prev, 
          latitud: pos.coords.latitude, 
          longitud: pos.coords.longitude 
        }));
        showAlert('Coordenadas capturadas con éxito', 'success');
      }, (err) => {
        showAlert('Error al capturar ubicación. Verifique permisos.', 'error');
      });
    }
  };

  const guardarServicio = async () => {
    if (!formData.nro_servicio || !formData.ubicacion) {
      return showAlert('Complete los campos obligatorios', 'error');
    }

    const firmaData = signatureRef.current.isEmpty() ? null : signatureRef.current.getTrimmedCanvas().toDataURL('image/png');
    
    const payload = {
      ...formData,
      firma_jefe_seccion: firmaData,
      usuario_cedula: JSON.parse(localStorage.getItem('usuario'))?.cedula
    };

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/incendios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        showAlert(`Servicio #${data.num_servicio} guardado. Formulario limpiado.`, 'success');
        setFormData({ ...initialFormData, fecha: new Date().toISOString().split('T')[0] });
        if (signatureRef.current) signatureRef.current.clear();
      } else {
        throw new Error(data.error || 'Error al guardar el servicio');
      }
    } catch (e) {
      console.error(e);
      showAlert(e.message || 'Error de conexión', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-10 text-slate-900 shadow-2xl border border-white/10 relative overflow-hidden glass">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold flex items-center uppercase tracking-tight dark:text-white">
              <Flame className="mr-3 w-7 h-7 text-red-600" /> 
              Planilla de Incendio
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Registro Técnico de Operaciones de Combate Forestal
            </p>
          </div>
          <button onClick={exportarPDF} className="w-full md:w-auto flex items-center justify-center bg-slate-900 text-white font-black py-5 px-10 rounded-3xl transition-all shadow-xl hover:bg-black active:scale-95 text-xs uppercase tracking-widest">
            <Download className="w-5 h-5 mr-3" /> Generar Documento
          </button>
        </div>
        <Flame className="absolute -right-10 -bottom-10 w-64 h-64 text-red-50 opacity-20 rotate-12" />
      </div>

      {isGuardiaCerrada && (
        <div className="bg-amber-50 border-2 border-amber-100 p-6 rounded-3xl flex items-center gap-4 shadow-sm animate-pulse">
          <div className="bg-amber-100 p-3 rounded-2xl">
            <Shield className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <p className="text-amber-900 font-black uppercase text-xs tracking-tight">Sistema en Modo Lectura</p>
            <p className="text-amber-600 font-bold text-[10px] uppercase tracking-widest mt-1">La guardia ha sido cerrada. Debe esperar a que el Jefe de Sección abra el nuevo mando para registrar servicios.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Main Form Content */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Ubicación del Siniestro</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                    <input type="text" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-bold text-sm transition-all" value={formData.ubicacion} onChange={e => setFormData({ ...formData, ubicacion: e.target.value })} disabled={isGuardiaCerrada} placeholder="Ej: Sector Galindo / Waraira Repano" />
                  </div>
                  <button onClick={capturarUbicacion} disabled={isGuardiaCerrada} className="bg-slate-900 text-white p-4 rounded-2xl hover:bg-black transition-all">
                    <Crosshair className="w-5 h-5" />
                  </button>
                </div>
                {formData.latitud && (
                  <p className="text-[8px] font-bold text-emerald-600 mt-2 ml-1 uppercase tracking-widest">
                    GPS: {formData.latitud.toFixed(6)}, {formData.longitud.toFixed(6)}
                  </p>
                )}
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Unidad de Combate</label>
                <div className="relative">
                   <Truck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                   <select className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-black text-[10px] uppercase tracking-widest transition-all" value={formData.vehiculo_seleccionado} onChange={e => setFormData({ ...formData, vehiculo_seleccionado: e.target.value })} disabled={isGuardiaCerrada}>
                      <option value="">Seleccione Placa...</option>
                      {unidadesDB.map((u, i) => <option key={i} value={u.placa}>{u.tipo} • {u.placa}</option>)}
                   </select>
                </div>
              </div>
            </div>

            <div className="bg-slate-50/50 dark:bg-slate-800/50 p-8 rounded-[2rem] border border-white/5 backdrop-blur-md">
               <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center">
                  <Clock className="mr-2 w-4 h-4 text-red-500" /> Cronometría del Servicio
               </h3>
               <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {['hora_reporte', 'hora_salida', 'hora_llegada', 'hora_control', 'hora_regreso'].map((f) => (
                    <div key={f}>
                      <p className="text-[8px] font-bold text-slate-400 uppercase mb-2 ml-1">{f.replace('hora_', '').replace('_', ' ')}</p>
                      <input type="time" className="w-full p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs outline-none focus:border-red-500 transition-all shadow-sm" onChange={e => setFormData({ ...formData, [f]: e.target.value })} disabled={isGuardiaCerrada} />
                    </div>
                  ))}
               </div>
               <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700 flex justify-end items-center gap-4">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tiempo Total:</p>
                  <p className="text-3xl font-black text-red-600 drop-shadow-sm">{formData.duracion_total}</p>
               </div>
            </div>

            <div className="space-y-4">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1 flex items-center">
                  <FileText className="w-3 h-3 mr-2" /> Relato Operacional
               </label>
               <textarea className="w-full h-64 p-6 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-medium text-sm leading-relaxed transition-all resize-none" value={formData.descripcion} onChange={e => setFormData({ ...formData, descripcion: e.target.value })} disabled={isGuardiaCerrada} placeholder="Escriba detalladamente el desarrollo de las operaciones..." />
            </div>

            <div className="pt-8 border-t border-slate-100">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 block flex items-center">
                  <Shield className="w-3 h-3 mr-2" /> Firma Digital del Jefe de Comisión
               </label>
               <div className="bg-slate-50 rounded-3xl p-4 border-2 border-dashed border-slate-200">
                  <SignatureCanvas 
                    ref={signatureRef}
                    penColor='black'
                    canvasProps={{className: 'w-full h-48 signature-canvas'}} 
                  />
               </div>
               <div className="flex justify-between mt-4">
                  <button onClick={() => signatureRef.current.clear()} className="text-[9px] font-black text-slate-400 uppercase tracking-widest hover:text-red-500 transition-colors">Limpiar Firma</button>
                  <p className="text-[9px] font-bold text-slate-300 italic">La firma digital tiene validez legal institucional</p>
               </div>
            </div>

            <div className="pt-8">
               <button 
                  onClick={guardarServicio} 
                  disabled={isGuardiaCerrada}
                  className="w-full bg-emerald-600 text-white font-black py-6 rounded-[2rem] shadow-xl shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all text-xs uppercase tracking-[0.2em]"
               >
                  Finalizar y Guardar Reporte
               </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
           <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block ml-1">Referencia del Servicio</label>
              <div className="relative">
                 <Layout className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                 <input type="text" className="w-full pl-12 pr-4 py-4 bg-slate-900 text-white rounded-2xl outline-none font-black text-sm transition-all focus:ring-4 focus:ring-red-100" value={formData.nro_servicio} onChange={e => setFormData({ ...formData, nro_servicio: e.target.value })} disabled={isGuardiaCerrada} placeholder="EJ: 001-2026" />
              </div>
           </div>

           <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-8">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Especificaciones</h3>
              <div className="space-y-6">
                 <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase block mb-2 ml-1">Área Afectada (Hectáreas)</label>
                    <input type="text" className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-slate-800 outline-none focus:border-red-500" value={formData.hectareas} onChange={e => setFormData({ ...formData, hectareas: e.target.value })} disabled={isGuardiaCerrada} placeholder="0.00" />
                 </div>
                 <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase block mb-2 ml-1">Densidad de Vegetación</label>
                    <select className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-[10px] uppercase tracking-widest outline-none focus:border-red-500" value={formData.tipo_vegetacion} onChange={e => setFormData({ ...formData, tipo_vegetacion: e.target.value })} disabled={isGuardiaCerrada}>
                      <option value="">Seleccionar...</option>
                      <option value="Baja">Baja (Gramíneas)</option>
                      <option value="Media">Media (Arbustiva)</option>
                      <option value="Alta">Alta (Arbórea)</option>
                    </select>
                 </div>
              </div>
           </div>

           <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Logística y Equipo</h3>
              <div className="grid grid-cols-1 gap-2">
                 {opcionesRecursos.map(r => (
                    <button key={r} onClick={() => !isGuardiaCerrada && toggleRecurso(r)} disabled={isGuardiaCerrada} className={`flex items-center justify-between p-4 rounded-2xl text-[10px] font-black uppercase tracking-tight transition-all border ${formData.recursos_usados.includes(r) ? 'bg-red-50 border-red-200 text-red-600' : 'bg-slate-50 border-slate-100 text-slate-400'} ${isGuardiaCerrada ? 'cursor-not-allowed opacity-50' : ''}`}>
                       {r}
                       <div className={`w-4 h-4 rounded-full border-2 ${formData.recursos_usados.includes(r) ? 'bg-red-500 border-red-500' : 'border-slate-200'}`}></div>
                    </button>
                 ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default PlanillaIncendio;
