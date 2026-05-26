import React, { useState, useEffect } from 'react';
import { Calendar, Users, Truck, FileText, Download, Search, Filter, Loader2, Shield, Clock, MapPin, Activity } from 'lucide-react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { useUI } from '../context/UIContext';

const ReporteDiario = () => {
  const { showAlert } = useUI();
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [seccionesData, setSeccionesData] = useState({});
  const [seccionActiva, setSeccionActiva] = useState(null);

  const fetchReporte = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/reporte-diario?fecha=${fecha}`);
      if (!res.ok) throw new Error('Error al obtener el reporte');
      const json = await res.json();
      setSeccionesData(json.secciones || {});
      
      const foundSecciones = Object.keys(json.secciones || {});
      if (foundSecciones.length > 0) {
        setSeccionActiva(foundSecciones[0]);
      } else {
        setSeccionActiva(null);
      }
    } catch (err) {
      console.error(err);
      showAlert('No se pudo cargar el reporte diario', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReporte();
  }, [fecha]);

  const activeData = seccionActiva ? seccionesData[seccionActiva] : { servicios: [], distribucion: [], roles: {} };

  const exportarPDF = () => {
    if (!seccionActiva) return;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(18);
    doc.setTextColor(185, 28, 28);
    doc.text('CUERPO DE BOMBEROS FORESTALES - INPARQUES', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(`REPORTE DIARIO DE OPERACIONES - SECCIÓN ${seccionActiva}`, pageWidth / 2, 30, { align: 'center' });
    doc.text(`FECHA: ${fecha}`, pageWidth / 2, 38, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text('1. INCIDENCIAS Y SERVICIOS REGISTRADOS', 20, 50);
    doc.line(20, 52, 190, 52);

    if (activeData.servicios.length > 0) {
      const tableData = activeData.servicios.map(s => [
        s.num_servicio,
        s.tipo_servicio,
        s.ubicacion,
        new Date(s.fecha).toLocaleDateString()
      ]);
      doc.autoTable({
        startY: 55,
        head: [['N° Servicio', 'Tipo', 'Ubicación', 'Fecha']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [185, 28, 28] }
      });
    } else {
      doc.setFont("helvetica", "italic");
      doc.text('No se registraron servicios en este periodo.', 25, 60);
    }

    let currentY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 15 : 70;
    doc.setFont("helvetica", "bold");
    doc.text('2. DISTRIBUCIÓN DE LA GUARDIA (PARQUE AUTOMOTOR)', 20, currentY);
    doc.line(20, currentY + 2, 190, currentY + 2);

    if (activeData.distribucion.length > 0) {
      const distData = activeData.distribucion.map(u => [
        u.placa,
        u.tipo,
        u.cmdte_nombre ? `${u.cmdte_rango} ${u.cmdte_nombre} ${u.cmdte_apellido}` : 'S/A',
        u.estatus
      ]);
      doc.autoTable({
        startY: currentY + 5,
        head: [['Placa', 'Tipo Unidad', 'Comandante', 'Estatus']],
        body: distData,
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59] }
      });
    } else {
      doc.setFont("helvetica", "italic");
      doc.text('No hay datos históricos de distribución para esta fecha.', 25, currentY + 10);
    }

    const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 40 : currentY + 40;
    doc.line(40, finalY, 90, finalY);
    doc.text('Firma Jefe de Sección', 45, finalY + 5);
    doc.line(120, finalY, 170, finalY);
    doc.text('Firma Supervisor de Guardia', 125, finalY + 5);

    doc.save(`Reporte_Diario_${fecha}_Seccion_${seccionActiva}.pdf`);
    showAlert('PDF generado correctamente', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white rounded-[40px] p-10 text-slate-900 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-black flex items-center uppercase tracking-tight">
              <FileText className="mr-4 w-10 h-10 text-red-600" /> 
              Reporte Diario de Operaciones
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Consolidado de Servicios y Distribución de Fuerza
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
            <div className="bg-slate-50 p-2 rounded-3xl border border-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 ml-3 text-slate-400" />
              <input 
                type="date" 
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="bg-transparent border-none outline-none font-black text-xs uppercase p-3"
              />
            </div>
            
            {Object.keys(seccionesData).length > 1 && (
              <div className="bg-slate-50 p-2 rounded-3xl border border-slate-100 flex items-center gap-2">
                <Shield className="w-4 h-4 ml-3 text-slate-400" />
                <select 
                  value={seccionActiva}
                  onChange={(e) => setSeccionActiva(e.target.value)}
                  className="bg-transparent border-none outline-none font-black text-xs uppercase p-3 pr-8 cursor-pointer"
                >
                  {Object.keys(seccionesData).map(s => (
                    <option key={s} value={s}>Sección {s}</option>
                  ))}
                </select>
              </div>
            )}

            <button 
              onClick={exportarPDF}
              disabled={!seccionActiva}
              className="bg-slate-900 text-white p-5 rounded-3xl hover:bg-black transition-all shadow-xl shadow-slate-200 active:scale-95 disabled:opacity-30"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {!loading && seccionActiva && (
        <div className="flex items-center gap-3 px-10">
          <div className="h-2 w-2 bg-red-600 rounded-full animate-pulse"></div>
          <p className="font-black text-slate-400 uppercase text-[10px] tracking-widest">
            Detectada: <span className="text-slate-900">Sección {seccionActiva} de Guardia</span>
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center">
                <Activity className="mr-2 w-4 h-4 text-red-500" /> Servicios y Salidas
              </h3>
              <span className="bg-red-50 text-red-600 px-4 py-1 rounded-full text-[10px] font-black uppercase">
                {activeData.servicios.length} Registros
              </span>
            </div>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
                <p className="font-black text-slate-300 uppercase tracking-widest text-[10px]">Cargando incidencias...</p>
              </div>
            ) : activeData.servicios.length === 0 ? (
              <div className="py-20 bg-slate-50 rounded-[30px] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
                <Search className="w-12 h-12 text-slate-200 mb-4" />
                <p className="font-black text-slate-400 uppercase text-[10px] tracking-widest">No hay servicios registrados para este día</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeData.servicios.map((s) => (
                  <div key={s.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 hover:bg-white hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase mb-1">{s.num_servicio}</p>
                        <h4 className="font-black text-slate-900 text-sm uppercase leading-tight">{s.tipo_servicio}</h4>
                      </div>
                      <div className="p-2 bg-white rounded-xl text-red-500 shadow-sm">
                        <MapPin className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="space-y-2">
                       <div className="flex items-center text-[10px] font-bold text-slate-500">
                          <MapPin className="w-3 h-3 mr-2 opacity-50" />
                          <span className="truncate">{s.ubicacion}</span>
                       </div>
                       <div className="flex items-center text-[10px] font-bold text-slate-500">
                          <Clock className="w-3 h-3 mr-2 opacity-50" />
                          <span>{new Date(s.fecha).toLocaleDateString()}</span>
                       </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {activeData.roles?.jefe_servicios_cedula && (
            <div className="bg-slate-900 p-8 rounded-[40px] text-white shadow-2xl">
              <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8">Nombramientos de la Guardia</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                    <Shield className="w-6 h-6 text-red-500" />
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-slate-500 uppercase">Jefe de Servicios</p>
                    <p className="font-bold text-sm">{activeData.roles.jefe_servicios_cedula}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-slate-500 uppercase">Cuartelero / Operador</p>
                    <p className="font-bold text-sm">{activeData.roles.cuartelero_cedula || 'No asignado'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 h-full">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8 flex items-center">
              <Truck className="mr-2 w-4 h-4 text-slate-900" /> Estado de Unidades
            </h3>

            {activeData.distribucion.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                  <Filter className="w-6 h-6 text-slate-200" />
                </div>
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-4">Historial de distribución no disponible para esta fecha</p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeData.distribucion.map((u) => (
                  <div key={u.id} className="p-4 bg-slate-50 rounded-3xl border border-slate-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-black uppercase text-slate-900">{u.placa}</span>
                      <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${u.estatus === 'Operativa' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                        {u.estatus}
                      </span>
                    </div>
                    <p className="text-[9px] font-bold text-slate-500 uppercase mb-3">{u.tipo}</p>
                    <div className="flex items-center gap-2">
                       <div className="w-6 h-6 bg-white rounded-lg flex items-center justify-center border border-slate-200">
                          <Users className="w-3 h-3 text-slate-400" />
                       </div>
                       <p className="text-[9px] font-black uppercase text-slate-700 truncate">
                          {u.cmdte_nombre ? `${u.cmdte_rango} ${u.cmdte_nombre}` : 'Sin Comandante'}
                       </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReporteDiario;
