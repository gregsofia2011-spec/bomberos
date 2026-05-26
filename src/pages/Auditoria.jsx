import React, { useState, useEffect } from 'react';
import { Eye, Clock, User, Activity, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useUI } from '../context/UIContext';

const Auditoria = () => {
  const { showAlert } = useUI();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    fetchAuditoria();
  }, []);

  const fetchAuditoria = async () => {
    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/auditoria`);
      if (!response.ok) throw new Error('Error al obtener datos');
      const data = await response.json();
      setLogs(data);
    } catch (error) {
      console.error('Error fetching auditoria', error);
      showAlert('Error al conectar con el servidor de auditoría', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString('es-VE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
  };

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentLogs = logs.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(logs.length / itemsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white rounded-2xl p-8 text-slate-900 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-black flex items-center uppercase tracking-tight">
              <Eye className="mr-4 w-10 h-10 text-emerald-600" /> 
              Trazabilidad de Sistema
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Auditoría forense de acciones y cambios de datos.
            </p>
          </div>
          <div className="bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100">
             <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Registros Totales</p>
             <p className="text-2xl font-black text-emerald-600">{logs.length}</p>
          </div>
        </div>
        <Activity className="absolute -right-10 -bottom-10 w-64 h-64 text-slate-100 opacity-20" />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
          <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest flex items-center">
            <Clock className="w-5 h-5 mr-3 text-slate-400" /> Línea de Tiempo de Operaciones
          </h3>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Página {currentPage} de {totalPages || 1}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] border-b border-slate-50">
                <th className="p-6">Estampa Cronológica</th>
                <th className="p-6">Operador (CI)</th>
                <th className="p-6">Módulo Operativo</th>
                <th className="p-6">Acción Certificada</th>
                <th className="p-6">Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan="5" className="p-20 text-center animate-pulse font-black text-slate-300 uppercase tracking-widest text-xs">Accediendo a Logs de Seguridad...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan="5" className="p-20 text-center text-slate-300 font-black uppercase tracking-widest text-xs italic">No se han detectado trazas en el periodo actual.</td></tr>
              ) : currentLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="p-6 whitespace-nowrap">
                    <p className="text-xs font-black text-slate-900">{formatDate(log.fecha)}</p>
                  </td>
                  <td className="p-6">
                    <span className="bg-slate-900 text-white px-3 py-1 rounded-full text-[10px] font-black tracking-widest">V-{log.usuario_cedula}</span>
                  </td>
                  <td className="p-6">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{log.modulo}</p>
                  </td>
                  <td className="p-6">
                    <p className="text-sm font-black text-slate-700 uppercase tracking-tight">{log.accion}</p>
                  </td>
                  <td className="p-6">
                    <p className="text-[10px] font-bold text-slate-400 italic leading-relaxed">{log.detalles || 'Sin detalles adicionales'}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Custom Pagination */}
        {totalPages > 1 && (
          <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-center gap-4">
            <button 
              onClick={() => paginate(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-900 disabled:opacity-30 transition-all shadow-sm"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i + 1}
                  onClick={() => paginate(i + 1)}
                  className={`w-12 h-12 rounded-2xl font-black text-xs transition-all ${
                    currentPage === i + 1 
                      ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
                      : 'bg-white text-slate-400 border border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <button 
              onClick={() => paginate(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-900 disabled:opacity-30 transition-all shadow-sm"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Auditoria;
