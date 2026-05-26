import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, User } from 'lucide-react';

const Login = ({ onLogin }) => {
  const [cedula, setCedula] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cedula, contrasena })
      });

      const data = await response.json();

      if (response.ok) {
        onLogin(data.usuario);
        navigate('/');
      } else {
        setError(data.error || 'Credenciales inválidas');
      }
    } catch (err) {
      setError('Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden font-['Outfit']">
      {/* Fondo Cinemático con Overlay */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center transition-transform duration-1000 scale-105"
        style={{ backgroundImage: "url('/background.png')" }}
      ></div>
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-black/60 via-transparent to-black/40"></div>
      <div className="absolute inset-0 z-0 backdrop-blur-[2px]"></div>

      {/* Elementos decorativos de fondo */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-red-600/20 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      
      <div className="relative glass rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] p-8 md:p-12 w-full max-w-md z-10 border border-white/40 dark:border-white/10 transition-all duration-500">
        <div className="flex flex-col items-center mb-8">
          <div className="w-28 h-28 mb-6 relative group">
            <div className="absolute inset-0 bg-red-500/20 rounded-full blur-xl group-hover:blur-2xl transition-all duration-300 opacity-0 group-hover:opacity-100"></div>
            <img 
              src="/logo.jpg" 
              alt="Logo Bomberos INPARQUES" 
              className="w-full h-full object-contain relative z-10 drop-shadow-md" 
              onError={(e) => { e.target.onerror = null; e.target.src = "https://via.placeholder.com/150?text=Logo+Aqui" }} 
            />
          </div>
          <h1 className="text-4xl font-black text-slate-800 dark:text-white tracking-tighter mb-1">INPARQUES</h1>
          <div className="flex items-center gap-2">
            <span className="h-px w-4 bg-red-500"></span>
            <p className="text-xs font-bold tracking-[0.2em] text-red-600 uppercase">Bomberos Forestales</p>
            <span className="h-px w-4 bg-red-500"></span>
          </div>
        </div>

        {error && (
          <div className="bg-red-50/80 dark:bg-red-900/20 backdrop-blur-md text-red-600 dark:text-red-400 p-4 rounded-2xl text-sm font-semibold mb-6 border border-red-200/50 dark:border-red-800/30 text-center animate-shake">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="group">
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 ml-1">Cédula de Identidad</label>
            <div className="relative transition-all duration-300">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <User className="h-5 w-5 text-slate-400 group-focus-within:text-red-500 transition-colors" />
              </div>
              <input 
                type="text" 
                value={cedula}
                onChange={(e) => setCedula(e.target.value)}
                required
                className="pl-12 w-full p-4 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-red-500/10 focus:border-red-500 outline-none transition-all duration-300 text-slate-700 dark:text-slate-200 font-medium placeholder:text-slate-300 dark:placeholder:text-slate-600"
                placeholder="Ej: 12345678"
              />
            </div>
          </div>

          <div className="group">
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 ml-1">Contraseña</label>
            <div className="relative transition-all duration-300">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-red-500 transition-colors" />
              </div>
              <input 
                type="password" 
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                required
                className="pl-12 w-full p-4 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-red-500/10 focus:border-red-500 outline-none transition-all duration-300 text-slate-700 dark:text-slate-200 font-medium placeholder:text-slate-300 dark:placeholder:text-slate-600"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div className="pt-2">
            <button 
              type="submit" 
              disabled={loading}
              className="w-full relative group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-red-800 transition-all duration-300 group-hover:scale-105"></div>
              <div className="relative flex items-center justify-center gap-2 py-4 px-4 text-white font-bold text-sm uppercase tracking-widest transition duration-200">
                {loading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Verificando...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-5 w-5" />
                    <span>Ingresar al Sistema</span>
                  </>
                )}
              </div>
            </button>
          </div>
        </form>

        <div className="mt-10 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col items-center">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.3em]">Manual de Usuario - Tesis V2.0</p>
        </div>
      </div>
    </div>
  );
};

export default Login;

