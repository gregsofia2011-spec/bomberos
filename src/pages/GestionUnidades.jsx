import React, { useState, useEffect } from 'react';
import { Truck, Plus, Users, X, Save, Calendar, Download, EyeOff, RefreshCw } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useUI } from '../context/UIContext';

const GestionUnidades = () => {
  const { showAlert } = useUI();
  const todayStr = new Date().toISOString().split('T')[0];
  const [fechaFiltro, setFechaFiltro] = useState(todayStr);
  const isHistorial = fechaFiltro !== todayStr;

  const [unidades, setUnidades] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ placa: '', tipo: '' });

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedUnidad, setSelectedUnidad] = useState(null);
  const [asignacionData, setAsignacionData] = useState({ comandante_cedula: '', conductor_cedula: '', tripulacion_ids: [], voluntarios: '' });

  useEffect(() => { fetchFuncionarios(); }, []);
  useEffect(() => { fetchUnidades(); }, [fechaFiltro]);

  const fetchFuncionarios = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/funcionarios`);
      const data = await res.json();
      setFuncionarios(data.filter(f => f.estatus === 'Activo'));
    } catch (e) { console.error(e); }
  };

  const fetchUnidades = async () => {
    setLoading(true);
    try {
      const url = isHistorial
        ? `http://${window.location.hostname}:5000/api/unidades/historial/${fechaFiltro}`
        : `http://${window.location.hostname}:5000/api/unidades`;
      const data = await (await fetch(url)).json();
      setUnidades(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleStatusChange = async (id, currentStatus) => {
    const newStatus = currentStatus === 'Operativa' ? 'Inoperativa' : 'Operativa';
    try {
      await fetch(`http://${window.location.hostname}:5000/api/unidades/${id}/estatus`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estatus: newStatus })
      });
      showAlert(`Estatus actualizado a ${newStatus}`, 'success');
      fetchUnidades();
    } catch (e) { showAlert('Error al actualizar estatus', 'error'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch(`http://${window.location.hostname}:5000/api/unidades`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      setFormData({ placa: '', tipo: '' });
      showAlert('Unidad registrada correctamente', 'success');
      fetchUnidades();
    } catch (e) { showAlert('Error al registrar unidad', 'error'); }
  };

  const openAssignModal = (unidad) => {
    setSelectedUnidad(unidad);
    let parsedTrip = [];
    try { if (unidad.tripulacion_ids) parsedTrip = JSON.parse(unidad.tripulacion_ids); } catch(e) {}
    setAsignacionData({
      comandante_cedula: unidad.comandante_cedula || '',
      conductor_cedula: unidad.conductor_cedula || '',
      tripulacion_ids: Array.isArray(parsedTrip) ? parsedTrip : [],
      voluntarios: unidad.voluntarios || ''
    });
    setShowAssignModal(true);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch(`http://${window.location.hostname}:5000/api/unidades/${selectedUnidad.id}/tripulacion`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(asignacionData)
      });
      setShowAssignModal(false);
      showAlert('Tripulación asignada correctamente', 'success');
      fetchUnidades();
    } catch (e) { showAlert('Error al asignar tripulación', 'error'); }
  };

  const exportarPDF = async () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    doc.setFontSize(16); doc.setFont('helvetica', 'bold');
    doc.text('INPARQUES - BOMBEROS FORESTALES', 105, 30, { align: 'center' });
    doc.setFontSize(12);
    doc.text(`Parte de Guardia de Unidades - ${fechaFiltro}`, 105, 38, { align: 'center' });
    if (isHistorial) { doc.setFontSize(10); doc.setTextColor(200, 0, 0); doc.text('(Documento Histórico Recuperado)', 105, 44, { align: 'center' }); doc.setTextColor(0,0,0); }
    try { const logoImg = new Image(); logoImg.src = '/logo.jpg'; doc.addImage(logoImg, 'JPEG', 30, 20, 20, 20); } catch(e) {}
    const tableData = unidades.map(u => {
      const cmdte = u.cmdte_nombre ? `${u.cmdte_rango} ${u.cmdte_nombre} ${u.cmdte_apellido}` : 'Sin Asignar';
      let efectivos = 0;
      try { if (u.tripulacion_ids) efectivos = JSON.parse(u.tripulacion_ids).length; } catch(e){}
      return [`UNID-${u.id}`, u.tipo, u.placa, cmdte, efectivos.toString(), u.voluntarios || 'N/A'];
    });
    autoTable(doc, { startY: 55, head: [['ID', 'Tipo', 'Placa', 'Comandante', 'Efectivos', 'Voluntarios']], body: tableData, margin: { left: 30, right: 25 }, theme: 'grid', headStyles: { fillColor: [153, 27, 27], fontSize: 10 }, styles: { fontSize: 9 } });
    const finalY = doc.lastAutoTable.finalY || 60;
    doc.setFontSize(10);
    doc.text('JEFE DE LOS SERVICIOS', 60, finalY + 40, { align: 'center' });
    doc.text('JEFE DE SECCIÓN', 150, finalY + 40, { align: 'center' });
    doc.text('________________________', 60, finalY + 35, { align: 'center' });
    doc.text('________________________', 150, finalY + 35, { align: 'center' });
    doc.save(`Distribucion_Unidades_${fechaFiltro}.pdf`);
  };

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center">
            <div className="w-14 h-14 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center mr-5">
              <Truck className="w-7 h-7 text-slate-600" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Parque Automotor</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Control de Flota Vehicular Operativa</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {isHistorial && (
              <span className="flex items-center gap-2 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black px-4 py-2 rounded-xl uppercase tracking-widest">
                <EyeOff className="w-3.5 h-3.5" /> Modo Lectura
              </span>
            )}
            <div className="flex items-center bg-white border border-slate-100 rounded-xl px-4 py-2 shadow-sm gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <input
                type="date" value={fechaFiltro}
                onChange={e => setFechaFiltro(e.target.value)}
                className="bg-transparent border-none outline-none text-xs font-black text-slate-700 uppercase"
              />
            </div>
            <button
              onClick={exportarPDF}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-black text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg transition-all hover:scale-105"
            >
              <Download className="w-4 h-4" /> Descargar Parte
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Formulario */}
          {!isHistorial && (
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 h-fit">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center">
                <Plus className="w-4 h-4 mr-2" /> Registrar Unidad
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tipo de Vehículo</label>
                  <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} required
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-xs transition-all">
                    <option value="">Seleccione...</option>
                    <option value="Ambulancia">Ambulancia</option>
                    <option value="Camión Multipropósito">Camión Multipropósito</option>
                    <option value="Cisterna">Cisterna</option>
                    <option value="Rústico 4x4 (Machito)">Rústico 4x4 (Machito)</option>
                    <option value="Moto">Moto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Placa / Identificador</label>
                  <input type="text" value={formData.placa} onChange={e => setFormData({...formData, placa: e.target.value})} required
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-black text-xs uppercase transition-all"
                    placeholder="Ej: A123BC" />
                </div>
                <button type="submit"
                  className="w-full bg-slate-900 hover:bg-black text-white font-black py-3 rounded-xl transition-all shadow-lg text-[10px] uppercase tracking-widest">
                  Registrar Unidad
                </button>
              </form>
            </div>
          )}

          {/* Tabla */}
          <div className={`${isHistorial ? 'lg:col-span-3' : 'lg:col-span-2'} bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden`}>
            <div className="p-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
              <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-[0.2em]">Distribución de Unidades</h3>
              <span className="text-[10px] font-black text-slate-400 bg-white px-3 py-1.5 rounded-full border border-slate-100 uppercase tracking-widest">
                {unidades.length} Unidades
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50">
                    <th className="p-5">ID</th>
                    <th className="p-5">Tipo / Placa</th>
                    <th className="p-5">Tripulación Actual</th>
                    <th className="p-5">Estatus</th>
                    {!isHistorial && <th className="p-5 text-center">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr><td colSpan="5" className="p-16 text-center">
                      <RefreshCw className="animate-spin w-6 h-6 text-slate-300 mx-auto" />
                    </td></tr>
                  ) : unidades.map(unidad => {
                    let efectivos = 0;
                    try { if (unidad.tripulacion_ids) efectivos = JSON.parse(unidad.tripulacion_ids).length; } catch(e){}
                    return (
                      <tr key={unidad.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="p-5">
                          <span className="text-[10px] font-black text-slate-400 uppercase">UNID-{unidad.id}</span>
                        </td>
                        <td className="p-5">
                          <p className="font-black text-slate-800 text-sm uppercase">{unidad.tipo}</p>
                          <p className="text-[10px] font-black text-slate-400 font-mono mt-1 bg-slate-50 inline-block px-2 py-0.5 rounded border border-slate-100">{unidad.placa}</p>
                        </td>
                        <td className="p-5">
                          {unidad.cmdte_nombre ? (
                            <div>
                              <p className="font-black text-slate-700 text-xs uppercase">{unidad.cmdte_rango} {unidad.cmdte_nombre} {unidad.cmdte_apellido}</p>
                              {unidad.cond_nombre && (
                                <p className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">
                                  🚗 Conductor: {unidad.cond_rango} {unidad.cond_nombre} {unidad.cond_apellido}
                                </p>
                              )}
                              <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 font-bold">
                                <Users className="w-3 h-3" /> {efectivos} efectivos
                                {unidad.voluntarios && ` · Vol: ${unidad.voluntarios}`}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-300 font-black uppercase">Sin asignar</span>
                          )}
                        </td>
                        <td className="p-5">
                          <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full border ${
                            unidad.estatus === 'Operativa'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : 'bg-red-50 text-red-700 border-red-100'
                          }`}>
                            {unidad.estatus}
                          </span>
                        </td>
                        {!isHistorial && (
                          <td className="p-5">
                            <div className="flex flex-col gap-2 items-center">
                              <button onClick={() => openAssignModal(unidad)}
                                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 border-2 border-slate-200 text-slate-600 hover:border-slate-800 hover:text-slate-900 font-black text-[10px] uppercase rounded-xl transition-all">
                                <Users className="w-3.5 h-3.5" /> Asignar
                              </button>
                              <button onClick={() => handleStatusChange(unidad.id, unidad.estatus)}
                                className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 font-black text-[10px] uppercase rounded-xl border-2 transition-all ${
                                  unidad.estatus === 'Operativa'
                                    ? 'border-red-100 text-red-600 hover:bg-red-50'
                                    : 'border-emerald-100 text-emerald-600 hover:bg-emerald-50'
                                }`}>
                                {unidad.estatus === 'Operativa' ? 'Reportar Daño' : 'Habilitar'}
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Asignar Tripulación */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 p-6 flex justify-between items-center text-white shrink-0">
              <h3 className="font-black text-[10px] uppercase tracking-[0.2em] flex items-center">
                <Users className="w-4 h-4 mr-3" />
                Asignar Tripulación — {selectedUnidad?.tipo} ({selectedUnidad?.placa})
              </h3>
              <button onClick={() => setShowAssignModal(false)} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignSubmit} className="p-6 space-y-5 overflow-y-auto">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Comandante de Unidad</label>
                <select value={asignacionData.comandante_cedula}
                  onChange={e => setAsignacionData({...asignacionData, comandante_cedula: e.target.value})}
                  className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-xs transition-all">
                  <option value="">Seleccione al responsable...</option>
                  {funcionarios.map(f => (
                    <option key={f.cedula} value={f.cedula}>{f.rango} {f.nombre} {f.apellido} (V-{f.cedula})</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Conductor de la Unidad</label>
                <select value={asignacionData.conductor_cedula}
                  onChange={e => setAsignacionData({...asignacionData, conductor_cedula: e.target.value})}
                  className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-xs transition-all">
                  <option value="">Seleccione al conductor...</option>
                  {funcionarios.map(f => (
                    <option key={f.cedula} value={f.cedula}>{f.rango} {f.nombre} {f.apellido} (V-{f.cedula})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tripulación (Efectivos Planta)</label>
                <div className="border-2 border-slate-100 rounded-xl p-3 max-h-40 overflow-y-auto space-y-1">
                  {funcionarios.map(f => (
                    <label key={f.cedula} className="flex items-center gap-3 text-xs hover:bg-slate-50 px-2 py-1.5 rounded-lg cursor-pointer transition-colors">
                      <input type="checkbox" checked={asignacionData.tripulacion_ids.includes(f.cedula)}
                        onChange={e => {
                          const checked = e.target.checked;
                          setAsignacionData(prev => ({
                            ...prev,
                            tripulacion_ids: checked
                              ? [...prev.tripulacion_ids, f.cedula]
                              : prev.tripulacion_ids.filter(id => id !== f.cedula)
                          }));
                        }}
                        className="rounded" />
                      <span className="font-bold text-slate-700">{f.rango} {f.nombre} {f.apellido}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Personal Voluntario (separados por coma)</label>
                <input type="text" value={asignacionData.voluntarios}
                  onChange={e => setAsignacionData({...asignacionData, voluntarios: e.target.value})}
                  className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-xs transition-all"
                  placeholder="Ej: Pedro Pérez, María Gómez..." />
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-50">
                <button type="submit"
                  className="flex items-center gap-2 px-6 py-3 bg-slate-900 hover:bg-black text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg transition-all hover:scale-105">
                  <Save className="w-4 h-4" /> Guardar Asignación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default GestionUnidades;
