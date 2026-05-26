import React, { useState, useEffect } from 'react';
import { Search, Loader2, Download, History, Filter, FileText, Calendar, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useUI } from '../context/UIContext';
import logoSrc from '../assets/logo.jpg';
import logoinparqueSrc from '../assets/logo_inparques.png';

const Historial = () => {
  const { showAlert } = useUI();
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    fetchServicios();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const fetchServicios = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/servicios`);
      if (!response.ok) throw new Error('Error al obtener datos');
      const data = await response.json();
      setServicios(data);
    } catch (err) {
      console.error(err);
      showAlert('Error al conectar con la base de datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = (servicio) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const d = servicio.detalles || {};
    const W = 210; // page width
    const margin = 18;
    const col = W - margin * 2;
    const logoIzquierdo = logoSrc;
    const logoDerecho = logoinparqueSrc;
    let y = 0;

    // ── Paleta de colores por tipo de servicio ────────────────────────
    const colorMap = {
      'Incendio Forestal': { r: 194, g: 65, b: 12 },  // orange-700
      'Prehospitalaria': { r: 190, g: 18, b: 60 },  // rose-700
      'Rescate y Otros': { r: 29, g: 78, b: 216 },  // blue-700
      'Servicios Varios': { r: 5, g: 150, b: 105 },  // emerald-600
    };
    const clr = colorMap[servicio.tipo_servicio] || { r: 30, g: 41, b: 59 };

    // ── HEADER BAR ────────────────────────────────────────────────────
    doc.setFillColor(clr.r, clr.g, clr.b);
    doc.rect(0, 0, W, 32, 'F');

    // 2. AGREGAR IMÁGENES EN LAS ESQUINAS
    // Sintaxis: doc.addImage(imgData, format, x, y, width, height)
    // Esquina Izquierda
    doc.addImage(logoIzquierdo, 'PNG', 10, 5, 22, 22);

    // Esquina Derecha (W - margen - ancho_imagen)
    doc.addImage(logoDerecho, 'PNG', W - 32, 5, 22, 22);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('INPARQUES — CUERPO DE BOMBEROS FORESTALES', W / 2, 12, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Sistema Integrado de Gestión Operativa · Planilla Oficial', W / 2, 19, { align: 'center' });

    // Tipo de servicio badge
    doc.setFillColor(255, 255, 255, 0.15);
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.4);
    // doc.roundedRect(margin, 23, col, 7, 1.5, 1.5, 'S');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(`REPORTE DE SERVICIO: ${servicio.tipo_servicio?.toUpperCase() || 'N/A'}`, W / 2, 27.5, { align: 'center' });

    y = 40;

    // ── RESUMEN SUPERIOR (grid 3 cols) ────────────────────────────────
    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, col, 22, 2, 2, 'FD');

    const fecha = servicio.fecha ? new Date(servicio.fecha + 'T00:00:00').toLocaleDateString('es-VE', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';
    const metaItems = [
      { label: 'N° Servicio', value: servicio.num_servicio || '—' },
      { label: 'Fecha', value: fecha },
      { label: 'Sección', value: servicio.seccion || 'N/D' },
      { label: 'Unidad', value: servicio.unidad || 'N/D' },
      { label: 'Ubicación', value: servicio.ubicacion || '—' },
      { label: 'Hora Salida', value: servicio.hora_salida || 'N/D' },
    ];

    const cellW = col / 3;
    metaItems.forEach((item, i) => {
      const cx = margin + (i % 3) * cellW + 4;
      const cy = y + (i < 3 ? 7 : 15);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.text(item.label.toUpperCase(), cx, cy);
      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.text(String(item.value), cx, cy + 5);
    });

    y += 28;

    // ── Función helper para sección con título ─────────────────────────
    const drawSection = (title, accentClr) => {
      doc.setFillColor(accentClr?.r ?? clr.r, accentClr?.g ?? clr.g, accentClr?.b ?? clr.b);
      doc.rect(margin, y, 3, 6, 'F');
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(title, margin + 6, y + 4.5);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin + 6 + doc.getTextWidth(title) + 2, y + 2.5, margin + col, y + 2.5);
      y += 9;
    };

    // ── Función helper para fila de dato ──────────────────────────────
    const drawRow = (label, value, colOffset = 0, halfWidth = false) => {
      const xL = margin + colOffset;
      const valX = xL + 32;
      const maxW = halfWidth ? col / 2 - 34 : col - 32;
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text(label + ':', xL, y);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(String(value), maxW);
      doc.text(lines, valX, y);
      y += lines.length * 5 + 1.5;
      if (y > 268) { doc.addPage(); y = 20; }
    };

    // ── SECCIÓN: IDENTIFICACIÓN DEL PACIENTE ──────────────────────────
    if (servicio.tipo_servicio === 'Prehospitalaria') {
      drawSection('IDENTIFICACIÓN DEL PACIENTE');

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, col, 22, 1.5, 1.5, 'FD');

      const patData = [
        { label: 'Nombre', value: d.paciente_nombre || '—' },
        { label: 'Cédula', value: d.paciente_cedula || '—' },
        { label: 'Edad', value: d.paciente_edad ? `${d.paciente_edad} años` : '—' },
        { label: 'Sexo', value: d.paciente_sexo === 'M' ? 'Masculino' : d.paciente_sexo === 'F' ? 'Femenino' : '—' },
      ];

      const patW = col / 4;
      patData.forEach((p, i) => {
        const px = margin + i * patW + 3;
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'bold');
        doc.text(p.label.toUpperCase(), px, y + 7);
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text(String(p.value), px, y + 15);
      });
      y += 28;

      // ── SIGNOS VITALES ───────────────────────────────────────────────
      drawSection('EVALUACIÓN CLÍNICA');

      // Tabla de signos vitales
      const vitals = [
        { label: 'Pulso', value: d.signos_pulso ? `${d.signos_pulso} lpm` : '—' },
        { label: 'Resp.', value: d.signos_resp ? `${d.signos_resp} rpm` : '—' },
        { label: 'P.A.', value: d.signos_pa ? `${d.signos_pa} mmHg` : '—' },
        { label: 'Glasgow', value: d.glasgow_total ? `${d.glasgow_total}/15` : '—' },
      ];

      const vitW = col / 4;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, col, 18, 1.5, 1.5, 'FD');

      vitals.forEach((v, i) => {
        const vx = margin + i * vitW + 3;
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'bold');
        doc.text(v.label, vx, y + 6);
        doc.setTextColor(clr.r, clr.g, clr.b);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text(String(v.value), vx, y + 14);
      });
      y += 23;

      // Glasgow detalle
      if (d.glasgow_ocular || d.glasgow_verbal || d.glasgow_motora) {
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.text(`Ocular: ${d.glasgow_ocular || 0}  ·  Verbal: ${d.glasgow_verbal || 0}  ·  Motora: ${d.glasgow_motora || 0}`, margin + 4, y);
        y += 6;
      }

      // Pupilas
      const pupData = [];
      if (d.pupilas_izq_reaccion) pupData.push(`Ojo Izq — Reacción: ${d.pupilas_izq_reaccion}, Dilatación: ${d.pupilas_izq_dilatacion || '—'}`);
      if (d.pupilas_der_reaccion) pupData.push(`Ojo Der — Reacción: ${d.pupilas_der_reaccion}, Dilatación: ${d.pupilas_der_dilatacion || '—'}`);
      if (pupData.length) {
        pupData.forEach(p => drawRow('Pupilas', p));
      }

      // ── TRAUMA Y LESIONES ──────────────────────────────────────────
      drawSection('LOCALIZACIÓN DEL TRAUMA Y LESIONES');

      const traumaZones = [];
      if (d.trauma_cabeza) traumaZones.push('Cabeza');
      if (d.trauma_torax) traumaZones.push('Tórax');
      if (d.trauma_abdomen) traumaZones.push('Abdomen');
      if (d.trauma_extremidades) traumaZones.push('Extremidades');

      drawRow('Zonas afectadas', traumaZones.length ? traumaZones.join(', ') : 'Sin trauma registrado');

      if (Array.isArray(d.lesiones) && d.lesiones.length) {
        drawRow('Lesiones', d.lesiones.join('  ·  '));
      }

      // ── TRATAMIENTO ────────────────────────────────────────────────
      drawSection('TRATAMIENTO APLICADO');

      if (Array.isArray(d.tratamientos) && d.tratamientos.length) {
        drawRow('Procedimientos', d.tratamientos.join('  ·  '));
      }
      if (d.oxigeno_lpm) drawRow('Oxígeno', `${d.oxigeno_lpm} L.P.M.`);
      if (d.otros_tratamiento) drawRow('Otros', d.otros_tratamiento);

      // ── TRANSFERENCIA ──────────────────────────────────────────────
      drawSection('TRANSFERENCIA Y DIAGNÓSTICO');
      if (d.transporte_tipo) drawRow('Transporte', d.transporte_tipo);
      if (d.estado_entrega) drawRow('Estado entrega', d.estado_entrega);
      if (d.hora_entrega_diag) drawRow('Hora entrega', d.hora_entrega_diag);
      if (d.recibido_por) drawRow('Recibido por', d.recibido_por);
      if (d.hospital_receptor) drawRow('Centro receptor', d.hospital_receptor);
    }

    // ── DESCRIPCIÓN GENERAL ────────────────────────────────────────────
    drawSection('DESCRIPCIÓN DEL SERVICIO');
    const descLines = doc.splitTextToSize(servicio.descripcion || 'Sin descripción registrada.', col - 4);
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(descLines, margin + 4, y);
    y += descLines.length * 5 + 6;

    if (y > 250) { doc.addPage(); y = 20; }

    // ── RESPONSABLES ───────────────────────────────────────────────────
    if (d.responsable1_nombre || d.responsable2_nombre) {
      drawSection('RESPONSABLES DE LA ATENCIÓN');
      if (d.responsable1_nombre) drawRow('Resp. 1', `${d.responsable1_nombre}${d.responsable1_doc ? ' · C.I: ' + d.responsable1_doc : ''}`);
      if (d.responsable2_nombre) drawRow('Resp. 2', `${d.responsable2_nombre}${d.responsable2_doc ? ' · C.I: ' + d.responsable2_doc : ''}`);
      y += 3;
    }

    // ── FIRMAS ─────────────────────────────────────────────────────────
    if (y > 245) { doc.addPage(); y = 20; }
    y += 8;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    const sigW = 55;
    const sigPositions = [margin + 5, W / 2 - sigW / 2, W - margin - sigW - 5];
    const sigLabels = ['Jefe de Comisión', 'Supervisor de Guardia', 'Comandante'];
    sigPositions.forEach((sx, i) => {
      doc.line(sx, y, sx + sigW, y);
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.text(sigLabels[i], sx + sigW / 2, y + 4, { align: 'center' });
    });
    y += 10;

    // ── FOOTER + MARCA DE AGUA ──────────────────────────────────────────
    const pageCount = doc.internal.getNumberOfPages();

    // Convertir logo a base64 usando un canvas temporal
    const addWatermarks = () => {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const base64 = canvas.toDataURL('image/jpeg');

          for (let p = 1; p <= pageCount; p++) {
            doc.setPage(p);

            // Calcular proporciones originales para no deformar
            const maxWmSize = 110;
            const ratio = img.naturalWidth / img.naturalHeight;
            let wmW = maxWmSize;
            let wmH = maxWmSize / ratio;
            if (wmH > maxWmSize) {
              wmH = maxWmSize;
              wmW = maxWmSize * ratio;
            }

            // Centrado en A4 (210x297)
            const wmX = (W - wmW) / 2;
            const wmY = (297 - wmH) / 2;

            // Guardar estado gráfico actual y aplicar transparencia
            doc.saveGraphicsState();
            doc.setGState(new doc.GState({ opacity: 0.10 }));
            doc.addImage(base64, 'JPEG', wmX, wmY, wmW, wmH);
            doc.restoreGraphicsState();

            // Footer bar
            doc.setFillColor(clr.r, clr.g, clr.b);
            doc.rect(0, 290, W, 7, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(6);
            doc.setFont('helvetica', 'normal');
            doc.text(`INPARQUES — Bomberos Forestales · Documento oficial generado el ${new Date().toLocaleString('es-VE')}`, W / 2, 294.5, { align: 'center' });
            doc.text(`Pág. ${p} / ${pageCount}`, W - margin, 294.5, { align: 'right' });
          }

          doc.save(`APH_Servicio_${servicio.num_servicio || 'S-N'}.pdf`);
          showAlert('Documento PDF generado correctamente', 'success');
          resolve();
        };
        img.onerror = () => {
          // Si falla la carga del logo, guardar sin marca de agua
          for (let p = 1; p <= pageCount; p++) {
            doc.setPage(p);
            doc.setFillColor(clr.r, clr.g, clr.b);
            doc.rect(0, 290, W, 7, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(6);
            doc.text(`INPARQUES — Bomberos Forestales · Documento oficial generado el ${new Date().toLocaleString('es-VE')}`, W / 2, 294.5, { align: 'center' });
            doc.text(`Pág. ${p} / ${pageCount}`, W - margin, 294.5, { align: 'right' });
          }
          doc.save(`APH_Servicio_${servicio.num_servicio || 'S-N'}.pdf`);
          showAlert('Documento PDF generado correctamente', 'success');
          resolve();
        };
        img.src = logoSrc;
      });
    };

    addWatermarks();
  };


  const filteredServicios = servicios.filter(servicio =>
    (servicio.tipo_servicio && servicio.tipo_servicio.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (servicio.ubicacion && servicio.ubicacion.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (servicio.num_servicio && servicio.num_servicio.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentServicios = filteredServicios.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredServicios.length / itemsPerPage);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white rounded-[40px] p-10 text-slate-900 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-black flex items-center uppercase tracking-tight">
              <History className="mr-4 w-10 h-10 text-red-600" />
              Historial de Servicios
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Archivo Central de Operaciones y Despliegues
            </p>
          </div>
          <div className="relative w-full md:w-80 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-red-600 transition-colors" />
            <input
              type="text"
              placeholder="BUSCAR CORRELATIVO..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-black text-[10px] uppercase tracking-widest focus:bg-white focus:border-red-500 transition-all shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="w-12 h-12 text-red-600 animate-spin" />
            <p className="font-black text-slate-300 uppercase tracking-widest text-xs">Sincronizando Archivos...</p>
          </div>
        ) : currentServicios.length === 0 ? (
          <div className="col-span-full py-20 bg-slate-50 rounded-[40px] border-4 border-dashed border-slate-100 flex flex-col items-center justify-center text-center">
            <Filter className="w-16 h-16 text-slate-200 mb-6" />
            <h4 className="text-xl font-black text-slate-300 uppercase tracking-widest">Sin Coincidencias</h4>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-4">No se encontraron registros para el criterio de búsqueda solicitado.</p>
          </div>
        ) : currentServicios.map((servicio) => (
          <div key={servicio.id} className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 hover:shadow-xl hover:border-red-100 transition-all group relative overflow-hidden">
            <div className={`absolute top-0 right-0 w-24 h-24 rounded-bl-[60px] opacity-10 transition-all group-hover:scale-110 ${servicio.tipo_servicio === 'Incendio Forestal' ? 'bg-orange-500' :
              servicio.tipo_servicio === 'Prehospitalaria' ? 'bg-rose-500' : 'bg-blue-500'
              }`}></div>

            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Correlativo</p>
                <h4 className="font-black text-slate-900 text-lg uppercase tracking-tighter">{servicio.num_servicio}</h4>
              </div>
              <div className={`p-3 rounded-2xl ${servicio.tipo_servicio === 'Incendio Forestal' ? 'bg-orange-50 text-orange-600' :
                servicio.tipo_servicio === 'Prehospitalaria' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'
                }`}>
                <FileText className="w-5 h-5" />
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex items-center text-slate-500">
                <Calendar className="w-4 h-4 mr-3 opacity-50" />
                <p className="text-[10px] font-bold uppercase">{new Date(servicio.fecha).toLocaleString('es-VE')}</p>
              </div>
              <div className="flex items-center text-slate-500">
                <MapPin className="w-4 h-4 mr-3 opacity-50" />
                <p className="text-[10px] font-bold uppercase truncate">{servicio.ubicacion}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-slate-50">
              <span className={`text-[8px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${servicio.tipo_servicio === 'Incendio Forestal' ? 'border-orange-100 text-orange-500' :
                servicio.tipo_servicio === 'Prehospitalaria' ? 'border-rose-100 text-rose-500' : 'border-blue-100 text-blue-500'
                }`}>
                {servicio.tipo_servicio}
              </span>
              <button onClick={() => generatePDF(servicio)} className="p-3 bg-slate-900 text-white rounded-xl shadow-lg shadow-slate-200 hover:bg-black transition-all">
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 py-10">
          <button onClick={() => paginate(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-900 disabled:opacity-30 transition-all shadow-sm">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex gap-2">
            {[...Array(totalPages)].map((_, i) => (
              <button key={i + 1} onClick={() => paginate(i + 1)} className={`w-12 h-12 rounded-2xl font-black text-xs transition-all ${currentPage === i + 1 ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' : 'bg-white text-slate-400 border border-slate-100 hover:bg-slate-50'}`}>
                {i + 1}
              </button>
            ))}
          </div>
          <button onClick={() => paginate(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-900 disabled:opacity-30 transition-all shadow-sm">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Historial;
