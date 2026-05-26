import React, { useState, useEffect } from 'react';
import { ShieldAlert, Plus, RefreshCw } from 'lucide-react';
import { useUI } from '../context/UIContext';

const GestionOrganismos = () => {
  const { showAlert } = useUI();
  const [organismos, setOrganismos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ nombre: '', tipo: '', contacto: '' });

  useEffect(() => { fetchOrganismos(); }, []);

  const fetchOrganismos = async () => {
    try {
      const data = await (await fetch(`http://${window.location.hostname}:5000/api/organismos`)).json();
      setOrganismos(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch(`http://${window.location.hostname}:5000/api/organismos`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      setFormData({ nombre: '', tipo: '', contacto: '' });
      showAlert('Organismo registrado correctamente', 'success');
      fetchOrganismos();
    } catch (e) {
      showAlert('Error al registrar organismo', 'error');
    }
  };

  const TIPO_BADGE = {
    'Protección Civil': 'bg-blue-50 text-blue-700 border-blue-100',
    'Bomberos (Otros Municipios)': 'bg-orange-50 text-orange-700 border-orange-100',
    'Policía Nacional / Estadal': 'bg-slate-50 text-slate-700 border-slate-200',
    'Guardia Nacional': 'bg-emerald-50 text-emerald-700 border-emerald-100',
    'Grupos de Rescate Voluntario': 'bg-purple-50 text-purple-700 border-purple-100',
    'Hospital / Clínica': 'bg-rose-50 text-rose-700 border-rose-100',
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">

      {/* Header */}
      <div className="flex items-center">
        <div className="w-14 h-14 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center mr-5">
          <ShieldAlert className="w-7 h-7 text-slate-600" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Organismos de Apoyo</h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Directorio de Instituciones Aliadas para Emergencias</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 h-fit">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center">
            <Plus className="w-4 h-4 mr-2" /> Nuevo Organismo
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nombre de la Institución</label>
              <input type="text" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} required
                className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                placeholder="Ej: Protección Civil Nacional" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tipo / Especialidad</label>
              <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} required
                className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-xs transition-all">
                <option value="">Seleccione...</option>
                <option value="Protección Civil">Protección Civil</option>
                <option value="Bomberos (Otros Municipios)">Bomberos (Otros Municipios)</option>
                <option value="Policía Nacional / Estadal">Policía Nacional / Estadal</option>
                <option value="Guardia Nacional">Guardia Nacional</option>
                <option value="Grupos de Rescate Voluntario">Grupos de Rescate Voluntario</option>
                <option value="Hospital / Clínica">Hospital / Clínica</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Contacto (Radio / Teléfono)</label>
              <input type="text" value={formData.contacto} onChange={e => setFormData({...formData, contacto: e.target.value})}
                className="w-full p-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
                placeholder="Frecuencia VHF o Número" />
            </div>
            <button type="submit"
              className="w-full bg-slate-900 hover:bg-black text-white font-black py-3 rounded-xl transition-all shadow-lg text-[10px] uppercase tracking-widest">
              Registrar Organismo
            </button>
          </form>
        </div>

        {/* Tabla */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
            <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-[0.2em]">Directorio Institucional</h3>
            <span className="text-[10px] font-black text-slate-400 bg-white px-3 py-1.5 rounded-full border border-slate-100 uppercase tracking-widest">
              {organismos.length} Registros
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50">
                  <th className="p-5">Institución</th>
                  <th className="p-5">Tipo</th>
                  <th className="p-5">Contacto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr><td colSpan="3" className="p-16 text-center">
                    <RefreshCw className="animate-spin w-6 h-6 text-slate-300 mx-auto" />
                  </td></tr>
                ) : organismos.length === 0 ? (
                  <tr><td colSpan="3" className="p-16 text-center text-[10px] font-black text-slate-300 uppercase tracking-widest">
                    No se han registrado organismos.
                  </td></tr>
                ) : organismos.map(org => (
                  <tr key={org.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-5 font-black text-slate-800 text-sm uppercase">{org.nombre}</td>
                    <td className="p-5">
                      <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full border ${TIPO_BADGE[org.tipo] || 'bg-slate-50 text-slate-600 border-slate-100'}`}>
                        {org.tipo}
                      </span>
                    </td>
                    <td className="p-5 font-mono text-xs text-slate-500">{org.contacto || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GestionOrganismos;
