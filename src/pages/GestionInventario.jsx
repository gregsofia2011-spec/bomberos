import React, { useState, useEffect } from 'react';
import { Package, Plus, Minus, AlertTriangle, RefreshCw, Search, Filter, History, Trash2, Edit } from 'lucide-react';
import { useUI } from '../context/UIContext';

const GestionInventario = () => {
  const { showAlert } = useUI();
  const [inventario, setInventario] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [ajusteData, setAjusteData] = useState({ cantidad: '', tipo: 'Entrada' });
  const [newItem, setNewItem] = useState({ nombre: '', tipo: 'Médico', unidad_medida: 'Unidades', stock_minimo: 5 });

  const fetchInventario = async () => {
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/inventario`);
      const data = await res.json();
      setInventario(data);
      setLoading(false);
    } catch (e) {
      showAlert('Error al cargar inventario', 'error');
    }
  };

  useEffect(() => {
    fetchInventario();
  }, []);

  const handleCrearInsumo = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/inventario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newItem,
          usuario_cedula: JSON.parse(localStorage.getItem('usuario'))?.cedula
        })
      });
      if (res.ok) {
        showAlert('Insumo creado correctamente', 'success');
        setShowAddModal(false);
        setNewItem({ nombre: '', tipo: 'Médico', unidad_medida: 'Unidades', stock_minimo: 5 });
        fetchInventario();
      }
    } catch (e) {
      showAlert('Error de conexión', 'error');
    }
  };

  const handleAjusteStock = async (e) => {
    e.preventDefault();
    if (!selectedItem || !ajusteData.cantidad) return;

    try {
      const res = await fetch(`http://${window.location.hostname}:5000/api/inventario/${selectedItem.id}/ajuste`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cantidad: parseFloat(ajusteData.cantidad),
          tipo_movimiento: ajusteData.tipo,
          usuario_cedula: JSON.parse(localStorage.getItem('usuario'))?.cedula
        })
      });
      if (res.ok) {
        showAlert('Stock actualizado', 'success');
        setSelectedItem(null);
        setAjusteData({ cantidad: '', tipo: 'Entrada' });
        fetchInventario();
      }
    } catch (e) {
      showAlert('Error de conexión', 'error');
    }
  };

  const filteredItems = inventario.filter(item => 
    item.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="bg-red-600 p-4 rounded-2xl shadow-lg shadow-red-100">
            <Package className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight">Inventario Operativo</h1>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Control de Insumos y Equipos Técnicos</p>
          </div>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Nuevo Insumo
        </button>
      </div>

      {/* Statistics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-blue-50 p-3 rounded-2xl text-blue-600"><Package className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Insumos</p>
            <p className="text-xl font-black">{inventario.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-amber-50 p-3 rounded-2xl text-amber-600"><AlertTriangle className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Stock Bajo</p>
            <p className="text-xl font-black text-amber-600">{inventario.filter(i => i.stock <= i.stock_minimo).length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600"><History className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Movimientos Hoy</p>
            <p className="text-xl font-black text-emerald-600">---</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Buscar insumo..." 
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-red-500 outline-none font-bold text-sm transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <button className="p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-all"><Filter className="w-4 h-4 text-slate-400" /></button>
            <button onClick={fetchInventario} className="p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-all"><RefreshCw className="w-4 h-4 text-slate-400" /></button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Insumo</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoría</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Stock Actual</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Estado</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-black text-sm text-slate-800 uppercase">{item.nombre}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Unidad: {item.unidad_medida}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter ${item.tipo === 'Médico' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                      {item.tipo}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <p className={`text-sm font-black ${item.stock <= item.stock_minimo ? 'text-red-600' : 'text-slate-800'}`}>
                      {item.stock} {item.unidad_medida}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    {item.stock <= item.stock_minimo ? (
                      <div className="flex items-center gap-1.5 text-red-600">
                        <AlertTriangle className="w-3 h-3" />
                        <span className="text-[9px] font-black uppercase tracking-tighter">Stock Crítico</span>
                      </div>
                    ) : (
                      <span className="text-[9px] font-black text-emerald-600 uppercase tracking-tighter">Suficiente</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => setSelectedItem(item)}
                        className="p-2 bg-slate-900 text-white rounded-lg hover:bg-black transition-all shadow-sm"
                        title="Ajustar Stock"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Ajuste Stock */}
      {selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black uppercase tracking-tight">Ajustar Stock</h3>
              <button onClick={() => setSelectedItem(null)} className="p-2 bg-slate-100 rounded-full hover:bg-red-50 hover:text-red-600 transition-all"><Plus className="w-4 h-4 rotate-45" /></button>
            </div>
            <p className="text-slate-400 font-bold text-[11px] uppercase tracking-widest mb-6">Insumo: <span className="text-slate-900">{selectedItem.nombre}</span></p>
            
            <form onSubmit={handleAjusteStock} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <button 
                  type="button"
                  onClick={() => setAjusteData({...ajusteData, tipo: 'Entrada'})}
                  className={`p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest border-2 transition-all ${ajusteData.tipo === 'Entrada' ? 'bg-emerald-50 border-emerald-500 text-emerald-600' : 'bg-slate-50 border-transparent text-slate-400'}`}
                >
                  <Plus className="w-4 h-4 mx-auto mb-2" /> Entrada
                </button>
                <button 
                  type="button"
                  onClick={() => setAjusteData({...ajusteData, tipo: 'Salida'})}
                  className={`p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest border-2 transition-all ${ajusteData.tipo === 'Salida' ? 'bg-red-50 border-red-500 text-red-600' : 'bg-slate-50 border-transparent text-slate-400'}`}
                >
                  <Minus className="w-4 h-4 mx-auto mb-2" /> Salida
                </button>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Cantidad a {ajusteData.tipo}</label>
                <input 
                  type="number" 
                  step="0.01"
                  required
                  className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-black text-sm transition-all"
                  value={ajusteData.cantidad}
                  onChange={(e) => setAjusteData({...ajusteData, cantidad: e.target.value})}
                  placeholder="0.00"
                />
              </div>

              <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all">
                Procesar Ajuste
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nuevo Insumo */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black uppercase tracking-tight">Nuevo Insumo</h3>
              <button onClick={() => setShowAddModal(false)} className="p-2 bg-slate-100 rounded-full hover:bg-red-50 hover:text-red-600 transition-all"><Plus className="w-4 h-4 rotate-45" /></button>
            </div>
            
            <form onSubmit={handleCrearInsumo} className="space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Nombre del Insumo</label>
                <input 
                  type="text" 
                  required
                  className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-red-500 outline-none font-bold text-sm transition-all uppercase"
                  value={newItem.nombre}
                  onChange={(e) => setNewItem({...newItem, nombre: e.target.value})}
                  placeholder="EJ: GASA ESTÉRIL"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Categoría</label>
                  <select 
                    className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl outline-none font-black text-[10px] uppercase transition-all"
                    value={newItem.tipo}
                    onChange={(e) => setNewItem({...newItem, tipo: e.target.value})}
                  >
                    <option value="Médico">Médico</option>
                    <option value="Técnico">Técnico</option>
                    <option value="EPP">EPP</option>
                    <option value="Varios">Varios</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Unidad Medida</label>
                  <input 
                    type="text" 
                    required
                    className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl outline-none font-bold text-[10px] uppercase transition-all"
                    value={newItem.unidad_medida}
                    onChange={(e) => setNewItem({...newItem, unidad_medida: e.target.value})}
                    placeholder="UNIDADES"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Stock Mínimo (Alerta)</label>
                <input 
                  type="number" 
                  className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl outline-none font-black text-sm transition-all"
                  value={newItem.stock_minimo}
                  onChange={(e) => setNewItem({...newItem, stock_minimo: e.target.value})}
                />
              </div>

              <button type="submit" className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100">
                Guardar Insumo
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionInventario;
