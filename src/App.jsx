import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { UIProvider } from './context/UIContext';
import { ThemeProvider } from './context/ThemeContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Historial from './pages/Historial';
import ReporteDiario from './pages/ReporteDiario';

// Operaciones
import LibroNovedades from './pages/LibroNovedades';
import PlanillaIncendio from './pages/PlanillaIncendio';
import PlanillaPrehospitalaria from './pages/PlanillaPrehospitalaria';
import PlanillaRescateOtros from './pages/PlanillaRescateOtros';
import PlanillaServiciosVarios from './pages/PlanillaServiciosVarios';

// Administración
import FichaRRHH from './pages/FichaRRHH';
import GestionFuncionarios from './pages/GestionFuncionarios';
import PerfilFuncionario from './pages/PerfilFuncionario';
import GestionUnidades from './pages/GestionUnidades';
import GestionOrganismos from './pages/GestionOrganismos';
import ReporteDisciplinario from './pages/ReporteDisciplinario';
import GestionInfraestructura from './pages/GestionInfraestructura';
import Configuracion from './pages/Configuracion';
import GestionUsuarios from './pages/GestionUsuarios';
import GestionJefesSeccion from './pages/GestionJefesSeccion';
import GestionInventario from './pages/GestionInventario';

// Monitoreo
import Auditoria from './pages/Auditoria';
import SystemLogs from './pages/SystemLogs';
import PronosticoClima from './pages/PronosticoClima';
import SalaRadio from './pages/SalaRadio';

import { getUserLevel, canViewAdmin, canManageUsers, canViewLogs, isRRHH, isComando, hasPermission } from './utils/auth';

function App() {
  const [user, setUser] = useState(null);
  const [activeRoles, setActiveRoles] = useState(null);
  const [mandoEstado, setMandoEstado] = useState({ seccion_activa: '', estatus_mando: 'Cerrado' });

  const fetchData = async () => {
    try {
      const [resRoles, resMando] = await Promise.all([
        fetch(`http://${window.location.hostname}:5000/api/roles-diarios/actual`),
        fetch(`http://${window.location.hostname}:5000/api/mando/estado`)
      ]);
      
      if (resRoles.ok) {
        const data = await resRoles.json();
        setActiveRoles(data);
      }
      if (resMando.ok) {
        const data = await resMando.json();
        setMandoEstado(data);
      }
    } catch (e) {
      console.error('Error fetching app data:', e);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
      // Polling opcional para mantener el estado sincronizado
      const interval = setInterval(fetchData, 30000); // Cada 30 seg
      return () => clearInterval(interval);
    }
  }, [user]);
  
  if (!user) {
    return (
      <ThemeProvider>
        <UIProvider>
          <Router>
            <Routes>
              <Route path="/login" element={<Login onLogin={setUser} />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </Router>
        </UIProvider>
      </ThemeProvider>
    );
  }

  const level = getUserLevel(user.rango);
  const isGuardiaAbierta = mandoEstado.estatus_mando === 'Abierto';
  
  // Es Jefe de Sección de la sección activa?
  const isJefeSeccionActivo = user.rango === 'Jefe de Sección' && mandoEstado.seccion_activa === user.seccion && isGuardiaAbierta;
  
  // Es Jefe de Servicio o Cuartelero? Solo vale si la guardia está abierta
  const isJefeServicios = isGuardiaAbierta && activeRoles && activeRoles.jefe_servicios_cedula === user.cedula;
  const isCuartelero = isGuardiaAbierta && activeRoles && activeRoles.cuartelero_cedula === user.cedula;

  // Permisos de escritura
  const canWriteNovedades = isJefeSeccionActivo || isCuartelero || isJefeServicios || level === 1; // Level 1 is Command/Admin
  const canWriteReportes = isJefeSeccionActivo || isJefeServicios || level === 1;

  const dynamicRoleProps = { isJefeSeccion: isJefeSeccionActivo, isJefeServicios, isCuartelero, mandoEstado };
  const supervisorCedula = activeRoles?.asignado_por_cedula || null;

  return (
    <ThemeProvider>
      <UIProvider>
        <Router>
          <Layout user={user} onLogout={() => setUser(null)} level={level} dynamicRoles={dynamicRoleProps}>
            <Routes>
              {canViewAdmin(level) && <Route path="/" element={<Dashboard user={user} activeRoles={activeRoles} onRolesUpdate={fetchData} />} />}
              <Route path="/registro/novedades" element={<LibroNovedades user={user} supervisor_cedula={supervisorCedula} mandoEstado={mandoEstado} />} />
              <Route path="/historial" element={<Historial />} />
              <Route path="/reporte-diario" element={<ReporteDiario />} />
              <Route path="/sala-radio" element={<SalaRadio user={user} mandoEstado={mandoEstado} />} />
              <Route path="/registro/incendio" element={<PlanillaIncendio user={user} supervisor_cedula={supervisorCedula} mandoEstado={mandoEstado} />} />
              <Route path="/registro/prehospitalaria" element={<PlanillaPrehospitalaria user={user} supervisor_cedula={supervisorCedula} mandoEstado={mandoEstado} />} />
              <Route path="/registro/rescate" element={<PlanillaRescateOtros user={user} supervisor_cedula={supervisorCedula} mandoEstado={mandoEstado} />} />
              <Route path="/registro/servicios-varios" element={<PlanillaServiciosVarios user={user} supervisor_cedula={supervisorCedula} mandoEstado={mandoEstado} />} />
              {isRRHH(user?.rango) && <Route path="/admin/administracion" element={<FichaRRHH user={user} />} />}
              {isComando(user?.rango) && <Route path="/admin/funcionarios" element={<GestionFuncionarios user={user} />} />}
              {canManageUsers(level) && <Route path="/admin/funcionarios/:id" element={<PerfilFuncionario user={user} />} />}
              {canViewAdmin(level) && (
                <>
                  <Route path="/admin/unidades" element={<GestionUnidades user={user} />} />
                  <Route path="/admin/organismos" element={<GestionOrganismos user={user} />} />
                  <Route path="/admin/infraestructura" element={<GestionInfraestructura user={user} />} />
                </>
              )}
              {isComando(user?.rango) && <Route path="/admin/reportes-disciplinarios" element={<ReporteDisciplinario user={user} />} />}
              {canViewLogs(level) && (
                <>
                  <Route path="/admin/auditoria" element={<Auditoria />} />
                  <Route path="/admin/inventario" element={<GestionInventario user={user} />} />
                  <Route path="/admin/logs" element={<SystemLogs />} />
              <Route path="/monitoreo/clima" element={<PronosticoClima />} />
              <Route path="/admin/configuracion" element={<Configuracion user={user} />} />
                  <Route path="/admin/usuarios" element={<GestionUsuarios user={user} />} />
                  {user?.rango === 'SuperUsuario' && <Route path="/admin/mando" element={<GestionJefesSeccion user={user} />} />}
                </>
              )}
              <Route path="*" element={<Navigate to={isJefeSeccionActivo ? "/" : (canWriteNovedades ? "/registro/novedades" : "/historial")} replace />} />
            </Routes>
          </Layout>
        </Router>
      </UIProvider>
    </ThemeProvider>
  );
}

export default App;
