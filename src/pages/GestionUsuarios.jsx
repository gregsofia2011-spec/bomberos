import React, { useState, useEffect } from 'react';
import { Users, Shield, Key, Edit2, Trash2, Save, X, Check, Search, Plus, UserPlus, Lock, LayoutGrid, CheckSquare, Square, UserCog } from 'lucide-react';
import { hasPermission } from '../utils/auth';
import { useUI } from '../context/UIContext';

const GestionUsuarios = ({ user }) => {
  const { showAlert, showConfirm } = useUI();
  const [activeTab, setActiveTab] = useState('usuarios'); 
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [editingItem, setEditingItem] = useState(null); 
  const [showModal, setShowModal] = useState(false);
  const [itemType, setItemType] = useState(''); // 'user', 'role', 'user_perms'
  
  // Formulario de Usuario
  const [userData, setUserData] = useState({
    cedula: '', nombre: '', apellido: '', rango: 'Bombero', contrasena: '', codigo_funcionario: '', estatus: 'Activo', role_id: '', seccion: ''
  });

  // Formulario de Rol
  const [roleName, setRoleName] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState({});

  const rangos = ['SuperUsuario', 'Jefe de Sección', 'Comandante', 'Mayor', 'Coronel', 'Teniente Coronel', 'Capitán', 'Teniente', 'Subteniente', 'Sargento Mayor', 'Sargento Primero', 'Sargento Segundo', 'Cabo Primero', 'Cabo Segundo', 'Distinguidos', 'Bombero', 'Administrativo'];

  const modulos = [
    { id: 'dashboard', nombre: 'Dashboard', desc: 'Panel de estadísticas generales' },
    { id: 'servicios', nombre: 'Servicios Operativos', desc: 'Incendios, Rescates y Prehospitalaria' },
    { id: 'novedades', nombre: 'Libro de Novedades', desc: 'Registro diario de novedades' },
    { id: 'personal', nombre: 'Personal / RRHH', desc: 'Fichas, expedientes y faltas' },
    { id: 'infraestructura', nombre: 'Infraestructura', desc: 'Parques y puestos de control' },
    { id: 'auditoria', nombre: 'Auditoría', desc: 'Trazabilidad de acciones de usuarios' },
    { id: 'mantenimiento', nombre: 'Mantenimiento', desc: 'Respaldos y limpieza de base de datos' }
  ];

  const acciones = [
    { id: 'ver', nombre: 'VER' },
    { id: 'crear', nombre: 'CREAR' },
    { id: 'editar', nombre: 'EDITAR' },
    { id: 'eliminar', nombre: 'ELIMINAR' }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resUsers, resRoles] = await Promise.all([
        fetch(`http://${window.location.hostname}:5000/api/usuarios`),
        fetch(`http://${window.location.hostname}:5000/api/roles`)
      ]);
      const uData = await resUsers.json();
      const rData = await resRoles.json();
      setUsuarios(Array.isArray(uData) ? uData : []);
      setRoles(Array.isArray(rData) ? rData : []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenUserModal = (u = null) => {
    setItemType('user');
    if (u) {
      setEditingItem(u);
      setUserData({
        cedula: u.cedula,
        nombre: u.nombre,
        apellido: u.apellido,
        rango: u.rango,
        contrasena: '', 
        codigo_funcionario: u.codigo_funcionario || '',
        estatus: u.estatus || 'Activo',
        role_id: u.role_id || '',
        seccion: u.seccion || ''
      });
    } else {
      setEditingItem(null);
      setUserData({
        cedula: '', nombre: '', apellido: '', rango: 'Bombero', contrasena: '123456', codigo_funcionario: '', estatus: 'Activo', role_id: '', seccion: ''
      });
    }
    setShowModal(true);
  };

  const handleOpenRoleModal = (role = null) => {
    setItemType('role');
    if (role) {
      setEditingItem(role);
      setRoleName(role.nombre);
      try {
        setSelectedPermissions(JSON.parse(role.permisos_json || '{}'));
      } catch (e) {
        setSelectedPermissions({});
      }
    } else {
      setEditingItem(null);
      setRoleName('');
      setSelectedPermissions({});
    }
    setShowModal(true);
  };

  const handleOpenUserPermissions = (u) => {
    setItemType('user_perms');
    setEditingItem(u);
    try {
      setSelectedPermissions(JSON.parse(u.permisos || '{}'));
    } catch (e) {
      setSelectedPermissions({});
    }
    setShowModal(true);
  };

  const togglePermission = (moduloId, accionId) => {
    const newPerms = { ...selectedPermissions };
    if (!newPerms[moduloId]) newPerms[moduloId] = [];
    if (newPerms[moduloId].includes(accionId)) {
      newPerms[moduloId] = newPerms[moduloId].filter(a => a !== accionId);
    } else {
      newPerms[moduloId].push(accionId);
    }
    setSelectedPermissions(newPerms);
  };

  const toggleRow = (moduloId) => {
    const newPerms = { ...selectedPermissions };
    const allActions = acciones.map(a => a.id);
    const currentActions = newPerms[moduloId] || [];
    newPerms[moduloId] = currentActions.length === allActions.length ? [] : allActions;
    setSelectedPermissions(newPerms);
  };

  const saveUser = async () => {
    if (!userData.cedula || !userData.nombre || !userData.apellido) return showAlert("Faltan datos obligatorios", "error");
    const url = editingItem ? `http://${window.location.hostname}:5000/api/usuarios/${editingItem.id}` : `http://${window.location.hostname}:5000/api/usuarios`;
    try {
      const res = await fetch(url, {
        method: editingItem ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...userData, usuario_cedula: user.cedula })
      });
      if (res.ok) { 
        showAlert(editingItem ? "Usuario actualizado" : "Usuario registrado", "success");
        setShowModal(false); 
        fetchData(); 
      }
    } catch (e) { 
      console.error(e);
      showAlert("Error de conexión", "error");
    }
  };

  const confirmDelete = (id, type = 'user') => {
    // Protección para perfiles críticos
    if (type === 'role') {
      const role = roles.find(r => r.id === id);
      if (role && (role.nombre === 'Root' || role.nombre === 'Admin')) {
        return showAlert("No se pueden eliminar perfiles críticos del sistema", "error");
      }
    }

    const msg = type === 'user' 
      ? '¿Estás seguro de eliminar permanentemente a este funcionario? Esta acción no se puede deshacer.'
      : '¿Estás seguro de eliminar este perfil? Los usuarios vinculados perderán sus permisos.';

    showConfirm(msg, async () => {
      const endpoint = type === 'user' 
        ? `http://${window.location.hostname}:5000/api/usuarios/${id}/delete`
        : `http://${window.location.hostname}:5000/api/roles/${id}`;
      
      const method = type === 'user' ? 'POST' : 'DELETE';

      try {
        const res = await fetch(endpoint, {
          method: method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario_cedula: user.cedula })
        });
        const data = await res.json();
        if (res.ok) {
          showAlert(`${type === 'user' ? 'Usuario' : 'Perfil'} eliminado correctamente`, "success");
          fetchData();
        } else {
          showAlert(data.error || "Error en la operación", "error");
        }
      } catch (e) { 
        showAlert("Error de conexión", "error");
      }
    });
  };

  const saveRole = async () => {
    if (!roleName) return showAlert("Ingrese un nombre para el rol", "error");
    const url = editingItem ? `http://${window.location.hostname}:5000/api/roles/${editingItem.id}` : `http://${window.location.hostname}:5000/api/roles`;
    try {
      const res = await fetch(url, {
        method: editingItem ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: roleName, permisos_json: JSON.stringify(selectedPermissions), usuario_cedula: user.cedula })
      });
      if (res.ok) { 
        showAlert("Perfil guardado", "success");
        setShowModal(false); 
        fetchData(); 
      }
    } catch (e) { 
      console.error(e);
      showAlert("Error de conexión", "error");
    }
  };

  const saveUserPermissions = async (permisosManual = null) => {
    try {
      const permsToSave = permisosManual || selectedPermissions;
      const res = await fetch(`http://${window.location.hostname}:5000/api/usuarios/${editingItem.id}/permisos`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permisos: JSON.stringify(permsToSave), usuario_cedula: user.cedula })
      });
      if (res.ok) { 
        showAlert("Permisos actualizados", "success");
        setShowModal(false); 
        fetchData(); 
      }
    } catch (e) { 
      console.error(e);
      showAlert("Error de conexión", "error");
    }
  };

  const applyRoleToUser = (roleId) => {
    const role = roles.find(r => r.id === parseInt(roleId));
    if (role) {
      if (role.permisos_json === '*') {
        setSelectedPermissions('*');
      } else {
        try {
          setSelectedPermissions(JSON.parse(role.permisos_json));
        } catch (e) {
          setSelectedPermissions({});
        }
      }
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center uppercase tracking-tight">
            <Shield className="w-7 h-7 mr-3 text-slate-600" />
            Gestión Administrativa
          </h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Control centralizado de usuarios, roles y permisos del sistema.</p>
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <input 
              type="text" 
              placeholder="Buscar por nombre o CI..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-slate-800 outline-none font-bold text-sm transition-all"
            />
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
          </div>
          <button 
            onClick={() => handleOpenUserModal()}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-black text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg transition-all hover:scale-105"
          >
            <UserPlus className="w-4 h-4 mr-2" /> Nuevo Usuario
          </button>
        </div>
      </div>

      <div className="flex border-b border-gray-200">
        <button onClick={() => setActiveTab('usuarios')} className={`px-8 py-4 font-black text-xs uppercase tracking-widest transition-colors relative ${activeTab === 'usuarios' ? 'text-slate-900' : 'text-gray-400 hover:text-gray-600'}`}>
          <div className="flex items-center"><Users className="w-4 h-4 mr-2" /> Usuarios</div>
          {activeTab === 'usuarios' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-900 rounded-t-full" />}
        </button>
        <button onClick={() => setActiveTab('roles')} className={`px-8 py-4 font-black text-xs uppercase tracking-widest transition-colors relative ${activeTab === 'roles' ? 'text-slate-900' : 'text-gray-400 hover:text-gray-600'}`}>
          <div className="flex items-center"><LayoutGrid className="w-4 h-4 mr-2" /> Perfiles de Acceso</div>
          {activeTab === 'roles' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-900 rounded-t-full" />}
        </button>
      </div>

      {activeTab === 'usuarios' ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="p-4 font-black text-gray-400 uppercase text-[10px] tracking-wider">Funcionario</th>
                <th className="p-4 font-black text-gray-400 uppercase text-[10px] tracking-wider">Cédula</th>
                <th className="p-4 font-black text-gray-400 uppercase text-[10px] tracking-wider text-center">Rol Asignado</th>
                <th className="p-4 font-black text-gray-400 uppercase text-[10px] tracking-wider text-center">Estado</th>
                <th className="p-4 font-black text-gray-400 uppercase text-[10px] tracking-wider text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {usuarios.filter(u => (u.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) || (u.cedula || '').includes(searchTerm)).map(u => (
                <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="p-4 flex items-center">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center mr-3 font-black text-emerald-700 text-xs shadow-sm">{(u.nombre || '?')[0]}{(u.apellido || '?')[0]}</div>
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-800">{u.nombre} {u.apellido}</span>
                      <span className="text-[10px] text-gray-400 font-black uppercase tracking-tighter">{u.rango}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-gray-500 font-bold">{u.cedula}</td>
                  <td className="p-4 text-center">
                    {u.rol_nombre ? (
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm">{u.rol_nombre}</span>
                    ) : (
                      <span className="px-3 py-1 bg-gray-50 text-gray-400 border border-gray-100 rounded-full text-[9px] font-bold uppercase tracking-widest">Sin Perfil</span>
                    )}
                  </td>
                  <td className="p-4 text-center font-black text-slate-400">
                    {u.seccion ? `SEC-${u.seccion}` : '—'}
                  </td>
                  <td className="p-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm ${u.estatus === 'Activo' ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>{u.estatus}</span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end space-x-1">
                      <button onClick={() => handleOpenUserPermissions(u)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors" title="Ajustar Permisos"><Key className="w-4 h-4" /></button>
                      <button onClick={() => handleOpenUserModal(u)} className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors" title="Editar Datos"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => confirmDelete(u.id, 'user')} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roles.map(r => (
            <div key={r.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-1 bg-emerald-500 h-full" />
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600"><Shield className="w-6 h-6" /></div>
                <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleOpenRoleModal(r)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><Edit2 className="w-4 h-4" /></button>
                  {r.nombre !== 'Root' && r.nombre !== 'Admin' && (
                    <button onClick={() => confirmDelete(r.id, 'role')} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
              </div>
              <h4 className="text-lg font-black text-gray-800 uppercase tracking-tight leading-none">{r.nombre}</h4>
              <p className="text-[10px] text-gray-400 font-black uppercase mt-1 tracking-widest">Nivel de Acceso</p>
              <div className="mt-6 flex flex-wrap gap-1.5">
                {r.permisos_json === '*' ? (
                   <span className="text-[9px] font-black bg-purple-100 px-2 py-1 rounded-lg text-purple-700 uppercase tracking-widest border border-purple-200">Acceso Total (*)</span>
                ) : (
                  Object.keys(JSON.parse(r.permisos_json || '{}')).map(m => <span key={m} className="text-[9px] font-black bg-gray-50 px-2 py-1 rounded-lg text-gray-500 uppercase tracking-widest border border-gray-100">{m}</span>)
                )}
              </div>
            </div>
          ))}
          <button onClick={() => handleOpenRoleModal()} className="border-2 border-dashed border-gray-200 rounded-2xl p-6 flex flex-col items-center justify-center text-gray-400 hover:border-emerald-500 hover:text-emerald-500 bg-gray-50/30 transition-all hover:bg-emerald-50/30 group">
            <Plus className="w-10 h-10 mb-2 group-hover:scale-110 transition-transform" /> 
            <span className="font-black uppercase text-xs tracking-widest">Crear Nuevo Perfil</span>
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/80 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in duration-300">
            <div className="p-6 bg-white border-b border-slate-100 flex justify-between items-center">
               <div className="flex items-center">
                 <div className="p-2 bg-emerald-50 rounded-xl mr-3"><UserCog className="w-6 h-6 text-emerald-600" /></div>
                 <h3 className="text-xl font-black uppercase tracking-tighter text-slate-900">
                    {itemType === 'user' ? (editingItem ? 'Editar Funcionario' : 'Nuevo Funcionario') : 
                     itemType === 'role' ? (editingItem ? 'Editar Perfil' : 'Nuevo Perfil') : 'Configurar Permisos'}
                 </h3>
               </div>
               <button onClick={() => setShowModal(false)} className="hover:bg-slate-50 p-2 rounded-full transition-colors text-slate-400"><X className="w-6 h-6" /></button>
            </div>

            <div className="p-8 overflow-y-auto flex-1 bg-gray-50">
              {itemType === 'user' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div><label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest">Cédula</label><input type="text" value={userData.cedula} onChange={e => setUserData({...userData, cedula: e.target.value})} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-emerald-500 font-bold shadow-sm bg-white" /></div>
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest">Nombre</label><input type="text" value={userData.nombre} onChange={e => setUserData({...userData, nombre: e.target.value})} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-emerald-500 font-bold shadow-sm bg-white" /></div>
                      <div><label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest">Apellido</label><input type="text" value={userData.apellido} onChange={e => setUserData({...userData, apellido: e.target.value})} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-emerald-500 font-bold shadow-sm bg-white" /></div>
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest text-emerald-600">Perfil del Sistema</label>
                      <select 
                        value={userData.role_id} 
                        onChange={e => setUserData({...userData, role_id: e.target.value})} 
                        className="w-full p-4 border-2 border-emerald-500/20 bg-emerald-50/50 text-emerald-900 rounded-2xl outline-none focus:border-emerald-500 font-black shadow-sm"
                      >
                        <option value="">Seleccionar Perfil...</option>
                        {roles.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div><label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest">Jerarquía / Rango</label><select value={userData.rango} onChange={e => setUserData({...userData, rango: e.target.value})} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-emerald-500 font-bold shadow-sm bg-white">{rangos.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
                    <div><label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest">Contraseña {editingItem && '(Vacío = Sin cambios)'}</label><input type="password" value={userData.contrasena} onChange={e => setUserData({...userData, contrasena: e.target.value})} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-emerald-500 font-bold shadow-sm bg-white" /></div>
                    <div><label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest">Estado de Cuenta</label><select value={userData.estatus} onChange={e => setUserData({...userData, estatus: e.target.value})} className="w-full p-4 border-2 border-gray-100 rounded-2xl outline-none focus:border-emerald-500 font-bold shadow-sm bg-white"><option value="Activo">Activo</option><option value="Inactivo">Inactivo</option></select></div>
                    {userData.rango === 'Jefe de Sección' && (
                      <div>
                        <label className="block text-xs font-black text-amber-600 uppercase mb-1 tracking-widest">Sección Asignada (A, B o C)</label>
                        <select value={userData.seccion} onChange={e => setUserData({...userData, seccion: e.target.value})} className="w-full p-4 border-2 border-amber-200 bg-amber-50/30 rounded-2xl outline-none focus:border-amber-500 font-black shadow-sm">
                          <option value="">Seleccione Sección...</option>
                          <option value="A">Sección A</option>
                          <option value="B">Sección B</option>
                          <option value="C">Sección C</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {itemType === 'role' && (
                <div className="space-y-8">
                  <div><label className="block text-xs font-black text-gray-400 uppercase mb-1 tracking-widest">Nombre del Perfil</label><input type="text" value={roleName} onChange={e => setRoleName(e.target.value)} className="w-full p-5 border-2 border-gray-100 rounded-2xl outline-none focus:border-emerald-500 font-black text-2xl uppercase shadow-sm bg-white" placeholder="EJ: ADMINISTRADOR TÉCNICO" /></div>
                  <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
                    {modulos.map(m => (
                      <div key={m.id} className="grid grid-cols-12 items-center p-4 border-b last:border-0 hover:bg-gray-50 transition-colors">
                        <div className="col-span-4 font-black text-gray-700 text-xs uppercase tracking-wider">{m.nombre}</div>
                        <div className="col-span-8 flex justify-around">
                          {acciones.map(a => {
                            const active = selectedPermissions[m.id]?.includes(a.id);
                            return <button key={a.id} onClick={() => togglePermission(m.id, a.id)} className={`px-4 py-2 rounded-xl text-[10px] font-black border-2 transition-all ${active ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-100' : 'border-gray-50 text-gray-300 hover:text-gray-400'}`}>{a.nombre}</button>
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {itemType === 'user_perms' && (
                <div className="space-y-6">
                  <div className="bg-blue-50/50 p-6 rounded-3xl border border-blue-100 flex items-center justify-between shadow-sm">
                    <div><h4 className="font-black text-blue-900 uppercase tracking-tight">Vincular con Perfil</h4><p className="text-[10px] text-blue-600 font-black uppercase tracking-widest mt-1">Cargar plantilla de permisos predefinida.</p></div>
                    <select onChange={(e) => applyRoleToUser(e.target.value)} className="p-3 rounded-2xl border-2 border-blue-200 font-black text-blue-900 outline-none bg-white shadow-sm"><option value="">Seleccionar Perfil...</option>{roles.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select>
                  </div>
                  <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
                    <div className="grid grid-cols-12 bg-slate-50 border-b border-slate-100 p-4 font-black text-[9px] uppercase tracking-[0.2em] text-center text-slate-400">
                      <div className="col-span-4 text-left pl-4">Módulo de Sistema</div>
                      {acciones.map(a => <div key={a.id} className="col-span-2">{a.nombre}</div>)}
                    </div>
                    {modulos.map(m => (
                      <div key={m.id} className="grid grid-cols-12 items-center p-4 border-b last:border-0">
                        <div className="col-span-4 font-black text-gray-700 text-xs uppercase flex justify-between items-center pr-6">{m.nombre} <button onClick={() => toggleRow(m.id)} className="text-gray-200 hover:text-emerald-500 transition-colors"><CheckSquare className="w-5 h-5" /></button></div>
                        <div className="col-span-8 grid grid-cols-4 gap-3">
                          {acciones.map(a => {
                            const active = selectedPermissions[m.id]?.includes(a.id);
                            return <button key={a.id} onClick={() => togglePermission(m.id, a.id)} className={`flex items-center justify-center py-4 rounded-2xl text-[10px] font-black border-2 transition-all ${active ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg' : 'border-gray-50 text-gray-100'}`}>{active ? <Check className="w-4 h-4" /> : <div className="w-2 h-2 rounded-full bg-gray-100" />}</button>
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 bg-white border-t border-gray-100 flex justify-end gap-4">
              <button onClick={() => setShowModal(false)} className="px-8 py-3 text-gray-400 font-black uppercase text-xs tracking-widest hover:text-gray-600 transition-colors">Cancelar Operación</button>
              <button onClick={itemType === 'user' ? saveUser : (itemType === 'role' ? saveRole : saveUserPermissions)} className="px-12 py-4 bg-slate-900 text-white font-black uppercase text-xs tracking-widest rounded-xl hover:bg-black shadow-xl flex items-center transition-all hover:scale-105 active:scale-95"><Save className="w-4 h-4 mr-3" /> {editingItem ? 'Confirmar Cambios' : 'Registrar Nuevo'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionUsuarios;
