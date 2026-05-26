import React, { useState } from 'react';

const RegistroServicio = () => {
  const [formData, setFormData] = useState({
    fecha: '',
    tipo_incidente: '',
    ubicacion: '',
    descripcion: '',
    recursos_usados: ''
  });
  const [status, setStatus] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: 'loading', message: 'Guardando registro...' });

    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/servicios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Error al guardar el registro');
      }

      setStatus({ type: 'success', message: '¡Registro guardado exitosamente!' });
      setFormData({
        fecha: '',
        tipo_incidente: '',
        ubicacion: '',
        descripcion: '',
        recursos_usados: ''
      });
    } catch (error) {
      console.error(error);
      setStatus({ type: 'error', message: 'Error de conexión con el servidor.' });
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-200">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 border-b pb-4">Registrar Nuevo Servicio</h2>

      {status.message && (
        <div className={`p-4 mb-6 rounded-lg ${status.type === 'success' ? 'bg-green-100 text-green-700 border border-green-200' :
          status.type === 'error' ? 'bg-red-100 text-red-700 border border-red-200' :
            'bg-blue-100 text-blue-700 border border-blue-200'
          }`}>
          {status.message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha y Hora</label>
            <input
              type="datetime-local"
              name="fecha"
              value={formData.fecha}
              onChange={handleChange}
              required
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Incidente</label>
            <select
              name="tipo_incidente"
              value={formData.tipo_incidente}
              onChange={handleChange}
              required
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all bg-white"
            >
              <option value="">Seleccione una opción...</option>
              <option value="Incendio Forestal">Incendio Forestal</option>
              <option value="Rescate de Montaña">Rescate de Montaña</option>
              <option value="Rescate Vehicular">Rescate Vehicular</option>
              <option value="Atención Pre-hospitalaria">Atención Pre-hospitalaria</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Ubicación / Coordenadas</label>
          <input
            type="text"
            name="ubicacion"
            value={formData.ubicacion}
            onChange={handleChange}
            required
            placeholder="Ej: Sector Sabas Nieves, P.N. Waraira Repano"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Descripción del Evento</label>
          <textarea
            name="descripcion"
            value={formData.descripcion}
            onChange={handleChange}
            rows="4"
            placeholder="Detalles sobre la situación, magnitud, personas afectadas..."
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all resize-none"
          ></textarea>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Recursos Utilizados</label>
          <input
            type="text"
            name="recursos_usados"
            value={formData.recursos_usados}
            onChange={handleChange}
            placeholder="Ej: 2 Vehículos, 5 Bomberos, Herramientas manuales"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
          />
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="button"
            onClick={() => setFormData({ fecha: '', tipo_incidente: '', ubicacion: '', descripcion: '', recursos_usados: '' })}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg mr-4 hover:bg-gray-50 transition-colors font-medium"
          >
            Limpiar
          </button>
          <button
            type="submit"
            disabled={status.type === 'loading'}
            className="px-6 py-3 bg-red-700 text-white rounded-lg hover:bg-red-800 transition-colors font-medium shadow-sm"
          >
            {status.type === 'loading' ? 'Guardando...' : 'Guardar Registro'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RegistroServicio;

