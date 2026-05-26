import React, { useState, useEffect } from 'react';
import { AlertOctagon, Server, Terminal, HelpCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useUI } from '../context/UIContext';

const SystemLogs = () => {
  const { showAlert } = useUI();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const fetchLogs = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/system_logs`);
      if (!response.ok) throw new Error('Error al obtener logs');
      setLogs(await response.json());
    } catch (e) {
      console.error(e);
      showAlert('Error al conectar con el servidor de registros técnicos', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const formatDate = (isoString) => new Date(isoString).toLocaleString('es-VE');

  const indexOfLastItem  = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentLogs = logs.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages  = Math.ceil(logs.length / itemsPerPage);
  const paginate    = (n) => setCurrentPage(n);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-14 h-14 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center mr-5">
            <AlertOctagon className="w-7 h-7 text-slate-600" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Logs de Sistema</h2>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Monitoreo Técnico — Errores y Soluciones</p>
          </div>
        </div>
        <div className="bg-white px-5 py-3 rounded-2xl border border-slate-100 shadow-sm text-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Errores</p>
          <p className="text-2xl font-black text-red-600">{logs.length}</p>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
          <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-[0.2em] flex items-center">
            <Server className="w-4 h-4 mr-2" /> Historial de Errores Críticos
          </h3>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Pág. {currentPage} / {totalPages || 1}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50">
                <th className="p-5 w-44">Fecha del Error</th>
                <th className="p-5 w-36">Tipo</th>
                <th className="p-5"><Terminal className="w-3.5 h-3.5 inline mr-1" /> Detalle Técnico</th>
                <th className="p-5"><HelpCircle className="w-3.5 h-3.5 inline mr-1" /> Solución Sugerida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan="4" className="p-16 text-center">
                  <RefreshCw className="animate-spin w-6 h-6 text-slate-300 mx-auto" />
                </td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan="4" className="p-16 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center">
                      <AlertOctagon className="w-8 h-8 text-emerald-400" />
                    </div>
                    <p className="font-black text-emerald-700 text-sm uppercase tracking-widest">Sistema Estable</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">No se han registrado errores técnicos.</p>
                  </div>
                </td></tr>
              ) : currentLogs.map(log => (
                <tr key={log.id} className="hover:bg-red-50/20 transition-colors group">
                  <td className="p-5 text-xs font-black text-slate-500 whitespace-nowrap">{formatDate(log.fecha)}</td>
                  <td className="p-5">
                    <span className="bg-red-50 text-red-700 border border-red-100 text-[10px] font-black uppercase px-3 py-1 rounded-full">
                      {log.tipo_error}
                    </span>
                  </td>
                  <td className="p-5">
                    <div className="text-xs font-mono text-red-600 bg-red-50 border border-red-100 rounded-xl p-3 max-w-sm overflow-x-auto">
                      {log.detalle}
                    </div>
                  </td>
                  <td className="p-5">
                    <div className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl border border-emerald-100 font-medium max-w-sm">
                      {log.solucion}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-center gap-3">
            <button onClick={() => paginate(Math.max(1, currentPage - 1))} disabled={currentPage === 1}
              className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-slate-900 disabled:opacity-30 transition-all shadow-sm">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, i) => (
                <button key={i + 1} onClick={() => paginate(i + 1)}
                  className={`w-10 h-10 rounded-xl font-black text-xs transition-all ${
                    currentPage === i + 1 ? 'bg-slate-900 text-white shadow-lg' : 'bg-white text-slate-400 border border-slate-100 hover:bg-slate-50'
                  }`}>
                  {i + 1}
                </button>
              ))}
            </div>
            <button onClick={() => paginate(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}
              className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-slate-900 disabled:opacity-30 transition-all shadow-sm">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemLogs;
