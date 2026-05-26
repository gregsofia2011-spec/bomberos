import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Flame, HeartPulse, HardHat, FileText, Users, Truck, ShieldAlert, LogOut, Eye, AlertOctagon, Book, AlertTriangle, Menu, X, Mountain, Settings, Shield, Key, Briefcase, ChevronDown, ChevronUp, Package, Moon, Sun, Navigation, Radio } from 'lucide-react';
import { canViewAdmin, canManageUsers, canViewLogs, isRRHH, isComando } from '../utils/auth';
import { useTheme } from '../context/ThemeContext';
import { useUI } from '../context/UIContext';
import { io } from 'socket.io-client';

const Layout = ({ children, user, onLogout, level, dynamicRoles }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { theme } = useTheme();
  const { showAlert } = useUI();
  const [flyoutTop, setFlyoutTop] = useState(0);
  const emergenciesRef = useRef(null);

  useEffect(() => {
    const socket = io(`http://${window.location.hostname}:5000`);
    
    socket.on('nueva_emergencia', (data) => {
      showAlert(`🚨 NUEVA EMERGENCIA: ${data.tipo} en ${data.ubicacion}`, 'info');
      // Reproducir sonido de alerta si es posible
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2557/2557-preview.mp3');
      audio.play().catch(e => console.log("Audio block by browser"));
    });

    socket.on('alerta_stock', (data) => {
      showAlert(`⚠️ STOCK BAJO: ${data.nombre} (${data.stock} restantes)`, 'warning');
    });

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const { isJefeSeccion, isJefeServicios, isCuartelero } = dynamicRoles || {};
  const canWriteNovedades = isJefeSeccion || isCuartelero || isJefeServicios;
  const canWriteReportes = isJefeSeccion || isJefeServicios;

  let activeRoleLabel = null;
  let roleColor = 'bg-gray-100 text-gray-800 border-gray-200';
  if (isJefeSeccion) { activeRoleLabel = 'Jefe de Sección'; roleColor = 'bg-blue-100 text-blue-800 border-blue-200'; }
  else if (isJefeServicios) { activeRoleLabel = 'Jefe de Servicios'; roleColor = 'bg-green-100 text-green-800 border-green-200'; }
  else if (isCuartelero) { activeRoleLabel = 'Cuartelero / Partero'; roleColor = 'bg-amber-100 text-amber-800 border-amber-200'; }
    const getLinkClass = (path) => {
    return `w-full flex items-center p-3.5 rounded-2xl transition-all duration-300 ${
      location.pathname === path 
        ? 'bg-white text-red-900 font-bold shadow-[0_10px_20px_rgba(255,255,255,0.2)] scale-[1.02]' 
        : 'hover:bg-white/10 text-red-100 hover:scale-[1.02]'
    }`;
  };

  return (
    <div className="flex h-screen mesh-bg font-sans overflow-hidden transition-colors duration-500">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 z-40 md:hidden backdrop-blur-sm" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Floating Modern Version */}
      <aside
        style={{ backgroundColor: theme.sidebarColor }}
        className={`w-72 m-4 rounded-[2.5rem] text-white flex flex-col z-50 fixed inset-y-0 left-0 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-all duration-500 ease-in-out shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/10 backdrop-blur-2xl bg-opacity-90`}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>

        <div className="p-8 text-center border-b border-red-700/50 flex flex-col items-center justify-center relative">
          <button 
            className="md:hidden absolute top-4 right-4 text-red-200 hover:text-white"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X className="w-6 h-6" />
          </button>
          <div className="w-16 h-16 mb-4 bg-white/10 p-2 rounded-2xl border border-white/20 flex items-center justify-center shadow-sm">
            <img
              src={theme.logoUrl || '/logo.jpg'}
              alt="Logo"
              className="w-full h-full object-contain"
              onError={(e) => { e.target.style.display = 'none' }}
            />
          </div>
          <h1 className="text-xl font-medium tracking-tighter text-white">INPARQUES</h1>
          <p className="text-[9px] text-red-200 mt-1 font-medium tracking-[0.2em] uppercase text-center opacity-80">Bomberos Forestales</p>
        </div>
        
        <nav className="flex-1 p-6 space-y-8 overflow-y-auto custom-scrollbar">
          {/* SECCIÓN OPERACIONES */}
          <div>
            <p className="text-[10px] font-medium text-red-300/70 uppercase tracking-[0.2em] mb-4 px-3 flex items-center">
               Operaciones
            </p>
            <div className="space-y-1">
              {canViewAdmin(level) && (
                <Link to="/" className={getLinkClass('/')}>
                  <Home className="mr-3 w-4 h-4 text-blue-300" /> <span className="text-[11px] uppercase tracking-widest">Dashboard</span>
                </Link>
              )}
                <Link to="/registro/novedades" className={getLinkClass('/registro/novedades')}>
                  <Book className="mr-3 w-4 h-4 text-emerald-300" /> <span className="text-[11px] uppercase tracking-widest">Novedades</span>
                </Link>

                {/* Flyout Emergencias y Servicios */}
                <div className="relative group/menu" ref={emergenciesRef}>
                  <button 
                    onMouseEnter={() => {
                      if (emergenciesRef.current) {
                        const rect = emergenciesRef.current.getBoundingClientRect();
                        setFlyoutTop(rect.top);
                      }
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${location.pathname.includes('/registro/') && !location.pathname.includes('novedades') ? 'bg-white/20 text-white shadow-sm' : 'hover:bg-white/10 text-red-100 font-medium'}`}
                  >
                    <div className="flex items-center">
                      <ShieldAlert className="mr-3 w-4 h-4" /> 
                      <span className="text-[10px] uppercase tracking-tighter">Emergencias</span>
                    </div>
                    <ChevronDown className="w-3 h-3 -rotate-90 group-hover/menu:rotate-0 transition-transform" />
                  </button>
                  
                  {/* Sub-menu Lateral (Flyout) con posición fija para evitar clipping */}
                  <div 
                    style={{ top: `${flyoutTop}px`, left: '19rem' }}
                    className="fixed w-48 bg-red-900/95 border border-white/10 rounded-2xl shadow-2xl opacity-0 invisible group-hover/menu:opacity-100 group-hover/menu:visible transition-all z-[100] overflow-hidden p-2 backdrop-blur-xl"
                  >
                    <div className="space-y-1">
                      <Link to="/registro/incendio" className={getLinkClass('/registro/incendio')}>
                        <Flame className="mr-3 w-3 h-3 text-orange-400" /> <span className="text-[10px] uppercase tracking-widest">Incendios</span>
                      </Link>
                      <Link to="/registro/prehospitalaria" className={getLinkClass('/registro/prehospitalaria')}>
                        <HeartPulse className="mr-3 w-3 h-3 text-white" /> <span className="text-[10px] uppercase tracking-widest">A.P.H.</span>
                      </Link>
                      <Link to="/registro/rescate" className={getLinkClass('/registro/rescate')}>
                        <HardHat className="mr-3 w-3 h-3 text-blue-400" /> <span className="text-[10px] uppercase tracking-widest">Rescate</span>
                      </Link>
                      <Link to="/registro/servicios-varios" className={getLinkClass('/registro/servicios-varios')}>
                        <Briefcase className="mr-3 w-3 h-3 text-emerald-400" /> <span className="text-[10px] uppercase tracking-widest">S. Varios</span>
                      </Link>
                    </div>
                  </div>
                </div>
              <Link to="/historial" className={getLinkClass('/historial')}>
                <FileText className="mr-3 w-4 h-4 text-slate-300" /> <span className="text-[11px] uppercase tracking-widest">Historial</span>
              </Link>
              <Link to="/sala-radio" className={getLinkClass('/sala-radio')}>
                <Radio className="mr-3 w-4 h-4 text-emerald-300" /> <span className="text-[11px] uppercase tracking-widest">Sala Radio</span>
              </Link>
              <Link to="/reporte-diario" className={getLinkClass('/reporte-diario')}>
                <FileText className="mr-3 w-4 h-4 text-slate-300" /> <span className="text-[11px] uppercase tracking-widest">Reporte Diario</span>
              </Link>
              <Link to="/admin/unidades" className={getLinkClass('/admin/unidades')}>
                <Truck className="mr-3 w-4 h-4 text-amber-300" /> <span className="text-[11px] uppercase tracking-widest">Parque Automotor</span>
              </Link>
            </div>
          </div>

          {/* SECCIÓN MONITOREO */}
          <div>
            <p className="text-[10px] font-medium text-red-300/70 uppercase tracking-[0.2em] mb-4 px-3 flex items-center">
               Monitoreo
            </p>
            <div className="space-y-1">
              <Link to="/monitoreo/clima" className={getLinkClass('/monitoreo/clima')}>
                <Navigation className="mr-3 w-4 h-4 text-sky-400" /> <span className="text-[11px] uppercase tracking-widest">Centro Ambiental</span>
              </Link>
            </div>
          </div>

          {/* SECCIÓN ADMINISTRACIÓN */}
          {canViewAdmin(level) && (
            <div>
              <p className="text-[10px] font-medium text-red-300/70 uppercase tracking-[0.2em] mb-4 px-3">Administración</p>
              <div className="space-y-1">
                {isRRHH(user?.rango) && (
                  <Link to="/admin/administracion" className={getLinkClass('/admin/administracion')}>
                    <Users className="mr-3 w-4 h-4 text-blue-300" /> <span className="text-[11px] uppercase tracking-widest">RRHH</span>
                  </Link>
                )}
                {isComando(user?.rango) && (
                  <>
                    <Link to="/admin/funcionarios" className={getLinkClass('/admin/funcionarios')}>
                      <Shield className="mr-3 w-4 h-4 text-indigo-300" /> <span className="text-[11px] uppercase tracking-widest">Escalafón</span>
                    </Link>
                    <Link to="/admin/reportes-disciplinarios" className={getLinkClass('/admin/reportes-disciplinarios')}>
                      <AlertTriangle className="mr-3 w-4 h-4 text-orange-300" /> <span className="text-[11px] uppercase tracking-widest">Disciplina</span>
                    </Link>
                  </>
                )}
                <Link to="/admin/inventario" className={getLinkClass('/admin/inventario')}>
                  <Package className="mr-3 w-4 h-4 text-emerald-300" /> <span className="text-[11px] uppercase tracking-widest">Inventario</span>
                </Link>
                <Link to="/admin/infraestructura" className={getLinkClass('/admin/infraestructura')}>
                  <Mountain className="mr-3 w-4 h-4 text-teal-300" /> <span className="text-[11px] uppercase tracking-widest">Infraestructura</span>
                </Link>
              </div>
            </div>
          )}

          {/* SECCIÓN SISTEMA */}
          {canViewLogs(level) && (
            <div>
              <p className="text-[10px] font-medium text-red-300/70 uppercase tracking-[0.2em] mb-4 px-3">Sistema</p>
              <div className="space-y-1">
                <Link to="/admin/auditoria" className={getLinkClass('/admin/auditoria')}>
                  <Eye className="mr-3 w-4 h-4" /> <span className="text-xs uppercase tracking-widest">Auditoría</span>
                </Link>
                <Link to="/admin/configuracion" className={getLinkClass('/admin/configuracion')}>
                  <Settings className="mr-3 w-4 h-4" /> <span className="text-xs uppercase tracking-widest">Ajustes</span>
                </Link>
                <Link to="/admin/usuarios" className={getLinkClass('/admin/usuarios')}>
                  <Key className="mr-3 w-4 h-4" /> <span className="text-xs uppercase tracking-widest">Acceso</span>
                </Link>
                {user?.rango === 'SuperUsuario' && (
                  <Link to="/admin/mando" className={getLinkClass('/admin/mando')}>
                    <Shield className="mr-3 w-4 h-4" /> <span className="text-xs uppercase tracking-widest">Mando Secciones</span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </nav>

        <div className="p-6 border-t border-red-700/50">
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center p-4 rounded-2xl bg-red-900/50 text-red-200 hover:text-white hover:bg-red-900 transition-all text-[10px] font-medium uppercase tracking-widest"
          >
            <LogOut className="w-4 h-4 mr-3" /> Cerrar Sesión
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-4 sm:px-8 z-10 border-b border-gray-200">
          <div className="flex items-center">
            <button 
              className="md:hidden mr-3 text-gray-600 focus:outline-none" 
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-lg font-semibold text-gray-800 hidden sm:block">
              {location.pathname === '/' ? 'Dashboard Estadístico' : 
               location.pathname.includes('registro') ? 'Registro de Emergencia' :
               location.pathname.includes('admin') ? 'Gestión Administrativa' : 'Panel de Control'}
            </h2>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => {
                const current = document.documentElement.getAttribute('data-theme');
                const next = current === 'dark' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', next);
                localStorage.setItem('theme', next);
              }}
              className="p-2.5 rounded-xl bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-all border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400"
            >
              <Sun className="w-4 h-4 hidden dark:block" />
              <Moon className="w-4 h-4 dark:hidden" />
            </button>

            {user?.seccion && (
              <div className="flex items-center bg-slate-900 px-4 py-1.5 rounded-xl border border-slate-700 shadow-sm mr-2">
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mr-2">Sección:</span>
                <span className="text-sm font-medium text-white">{user.seccion}</span>
              </div>
            )}
            {activeRoleLabel && (
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${roleColor} hidden sm:block shadow-sm`}>
                Rol Operativo: {activeRoleLabel}
              </span>
            )}
            <div className="text-right">
              <p className="text-sm text-gray-800 font-medium dark:text-white">{user?.nombre} {user?.apellido}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400">{user?.rango}</p>
            </div>
            <div className="w-10 h-10 bg-red-100 text-red-800 rounded-full flex items-center justify-center font-medium shadow-inner border border-red-200">
              {user?.nombre?.charAt(0)}{user?.apellido?.charAt(0)}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8 bg-transparent">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;

