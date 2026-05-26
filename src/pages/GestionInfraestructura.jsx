import React, { useState, useEffect } from 'react';
import { MapPin, Shield, Plus, Trash2, Search, Warehouse, Mountain } from 'lucide-react';
import { useUI } from '../context/UIContext';

const ESTADOS_VENEZUELA = [
  'Amazonas', 'Anzoátegui', 'Apure', 'Aragua', 'Barinas', 'Bolívar', 'Carabobo', 'Cojedes',
  'Delta Amacuro', 'Falcón', 'Guárico', 'Lara', 'Mérida', 'Miranda', 'Monagas', 'Nueva Esparta',
  'Portuguesa', 'Sucre', 'Táchira', 'Trujillo', 'Vargas', 'Yaracuy', 'Zulia', 'Distrito Capital', 'Dependencias Federales'
];

const GestionInfraestructura = ({ user }) => {
  const { showAlert, showConfirm } = useUI();
  const [parques, setParques] = useState([]);
  const [puestos, setPuestos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('parques'); // 'parques' or 'puestos'

  // Forms state
  const [newParque, setNewParque] = useState({ nombre: '', estado: '', ubicacion: '' });
  const [newPuesto, setNewPuesto] = useState({ nombre: '', estado: '', parque_id: '', ubicacion: '' });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [parquesRes, puestosRes] = await Promise.all([
        fetch(`http://${window.location.hostname}:5000/api/parques`),
        fetch(`http://${window.location.hostname}:5000/api/puestos`)
      ]);

      const parquesData = await parquesRes.json();
      const puestosData = await puestosRes.json();
      setParques(parquesData);
      setPuestos(puestosData);
    } catch (error) {
      console.error('Error fetching infrastructure data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddParque = async (e) => {
    e.preventDefault();
    if (!newParque.nombre || !newParque.estado) return;

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/parques`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newParque, usuario_cedula: user.cedula })
      });
      if (res.ok) {
        showAlert('Parque registrado con éxito', 'success');
        setNewParque({ nombre: '', estado: '', ubicacion: '' });
        fetchData();
      }
    } catch (error) {
      console.error('Error adding park:', error);
      showAlert('Error al registrar parque', 'error');
    }
  };

  const handleAddPuesto = async (e) => {
    e.preventDefault();
    if (!newPuesto.nombre || !newPuesto.estado) return;

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/puestos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newPuesto, usuario_cedula: user.cedula })
      });
      if (res.ok) {
        showAlert('Puesto registrado con éxito', 'success');
        setNewPuesto({ nombre: '', estado: '', parque_id: '', ubicacion: '' });
        fetchData();
      }
    } catch (error) {
      console.error('Error adding control point:', error);
      showAlert('Error al registrar puesto', 'error');
    }
  };

  const handleDeleteParque = (id) => {
    showConfirm('¿Está seguro de eliminar este Parque Nacional? Se perderá la referencia en los puestos de control.', async () => {
      try {
        const res = await fetch(`http://${window.location.hostname}:5000/api/parques/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario_cedula: user.cedula })
        });
        if (res.ok) {
          showAlert('Parque eliminado', 'success');
          fetchData();
        }
      } catch (error) {
        console.error('Error deleting park:', error);
        showAlert('Error al eliminar', 'error');
      }
    });
  };

  const handleDeletePuesto = (id) => {
    showConfirm('¿Está seguro de eliminar este Puesto de Control?', async () => {
      try {
        const res = await fetch(`http://${window.location.hostname}:5000/api/puestos/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario_cedula: user.cedula })
        });
        if (res.ok) {
          showAlert('Puesto eliminado', 'success');
          fetchData();
        }
      } catch (error) {
        console.error('Error deleting control point:', error);
        showAlert('Error al eliminar', 'error');
      }
    });
  };

  const filteredParques = parques.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.estado.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPuestos = puestos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.estado.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.parque_nombre && p.parque_nombre.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center">
            <div className="w-14 h-14 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center mr-5">
              <Warehouse className="w-7 h-7 text-slate-600" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Gestión de Infraestructura</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Catálogo de Parques Nacionales y Puestos de Control</p>
            </div>
          </div>
        </div>
        <Warehouse className="absolute -right-8 -bottom-8 w-48 h-48 text-slate-100 opacity-30 rotate-12" />
      </div>

      {/* Tabs and Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex bg-slate-50 p-1 rounded-xl gap-1 border border-slate-100">
          <button onClick={() => setActiveTab('parques')}
            className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
              activeTab === 'parques' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}>
            <Mountain className="w-3.5 h-3.5" /> Parques
          </button>
          <button onClick={() => setActiveTab('puestos')}
            className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
              activeTab === 'puestos' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}>
            <Shield className="w-3.5 h-3.5" /> Puestos
          </button>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Buscar por nombre o estado..."
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-4 space-y-6">
          {activeTab === 'parques' ? (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-8">
              <h2 className="text-xl font-black text-gray-800 mb-6 flex items-center border-b pb-4 uppercase text-xs tracking-widest">
                <Plus className="mr-2 text-red-600" /> Nuevo Parque
              </h2>
              <form onSubmit={handleAddParque} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Nombre</label>
                  <input
                    type="text"
                    value={newParque.nombre}
                    onChange={(e) => setNewParque({...newParque, nombre: e.target.value})}
                    placeholder="Ej. Henri Pittier"
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Estado</label>
                  <select
                    value={newParque.estado}
                    onChange={(e) => setNewParque({...newParque, estado: e.target.value})}
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                    required
                  >
                    <option value="">Seleccione un estado</option>
                    {ESTADOS_VENEZUELA.map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Ubicación / Detalles</label>
                  <textarea
                    value={newParque.ubicacion}
                    onChange={(e) => setNewParque({...newParque, ubicacion: e.target.value})}
                    placeholder="Referencia geográfica..."
                    rows="3"
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                  />
                </div>
                <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white font-black py-3 rounded-xl transition-all shadow-lg text-[10px] uppercase tracking-widest flex items-center justify-center">
                  <Plus className="mr-2 w-5 h-5" /> Registrar Parque
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-8">
              <h2 className="text-xl font-black text-gray-800 mb-6 flex items-center border-b pb-4 uppercase text-xs tracking-widest">
                <Plus className="mr-2 text-red-600" /> Nuevo Puesto
              </h2>
              <form onSubmit={handleAddPuesto} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Nombre</label>
                  <input
                    type="text"
                    value={newPuesto.nombre}
                    onChange={(e) => setNewPuesto({...newPuesto, nombre: e.target.value})}
                    placeholder="Ej. Puesto Las Cocuizas"
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Estado</label>
                  <select
                    value={newPuesto.estado}
                    onChange={(e) => setNewPuesto({...newPuesto, estado: e.target.value})}
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                    required
                  >
                    <option value="">Seleccione un estado</option>
                    {ESTADOS_VENEZUELA.map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Parque Nacional (Opcional)</label>
                  <select
                    value={newPuesto.parque_id}
                    onChange={(e) => setNewPuesto({...newPuesto, parque_id: e.target.value})}
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                  >
                    <option value="">Sin parque asociado</option>
                    {parques.filter(p => !newPuesto.estado || p.estado === newPuesto.estado).map(p => (
                      <option key={p.id} value={p.id}>{p.nombre} ({p.estado})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Ubicación / Coordenadas</label>
                  <textarea
                    value={newPuesto.ubicacion}
                    onChange={(e) => setNewPuesto({...newPuesto, ubicacion: e.target.value})}
                    placeholder="Coordenadas o referencia..."
                    rows="3"
                    className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                  />
                </div>
                <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white font-black py-3 rounded-xl transition-all shadow-lg text-[10px] uppercase tracking-widest flex items-center justify-center">
                  <Plus className="mr-2 w-5 h-5" /> Registrar Puesto
                </button>
              </form>
            </div>
          )}
        </div>

        {/* List Column */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            {loading ? (
              <div className="p-20 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-700 mx-auto"></div>
                <p className="mt-4 text-gray-500 font-bold uppercase text-[10px] tracking-widest">Cargando datos...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50">
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Nombre</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Estado</th>
                      {activeTab === 'puestos' && (
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Parque</th>
                      )}
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest">Ubicación</th>
                      <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-widest">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {(activeTab === 'parques' ? filteredParques : filteredPuestos).map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="px-6 py-5">
                          <div className="flex items-center">
                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mr-4 shadow-sm ${activeTab === 'parques' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                              {activeTab === 'parques' ? <Mountain size={18} /> : <Warehouse size={18} />}
                            </div>
                            <span className="font-black text-gray-800 uppercase tracking-tight text-sm">{item.nombre}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <span className="px-3 py-1 bg-white text-gray-700 rounded-full text-[9px] font-black uppercase tracking-widest border border-gray-200 shadow-sm">
                            {item.estado}
                          </span>
                        </td>
                        {activeTab === 'puestos' && (
                          <td className="px-6 py-5">
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                              {item.parque_nombre || 'N/A'}
                            </span>
                          </td>
                        )}
                        <td className="px-6 py-5 max-w-xs truncate">
                          <div className="flex items-center text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                            <MapPin size={14} className="mr-2 flex-shrink-0 text-red-400" />
                            {item.ubicacion || 'Sin detalles'}
                          </div>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <button
                            onClick={() => activeTab === 'parques' ? handleDeleteParque(item.id) : handleDeletePuesto(item.id)}
                            className="p-3 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all opacity-0 group-hover:opacity-100"
                            title="Eliminar"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(activeTab === 'parques' ? filteredParques : filteredPuestos).length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-400 font-black uppercase text-[10px] tracking-widest italic">
                          No se encontraron registros.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GestionInfraestructura;
