export const getUserLevel = (rango) => {
  const adminRoles = ['SuperUsuario', 'Comandante', 'Mayor', 'Coronel', 'Teniente Coronel'];
  const supervisorRoles = ['Jefe de Sección', 'Capitán', 'Teniente', 'Subteniente', 'Sargento Mayor', 'Sargento Primero', 'Sargento Segundo'];
  
  if (rango === 'Administrativo') return 0; // Nivel 0: Solo RRHH
  if (adminRoles.includes(rango)) return 1; // Nivel 1: Administradores (Comando)
  if (supervisorRoles.includes(rango)) return 2; // Nivel 2: Supervisores
  return 3; // Nivel 3: Operativos
};

/**
 * Verifica si el usuario tiene un permiso específico.
 * @param {Object} user - El objeto usuario desde el estado global.
 * @param {string} permissionKey - El permiso a buscar (ej: 'auditoria:ver').
 * @param {Object} mandoEstado - Estado actual de la guardia (opcional).
 */
export const hasPermission = (user, permissionKey, mandoEstado = null) => {
  if (!user) return false;
  
  // SuperUsuario siempre tiene permiso
  if (user.permisos === '*' || user.rango === 'SuperUsuario') return true;
  
  // Permisos dinámicos para Jefe de Servicio
  // El Jefe de Servicio tiene permisos de escritura en novedades y servicios si la guardia está abierta
  if (user.esJefeServicio && mandoEstado?.estatus_mando === 'Abierto') {
    const [module, action] = permissionKey.split(':');
    if ((module === 'novedades' || module === 'servicios') && (action === 'crear' || action === 'editar')) {
      return true;
    }
  }

  if (!user.permisos) return false;

  try {
    const permisos = JSON.parse(user.permisos);
    // Si es un array de strings ['auditoria:ver', 'servicios:crear']
    if (Array.isArray(permisos)) {
      return permisos.includes(permissionKey);
    }
    // Si es un objeto { auditoria: ['ver', 'editar'] }
    if (typeof permisos === 'object') {
      const [module, action] = permissionKey.split(':');
      return permisos[module] && permisos[module].includes(action);
    }
  } catch (e) {
    // Si no es JSON, quizás es una cadena simple
    return user.permisos.includes(permissionKey);
  }
  
  return false;
};

export const isRRHH = (rango) => rango === 'Administrativo' || rango === 'SuperUsuario';
export const isComando = (rango) => getUserLevel(rango) === 1;
export const canViewAdmin = (level) => level <= 2 || level === 0;
export const canManageUsers = (level) => level <= 1 || level === 0;
export const canViewLogs = (level) => level === 1;

