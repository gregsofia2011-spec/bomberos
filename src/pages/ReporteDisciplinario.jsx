import React, { useState, useEffect } from 'react';
import { Search, FileSpreadsheet, FileText, AlertTriangle, Filter, Users, Calendar } from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useUI } from '../context/UIContext';

const ReporteDisciplinario = () => {
  const { showAlert } = useUI();
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      let url = `http://${window.location.hostname}:5000/api/reporte-disciplinario`;
      if (fechaInicio && fechaFin) {
        url += `?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error('Error al obtener los datos');
      const json = await res.json();
      setData(json);
    } catch (err) {
      setErrorMsg('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleFiltrar = (e) => {
    e.preventDefault();
    if ((fechaInicio && !fechaFin) || (!fechaInicio && fechaFin)) {
      setErrorMsg('Debe especificar ambas fechas o dejarlas vacías.');
      return;
    }
    fetchData();
  };

  const handleLimpiarFiltros = () => {
    setFechaInicio('');
    setFechaFin('');
    fetchData();
  };

  // --- EXPORTAR A EXCEL ---
  const exportToExcel = () => {
    if (data.length === 0) return showAlert('No hay datos para exportar.', 'warning');
    
    const formattedData = data.map(item => ({
      'Cédula': `V-${item.cedula}`,
      'Nombres y Apellidos': `${item.nombre} ${item.apellido}`,
      'Jerarquía': item.rango,
      'Total Boletas / Faltas': item.total_boletas,
      'Fecha Última Falta': item.ultima_falta ? new Date(item.ultima_falta).toLocaleDateString('es-VE') : 'N/A'
    }));

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reporte Disciplinario");
    
    const fileName = `Reporte_Disciplinario_Ascensos_${new Date().toISOString().slice(0,10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    showAlert('Excel generado exitosamente', 'success');
  };

  // --- EXPORTAR A PDF ---
  const exportToPDF = () => {
    if (data.length === 0) return showAlert('No hay datos para exportar.', 'warning');
    
    const doc = new jsPDF('p', 'mm', 'a4');
    
    // Membrete Superior
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100);
    doc.text("INSTITUTO NACIONAL DE PARQUES", 14, 15);
    doc.text("CUERPO DE BOMBEROS FORESTALES", 14, 20);
    doc.text("COMANDANCIA GENERAL", 14, 25);
    
    // Título Principal
    doc.setFontSize(16);
    doc.setTextColor(150, 20, 20); // Rojo Inparques
    doc.text("REPORTE DE ANTECEDENTES DISCIPLINARIOS", 105, 40, null, null, "center");
    doc.setFontSize(12);
    doc.text("PARA PROCESO DE EVALUACIÓN Y ASCENSOS", 105, 47, null, null, "center");

    // Filtros aplicados
    doc.setFontSize(10);
    doc.setTextColor(50);
    doc.setFont("helvetica", "normal");
    let filterText = "Período Evaluado: Histórico Completo";
    if (fechaInicio && fechaFin) {
      filterText = `Período Evaluado: ${new Date(fechaInicio).toLocaleDateString('es-VE')} al ${new Date(fechaFin).toLocaleDateString('es-VE')}`;
    }
    doc.text(filterText, 14, 58);
    
    doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString('es-VE')}`, 196, 58, null, null, "right");

    // Tabla de Datos
    const tableColumn = ["Cédula", "Funcionario", "Jerarquía", "Faltas", "Última Falta"];
    const tableRows = [];

    data.forEach(item => {
      const rowData = [
        `V-${item.cedula}`,
        `${item.nombre} ${item.apellido}`,
        item.rango,
        item.total_boletas.toString(),
        item.ultima_falta ? new Date(item.ultima_falta).toLocaleDateString('es-VE') : 'N/A'
      ];
      tableRows.push(rowData);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 63,
      theme: 'grid',
      headStyles: { fillColor: [153, 27, 27], textColor: 255, halign: 'center' }, // Color bg-red-800
      columnStyles: {
        0: { cellWidth: 30, halign: 'center' },
        1: { cellWidth: 60 },
        2: { cellWidth: 40 },
        3: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
        4: { cellWidth: 35, halign: 'center' },
      },
      alternateRowStyles: { fillColor: [249, 250, 251] }, // bg-gray-50
      margin: { top: 60 }
    });

    // Firma (espacio)
    const finalY = doc.lastAutoTable.finalY || 65;
    doc.setFont("helvetica", "bold");
    doc.text("___________________________________", 105, finalY + 40, null, null, "center");
    doc.text("COMANDANCIA GENERAL / RRHH", 105, finalY + 45, null, null, "center");
    doc.setFont("helvetica", "normal");
    doc.text("Sello y Firma", 105, finalY + 50, null, null, "center");

    doc.save(`Reporte_Ascensos_${new Date().toISOString().slice(0,10)}.pdf`);
    showAlert('PDF de ascensos generado', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center">
            <div className="w-14 h-14 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center mr-5">
              <AlertTriangle className="w-7 h-7 text-slate-600" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Antecedentes Disciplinarios</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Evaluación para procesos de ascenso y méritos.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={exportToExcel} disabled={data.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 border-2 border-slate-200 text-slate-700 hover:border-slate-800 hover:text-slate-900 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all disabled:opacity-30">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Excel
            </button>
            <button onClick={exportToPDF} disabled={data.length === 0}
              className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-black text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg transition-all hover:scale-105 disabled:opacity-30">
              <FileText className="w-4 h-4" /> Certificado PDF
            </button>
          </div>
        </div>
        <AlertTriangle className="absolute -right-8 -bottom-8 w-48 h-48 text-slate-100 opacity-30 rotate-12" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 sticky top-8">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-8 flex items-center">
              <Filter className="mr-2 w-4 h-4" /> Filtros de Tiempo
            </h3>
            <form onSubmit={handleFiltrar} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Desde (Fecha)</label>
                <div className="relative">
                   <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                   <input 
                    type="date" 
                    value={fechaInicio} 
                    onChange={e => setFechaInicio(e.target.value)} 
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-50 rounded-2xl focus:border-red-500 outline-none font-bold text-sm transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Hasta (Fecha)</label>
                <div className="relative">
                   <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                   <input 
                    type="date" 
                    value={fechaFin} 
                    onChange={e => setFechaFin(e.target.value)} 
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-50 rounded-2xl focus:border-red-500 outline-none font-bold text-sm transition-all"
                  />
                </div>
              </div>
              <div className="pt-4 space-y-3">
                <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-slate-200 transition-all flex items-center justify-center">
                  <Search className="w-4 h-4 mr-3" /> Aplicar Filtro
                </button>
                {(fechaInicio || fechaFin) && (
                  <button type="button" onClick={handleLimpiarFiltros} className="w-full bg-gray-100 text-gray-500 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-gray-200 transition-all">
                    Resetear
                  </button>
                )}
              </div>
            </form>
            {errorMsg && <p className="text-red-500 text-[10px] font-black uppercase mt-4 text-center">{errorMsg}</p>}
          </div>
        </div>

        {/* Results Main Area */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
              <h3 className="font-black text-gray-800 uppercase text-xs tracking-widest flex items-center">
                <Users className="w-5 h-5 mr-3 text-slate-400" /> Escalafón Disciplinario
              </h3>
              <span className="bg-red-50 text-red-600 text-[10px] font-black px-4 py-2 rounded-full border border-red-100 uppercase tracking-tighter">
                {data.length} Funcionarios Detectados
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="p-6 text-[10px] font-black uppercase tracking-widest">Identificación</th>
                    <th className="p-6 text-[10px] font-black uppercase tracking-widest">Funcionario</th>
                    <th className="p-6 text-[10px] font-black uppercase tracking-widest">Jerarquía</th>
                    <th className="p-6 text-[10px] font-black uppercase tracking-widest text-center">Faltas</th>
                    <th className="p-6 text-[10px] font-black uppercase tracking-widest text-center">Última Incidencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {loading ? (
                    <tr><td colSpan="5" className="p-20 text-center text-gray-400 font-black uppercase text-[10px] tracking-[0.3em] animate-pulse">Analizando expedientes...</td></tr>
                  ) : data.length === 0 ? (
                    <tr><td colSpan="5" className="p-20 text-center text-gray-400 font-black uppercase text-[10px] tracking-widest italic">Personal sin registros negativos en el período.</td></tr>
                  ) : (
                    data.map((item, idx) => (
                      <tr key={idx} className="hover:bg-red-50/30 transition-colors group">
                        <td className="p-6 text-xs font-black text-slate-400 uppercase tracking-tighter">V-{item.cedula}</td>
                        <td className="p-6 font-black text-slate-800 uppercase tracking-tight text-sm">{item.nombre} {item.apellido}</td>
                        <td className="p-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">{item.rango}</td>
                        <td className="p-6 text-center">
                          <span className="inline-block bg-white border border-red-200 text-red-600 font-black px-4 py-1 rounded-full text-xs shadow-sm group-hover:scale-110 transition-transform">
                            {item.total_boletas}
                          </span>
                        </td>
                        <td className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
                          {item.ultima_falta ? new Date(item.ultima_falta).toLocaleDateString('es-VE') : 'N/A'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReporteDisciplinario;
