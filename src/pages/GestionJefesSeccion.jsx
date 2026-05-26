import React, { useState, useEffect } from 'react';
import { Users, Shield, UserPlus, Trash2, Save, X, Search, ChevronRight } from 'lucide-react';
import { useUI } from '../context/UIContext';

const GestionJefesSeccion = ({ user }) => {
  const { showAlert, showConfirm } = useUI();
  const [funcionarios, setFuncionarios] = useState([]);
  const [jefes, setJefes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    cedula: '',
    seccion: 'A'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resFunc, resJefes] = await Promise.all([
        fetch(`http://${window.location.hostname}:5000/api/funcionarios`),
        fetch(`http://${window.location.hostname}:5000/api/jefes-seccion`)
      ]);
      const fData = await resFunc.json();
      const jData = await resJefes.json();
      setFuncionarios(fData.filter(f => f.estatus === 'Activo'));
      setJefes(jData);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!formData.cedula) return showAlert("Seleccione un funcionario", "error");

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/jefes-seccion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, usuario_cedula: user.cedula })
      });
      if (res.ok) {
        showAlert("Jefe de Sección asignado exitosamente", "success");
        setFormData({ cedula: '', seccion: 'A' });
        fetchData();
      }
    } catch (error) {
      showAlert("Error de conexión", "error");
    }
  };

  const handleRemove = (cedula) => {
    showConfirm("¿Está seguro de remover a este Jefe de Sección? Volverá al rango de Bombero.", async () => {
      try {
        const res = await fetch(`http://${window.location.hostname}:5000/api/jefes-seccion/${cedula}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario_cedula: user.cedula })
        });
        if (res.ok) {
          showAlert("Cargo removido correctamente", "success");
          fetchData();
        }
      } catch (error) {
        showAlert("Error al remover cargo", "error");
      }
    });
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-slate-900"></div></div>;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-2">
            <h1 className="text-2xl font-black flex items-center uppercase tracking-tight text-slate-900">
              <Shield className="mr-3 w-7 h-7 text-slate-600" /> 
              Mando de Secciones
            </h1>
            <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">
              Asignación Permanente de Jefes de Sección (A, B y C)
            </p>
          </div>
          <div className="bg-slate-900 px-6 py-3 rounded-2xl border border-slate-800">
             <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Control de Jerarquía</p>
             <p className="text-xl font-black text-white">ADMIN-MANDO</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Formulario de Asignación */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center">
              <UserPlus className="w-4 h-4 mr-2" /> Nueva Asignación
            </h3>
            <form onSubmit={handleAssign} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Seleccionar Funcionario</label>
                <select 
                  value={formData.cedula}
                  onChange={e => setFormData({...formData, cedula: e.target.value})}
                  className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-slate-900 outline-none font-bold text-sm transition-all"
                >
                  <option value="">-- Seleccionar --</option>
                  {funcionarios.map(f => (
                    <option key={f.cedula} value={f.cedula}>{f.rango} {f.nombre} {f.apellido}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Asignar a Sección</label>
                <div className="grid grid-cols-3 gap-2">
                  {['A', 'B', 'C'].map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setFormData({...formData, seccion: s})}
                      className={`p-4 rounded-2xl font-black transition-all border-2 ${
                        formData.seccion === s 
                        ? 'bg-slate-900 border-slate-900 text-white shadow-lg' 
                        : 'bg-slate-50 border-transparent text-slate-400 hover:border-slate-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl shadow-xl transition-all uppercase text-xs tracking-widest">
                Confirmar Asignación
              </button>
            </form>
          </div>
        </div>

        {/* Lista de Jefes Actuales */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-black text-slate-900 uppercase text-xs tracking-widest">Estructura de Mando Actual</h3>
              <div className="relative w-48">
                <input 
                  type="text" 
                  placeholder="Buscar..." 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-slate-900"
                />
                <Search className="w-3 h-3 absolute left-3 top-2.5 text-slate-400" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Jefe de Sección</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Sección</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {['A', 'B', 'C'].map(sec => {
                    const jefe = jefes.find(j => j.seccion === sec);
                    return (
                      <tr key={sec} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="p-6">
                          {jefe ? (
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white font-black text-xs">
                                {jefe.nombre[0]}{jefe.apellido[0]}
                              </div>
                              <div>
                                <p className="font-black text-slate-900 text-sm uppercase">{jefe.nombre} {jefe.apellido}</p>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">CI: {jefe.cedula}</p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10px] font-black text-red-300 uppercase italic">Sin asignación oficial</span>
                          )}
                        </td>
                        <td className="p-6 text-center">
                          <span className={`px-4 py-2 rounded-xl font-black text-lg shadow-sm border ${
                            sec === 'A' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                            sec === 'B' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                            'bg-amber-50 text-amber-600 border-amber-100'
                          }`}>
                            {sec}
                          </span>
                        </td>
                        <td className="p-6 text-right">
                          {jefe && (
                            <button 
                              onClick={() => handleRemove(jefe.cedula)}
                              className="p-3 text-red-400 hover:bg-red-50 rounded-xl transition-all hover:scale-110 active:scale-95"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GestionJefesSeccion;
