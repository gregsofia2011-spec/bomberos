import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, WMSTileLayer, LayersControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { CloudRain, Thermometer, Wind, Flame, Navigation, Maximize2, Map as MapIcon, Satellite, Info, AlertTriangle, CloudSun, Search, Mountain, Bell, Volume2, VolumeX } from 'lucide-react';
import L from 'leaflet';

// Fix for default marker icons in Leaflet with React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const ESTADOS_VENEZUELA = [
  { nombre: "Amazonas", lat: 5.6639, lon: -67.6236 },
  { nombre: "Anzoátegui", lat: 10.1363, lon: -64.6861 },
  { nombre: "Apure", lat: 7.8939, lon: -67.4724 },
  { nombre: "Aragua", lat: 10.2469, lon: -67.5958 },
  { nombre: "Barinas", lat: 8.6226, lon: -70.2075 },
  { nombre: "Bolívar", lat: 8.1291, lon: -63.5408 },
  { nombre: "Carabobo", lat: 10.1620, lon: -68.0077 },
  { nombre: "Cojedes", lat: 9.6612, lon: -68.5827 },
  { nombre: "Delta Amacuro", lat: 9.0622, lon: -62.0510 },
  { nombre: "Distrito Capital", lat: 10.4806, lon: -66.9036 },
  { nombre: "Falcón", lat: 11.4045, lon: -69.6734 },
  { nombre: "Guárico", lat: 9.9115, lon: -67.3538 },
  { nombre: "Lara", lat: 10.0678, lon: -69.3474 },
  { nombre: "Mérida", lat: 8.5841, lon: -71.1546 },
  { nombre: "Miranda", lat: 10.3397, lon: -67.0423 },
  { nombre: "Monagas", lat: 9.7458, lon: -63.1764 },
  { nombre: "Nueva Esparta", lat: 11.0333, lon: -63.8628 },
  { nombre: "Portuguesa", lat: 9.0418, lon: -69.7421 },
  { nombre: "Sucre", lat: 10.4533, lon: -64.1825 },
  { nombre: "Táchira", lat: 7.7669, lon: -72.2250 },
  { nombre: "Trujillo", lat: 9.3701, lon: -70.4348 },
  { nombre: "Vargas", lat: 10.5992, lon: -66.9347 },
  { nombre: "Yaracuy", lat: 10.3392, lon: -68.7455 },
  { nombre: "Zulia", lat: 10.6445, lon: -71.6406 },
  { nombre: "Dependencias Federales", lat: 11.8540, lon: -66.7570 }
];

const PARQUES_NACIONALES = [
  { nombre: "PN Henri Pittier", estado: "Aragua", lat: 10.3344, lon: -67.6367 },
  { nombre: "PN Sierra Nevada", estado: "Mérida", lat: 8.5411, lon: -71.0411 },
  { nombre: "PN Waraira Repano", estado: "Distrito Capital", lat: 10.5483, lon: -66.8664 },
  { nombre: "PN Canaima", estado: "Bolívar", lat: 5.3333, lon: -62.0000 },
  { nombre: "PN Morrocoy", estado: "Falcón", lat: 10.8333, lon: -68.3167 },
  { nombre: "PN Mochima", estado: "Anzoátegui", lat: 10.3667, lon: -64.3500 },
  { nombre: "PN Aguaro-Guariquito", estado: "Guárico", lat: 8.4167, lon: -66.5000 },
  { nombre: "PN Catatumbo", estado: "Zulia", lat: 9.3333, lon: -71.8333 },
  { nombre: "PN Laguna de la Restinga", estado: "Nueva Esparta", lat: 11.0000, lon: -64.1667 },
  { nombre: "PN Médanos de Coro", estado: "Falcón", lat: 11.5000, lon: -69.6667 },
  { nombre: "PN Sierra de Perijá", estado: "Zulia", lat: 10.0000, lon: -72.8333 },
  { nombre: "PN El Tamá", estado: "Táchira", lat: 7.4167, lon: -72.3333 },
  { nombre: "PN San Esteban", estado: "Carabobo", lat: 10.4333, lon: -68.0000 },
  { nombre: "PN Yacambú", estado: "Lara", lat: 9.6167, lon: -69.6333 },
  { nombre: "PN Los Roques", estado: "Dependencias Federales", lat: 11.8540, lon: -66.7570 }
];

const PronosticoClima = () => {
  const [weatherData, setWeatherData] = useState({});
  const [parkWeatherData, setParkWeatherData] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('mapa');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEstados = ESTADOS_VENEZUELA.filter(estado => {
    const data = weatherData[estado.nombre];
    if (!data) return true;
    const term = searchTerm.toLowerCase();
    const isHighRisk = data.temp > 31 && data.hum < 50;
    const riskText = isHighRisk ? 'extremo' : 'moderado';

    return (
      estado.nombre.toLowerCase().includes(term) ||
      data.condicion.toLowerCase().includes(term) ||
      riskText.includes(term) ||
      (term.startsWith('>') && data.temp > parseInt(term.substring(1))) ||
      (term.startsWith('<') && data.temp < parseInt(term.substring(1)))
    );
  });

  const criticalStates = ESTADOS_VENEZUELA.filter(estado => {
    const data = weatherData[estado.nombre];
    return data?.temp > 31 && data?.hum < 50;
  });

  const criticalParks = PARQUES_NACIONALES.filter(parque => {
    const data = parkWeatherData[parque.nombre];
    return data?.temp > 31 && data?.hum < 50;
  });

  const [emergencyActive, setEmergencyActive] = useState(false);
  const [lastEmergencyCount, setLastEmergencyCount] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const audioCtxRef = useRef(null);
  const sirenRef = useRef(null);

  const initAudio = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().then(() => {
          setAudioEnabled(true);
          // Confirmación sonora de audio activado
          const osc = audioCtxRef.current.createOscillator();
          const gain = audioCtxRef.current.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, audioCtxRef.current.currentTime);
          gain.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtxRef.current.currentTime + 0.2);
          osc.connect(gain);
          gain.connect(audioCtxRef.current.destination);
          osc.start();
          osc.stop(audioCtxRef.current.currentTime + 0.2);
          
          if (emergencyActive) startSiren();
        });
      } else {
        setAudioEnabled(true);
      }
    } catch (e) {
      console.warn("AudioContext initialization failed:", e);
    }
  };

  const startSiren = () => {
    if (sirenRef.current || !audioCtxRef.current) return;

    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') return;

    try {
      const mainGain = ctx.createGain();
      const carrier = ctx.createOscillator(); 
      const lfo = ctx.createOscillator();     
      const lfoGain = ctx.createGain();       

      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(600, ctx.currentTime);

      lfo.type = 'triangle';
      // Frecuencia de 0.8Hz para que sea más repetitiva y dinámica
      lfo.frequency.setValueAtTime(0.8, ctx.currentTime); 
      
      lfoGain.gain.setValueAtTime(450, ctx.currentTime); 

      mainGain.gain.setValueAtTime(0.35, ctx.currentTime); 
      
      lfo.connect(lfoGain);
      lfoGain.connect(carrier.frequency);
      
      carrier.connect(mainGain);
      mainGain.connect(ctx.destination);
      
      lfo.start();
      carrier.start();

      sirenRef.current = { carrier, lfo, mainGain };
    } catch (e) {
      console.warn("Siren failed:", e);
    }
  };

  const stopSiren = () => {
    if (sirenRef.current) {
      try {
        sirenRef.current.carrier.stop();
        sirenRef.current.lfo.stop();
        sirenRef.current.mainGain.disconnect();
      } catch (e) {}
      sirenRef.current = null;
    }
  };

  const unlockAudio = () => {
    initAudio();
  };

  // Control Central de la Sirena
  useEffect(() => {
    if (emergencyActive && audioEnabled) {
      startSiren();
    } else {
      stopSiren();
    }
    return () => stopSiren();
  }, [emergencyActive, audioEnabled]);

  // Trigger de Emergencia
  useEffect(() => {
    const totalCritical = criticalStates.length + criticalParks.length;
    if (totalCritical >= 3 && totalCritical > lastEmergencyCount && !emergencyActive) {
      setEmergencyActive(true);
      setLastEmergencyCount(totalCritical);
    } else if (totalCritical < 3) {
      setEmergencyActive(false);
      setLastEmergencyCount(0);
    }
  }, [criticalStates, criticalParks]);

  const getMarkerIcon = (temp) => {
    let color = '#3b82f6'; // Blue (< 26)
    let isExtreme = false;
    
    if (temp > 32) {
      color = '#ef4444'; // Red
      isExtreme = true;
    } else if (temp > 29) {
      color = '#f97316'; // Orange
    } else if (temp > 26) {
      color = '#eab308'; // Yellow
    }

    return L.divIcon({
      html: `
        <div class="relative flex items-center justify-center">
          ${isExtreme ? '<div class="absolute w-6 h-6 bg-red-500/30 rounded-full animate-ping"></div>' : ''}
          <div style="background-color: ${color};" class="w-4 h-4 rounded-full border-2 border-white shadow-lg z-10"></div>
        </div>
      `,
      className: 'custom-temp-marker',
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  };

  useEffect(() => {
    // Simulación de carga de datos meteorológicos (en producción usaríamos una API real)
    const fetchWeather = async () => {
      try {
        const data = {};
        for (const estado of ESTADOS_VENEZUELA) {
          // Usamos datos simulados realistas para Venezuela
          data[estado.nombre] = {
            temp: Math.floor(Math.random() * (34 - 22) + 22),
            hum: Math.floor(Math.random() * (90 - 40) + 40),
            viento: Math.floor(Math.random() * 25),
            condicion: Math.random() > 0.7 ? "Lluvia" : "Despejado"
          };
        }
        
        const pData = {};
        for (const parque of PARQUES_NACIONALES) {
          const stateWeather = data[parque.estado] || { temp: 25, hum: 60, viento: 10, condicion: "Despejado" };
          // El clima del parque es similar al del estado pero con variaciones locales
          pData[parque.nombre] = {
            temp: stateWeather.temp + Math.floor(Math.random() * 3 - 1),
            hum: Math.max(0, Math.min(100, stateWeather.hum + Math.floor(Math.random() * 10 - 5))),
            viento: Math.max(0, stateWeather.viento + Math.floor(Math.random() * 5 - 2)),
            condicion: stateWeather.condicion
          };
        }
        
        setWeatherData(data);
        setParkWeatherData(pData);
        setLoading(false);
      } catch (error) {
        console.error("Error al cargar clima:", error);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 300000); // 5 min
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-full flex flex-col space-y-6 animate-in fade-in duration-700" onClick={unlockAudio}>
      {/* Header del Módulo */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight flex items-center gap-3">
            <Navigation className="w-8 h-8 text-red-600" />
            Centro de Monitoreo Ambiental
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Venezuela: Monitoreo de Riesgos y Puntos de Calor</p>
        </div>
        
        <div className="flex-1 flex flex-col md:flex-row md:items-center justify-end gap-4">
          <div className="relative group w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-red-500 transition-colors" />
            <input 
              type="text" 
              placeholder="Buscar por estado, clima o riesgo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-10 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all text-sm font-bold text-slate-700 dark:text-slate-200 shadow-sm"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5 text-slate-400 rotate-45" />
              </button>
            )}
          </div>

          <button 
            onClick={() => {
              unlockAudio();
              setParkWeatherData(prev => ({
                ...prev,
                "PN Waraira Repano": { temp: 36, hum: 12, viento: 45, condicion: "Despejado" },
                "PN Henri Pittier": { temp: 35, hum: 18, viento: 38, condicion: "Despejado" },
                "PN Canaima": { temp: 37, hum: 10, viento: 55, condicion: "Despejado" }
              }));
              startSiren();
              setEmergencyActive(true);
            }}
            className="hidden md:flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-red-50 dark:bg-slate-800 dark:hover:bg-red-900/30 text-slate-600 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-500 rounded-2xl transition-all border border-slate-200 dark:border-slate-700 hover:border-red-500/50 group"
          >
            <Flame className="w-4 h-4 group-hover:animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest">Simular Emergencia</span>
          </button>
          
          <div className="flex bg-white dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm items-center px-3 gap-2">
            {!audioEnabled ? (
              <div className="flex items-center gap-2 text-red-500 animate-pulse cursor-pointer group/audio" onClick={(e) => { e.stopPropagation(); unlockAudio(); }}>
                <VolumeX className="w-4 h-4 group-hover/audio:scale-110 transition-transform" />
                <span className="text-[9px] font-black uppercase tracking-tighter">Clic para Activar Sonido</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-emerald-500">
                <Volume2 className="w-4 h-4" />
                <span className="text-[9px] font-black uppercase tracking-tighter">Sistema de Audio Listo</span>
              </div>
            )}
            <div className="w-px h-4 bg-slate-200 dark:bg-slate-800 mx-1"></div>
            <button 
              onClick={() => setActiveTab('mapa')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'mapa' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
            >
              Mapa Interactivo
            </button>
            <button 
              onClick={() => setActiveTab('stats')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'stats' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
            >
              Estadísticas Regionales
            </button>
          </div>
        </div>
      </div>

      {/* Cintillo de Carrusel de Alertas Críticas */}
      {emergencyActive && (
        <div className="w-full h-[64px] bg-white dark:bg-slate-900 border-2 border-red-500/40 overflow-hidden relative rounded-full shadow-lg shadow-red-500/10 mb-6 ring-4 ring-red-500/5 flex items-center z-10 transition-all duration-500 hover:border-red-600">
          <div className="carrusel-marquee flex whitespace-nowrap items-center h-full">
            {(criticalParks.length > 0 || criticalStates.length > 0 
              ? [...criticalParks, ...criticalStates, ...criticalParks, ...criticalStates] 
              : Array(4).fill({ nombre: "MONITOREO NACIONAL DE INCENDIOS", temp: "ALTA" })
            ).map((item, idx) => (
              <div key={idx} className="px-16 flex items-center gap-6 h-full border-r border-slate-100 dark:border-slate-800">
                <div className="w-10 h-10 bg-red-600 text-white rounded-full flex items-center justify-center shadow-md shrink-0">
                  <Flame className="w-5 h-5 fill-current animate-pulse" />
                </div>
                <div className="flex items-center gap-4 whitespace-nowrap">
                  <span className="text-red-500 text-[10px] font-black uppercase tracking-[0.3em]">
                    {item.estado ? 'PARQUE NACIONAL' : (item.temp === 'ALTA' ? 'SISTEMA' : 'ESTADO CRÍTICO')}
                  </span>
                  <span className="text-slate-900 dark:text-white text-xl font-black">{item.nombre}</span>
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                  <span className="text-red-600 text-2xl font-black tabular-nums">
                    {item.temp}{typeof item.temp === 'number' ? '°C' : ''}
                  </span>
                  <div className="bg-red-50 text-red-600 border border-red-200 px-4 py-1.5 rounded-xl text-xs font-black shadow-sm tracking-widest">
                    RIESGO EXTREMO
                  </div>
                </div>
              </div>
            ))}
          </div>
          <style>
            {`
              @keyframes carrusel-marquee-anim {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
              }
              .carrusel-marquee {
                animation: carrusel-marquee-anim 40s linear infinite;
                display: flex;
                min-width: 200%;
              }
              .carrusel-marquee:hover {
                animation-play-state: paused;
              }
            `}
          </style>
        </div>
      )}

      {activeTab === 'mapa' ? (
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 gap-6 min-h-[600px]">
          {/* Panel Lateral: Ciudades y Alertas */}
          <div className="xl:col-span-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
            <div className="bg-gradient-to-br from-red-600 to-red-800 rounded-[2rem] p-6 text-white shadow-xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                  <AlertTriangle className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-bold text-lg">Alerta de Incendio</h3>
              </div>
              <p className="text-red-50 text-sm leading-relaxed mb-4">
                Alto índice de aridez detectado en la región central y llanos. Riesgo extremo de propagación.
              </p>
              <div className="flex items-center gap-2 text-xs font-bold bg-black/20 p-2 rounded-lg">
                <span className="w-2 h-2 bg-yellow-400 rounded-full animate-ping"></span>
                MONITOREO ACTIVO (NASA FIRMS)
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <CloudSun className="w-5 h-5 text-blue-500" />
                Estado del Tiempo
              </h3>
              <div className="space-y-3">
                {filteredEstados.map((estado) => (
                  <div key={estado.nombre} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 group hover:border-red-500/30 transition-all">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{estado.nombre}</span>
                      <span className="text-[10px] text-slate-400 font-medium uppercase tracking-widest">{weatherData[estado.nombre]?.condicion}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-end">
                        <span className="text-lg font-black text-slate-800 dark:text-white">{weatherData[estado.nombre]?.temp}°C</span>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                          <Wind className="w-2 h-2" />
                          {weatherData[estado.nombre]?.viento} km/h
                        </div>
                      </div>
                      {weatherData[estado.nombre]?.temp > 30 ? (
                        <Thermometer className="w-5 h-5 text-orange-500" />
                      ) : (
                        <CloudRain className="w-5 h-5 text-blue-500" />
                      )}
                    </div>
                  </div>
                ))}
                {filteredEstados.length === 0 && (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-dashed border-slate-200 dark:border-slate-700">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest italic">No hay resultados</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mapa Principal */}
          <div className="xl:col-span-3 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl relative group">
            <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
            <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 backdrop-blur-md bg-opacity-90">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 border-b pb-1 border-slate-100 dark:border-slate-800">Capas de Datos</div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 bg-red-600 rounded-full"></div>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest">Puntos de Calor (NASA)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest">Precipitación</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 backdrop-blur-md bg-opacity-90">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 border-b pb-1 border-slate-100 dark:border-slate-800">Temperatura</div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full shadow-sm"></div>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Extremo ({'>'}32°C)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-orange-500 rounded-full shadow-sm"></div>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Alto (30-32°C)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full shadow-sm"></div>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Medio (26-30°C)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full shadow-sm"></div>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Bajo ({'<'}26°C)</span>
                </div>
              </div>
            </div>
          </div>

            <MapContainer 
              center={[7.0, -66.0]} 
              zoom={6} 
              className="h-full w-full"
              zoomControl={false}
            >
              <LayersControl position="bottomright">
                <LayersControl.BaseLayer checked name="Vista Terreno">
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; OpenStreetMap contributors'
                  />
                </LayersControl.BaseLayer>
                <LayersControl.BaseLayer name="Vista Satelital">
                  <TileLayer
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                    attribution='Esri, Maxar, Earthstar Geographics'
                  />
                </LayersControl.BaseLayer>
                <LayersControl.BaseLayer name="Vista Oscura">
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; CartoDB'
                  />
                </LayersControl.BaseLayer>

                <LayersControl.Overlay checked name="🔥 Puntos de Calor (24h)">
                  <WMSTileLayer
                    url="https://firms.modaps.eosdis.nasa.gov/mapserver/wms/v1/24hrs"
                    layers="fires_viirs_snpp_24,fires_modis_24"
                    format="image/png"
                    transparent={true}
                    version="1.1.1"
                    attribution="NASA FIRMS"
                  />
                </LayersControl.Overlay>

                <LayersControl.Overlay name="🌧️ Radar Precipitación">
                  <TileLayer
                    url="https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=80a316c905e3810d29759c38f1f51680"
                    attribution="OpenWeatherMap"
                    opacity={0.6}
                  />
                </LayersControl.Overlay>

                <LayersControl.Overlay checked name="🏔️ Parques Nacionales">
                  <LayersControl.Overlay checked name="🏔️ Marcadores PN">
                    {PARQUES_NACIONALES.map((parque) => (
                      <Marker 
                        key={parque.nombre} 
                        position={[parque.lat, parque.lon]}
                        icon={L.divIcon({
                          html: `
                            <div class="relative flex items-center justify-center">
                              <div style="background-color: #059669;" class="w-5 h-5 rounded-lg border-2 border-white shadow-lg flex items-center justify-center">
                                <svg viewBox="0 0 24 24" width="12" height="12" stroke="white" stroke-width="3" fill="none"><path d="M8 20l4-9 4 9H8zM12 4v4M12 12v4"></path></svg>
                              </div>
                            </div>
                          `,
                          className: 'park-marker',
                          iconSize: [20, 20],
                          iconAnchor: [10, 10]
                        })}
                      >
                        <Popup className="rounded-xl overflow-hidden shadow-2xl border-none">
                          <div className="p-4 bg-white dark:bg-slate-900">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg">
                                <Mountain className="w-4 h-4" />
                              </div>
                              <h4 className="font-black text-slate-800 dark:text-white">{parque.nombre}</h4>
                            </div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">{parque.estado}</p>
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <Thermometer className="w-4 h-4 text-orange-500" />
                                <span className="text-sm font-bold">{parkWeatherData[parque.nombre]?.temp}°C</span>
                              </div>
                              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <Wind className="w-4 h-4 text-blue-500" />
                                <span className="text-sm font-bold">{parkWeatherData[parque.nombre]?.viento} km/h</span>
                              </div>
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    ))}
                  </LayersControl.Overlay>
                </LayersControl.Overlay>
              </LayersControl>

              {ESTADOS_VENEZUELA.map((estado) => (
                <Marker 
                  key={estado.nombre} 
                  position={[estado.lat, estado.lon]}
                  icon={getMarkerIcon(weatherData[estado.nombre]?.temp || 0)}
                >
                  <Popup className="rounded-xl overflow-hidden shadow-2xl border-none">
                    <div className="p-4 bg-white dark:bg-slate-900">
                      <h4 className="font-black text-slate-800 dark:text-white mb-2">{estado.nombre}</h4>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                          <Thermometer className="w-4 h-4 text-orange-500" />
                          <span className="text-sm font-bold">{weatherData[estado.nombre]?.temp}°C</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                          <Wind className="w-4 h-4 text-blue-500" />
                          <span className="text-sm font-bold">{weatherData[estado.nombre]?.viento} km/h</span>
                        </div>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-6 animate-in slide-in-from-bottom duration-500">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 block">Temperatura Promedio</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-slate-800 dark:text-white">
                  {(Object.values(weatherData).reduce((a, b) => a + b.temp, 0) / ESTADOS_VENEZUELA.length).toFixed(1)}°C
                </span>
                <Thermometer className="w-6 h-6 text-orange-500 mb-1" />
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 block">Velocidad Viento Media</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-slate-800 dark:text-white">
                  {(Object.values(weatherData).reduce((a, b) => a + b.viento, 0) / ESTADOS_VENEZUELA.length).toFixed(1)} km/h
                </span>
                <Wind className="w-6 h-6 text-blue-500 mb-1" />
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm border-l-4 border-l-red-500">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 block">Estados con Lluvia</span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-slate-800 dark:text-white">
                  {Object.values(weatherData).filter(w => w.condicion === "Lluvia").length}
                </span>
                <CloudRain className="w-6 h-6 text-blue-600 mb-1" />
              </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Estado / Región</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Temperatura</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Humedad</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Viento</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Condición</th>
                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Nivel de Riesgo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                  {filteredEstados.map((estado) => {
                    const data = weatherData[estado.nombre];
                    const isHighRisk = data?.temp > 31 && data?.hum < 50;
                    return (
                      <tr key={estado.nombre} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-6">
                          <span className="font-bold text-slate-700 dark:text-slate-200">{estado.nombre}</span>
                        </td>
                        <td className="p-6">
                          <span className={`font-black ${data?.temp > 30 ? 'text-orange-500' : 'text-slate-800 dark:text-white'}`}>
                            {data?.temp}°C
                          </span>
                        </td>
                        <td className="p-6">
                          <span className="font-bold text-slate-600 dark:text-slate-400">{data?.hum}%</span>
                        </td>
                        <td className="p-6">
                          <span className="font-bold text-slate-600 dark:text-slate-400">{data?.viento} km/h</span>
                        </td>
                        <td className="p-6">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${data?.condicion === 'Lluvia' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                            {data?.condicion}
                          </span>
                        </td>
                        <td className="p-6">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${isHighRisk ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`}></div>
                            <span className={`text-[10px] font-black uppercase tracking-widest ${isHighRisk ? 'text-red-500' : 'text-green-500'}`}>
                              {isHighRisk ? 'Extremo' : 'Moderado'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredEstados.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-20 text-center text-slate-400 font-bold uppercase text-xs tracking-widest italic">
                        No se encontraron estados con esos criterios.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {/* Overlay de Emergencia */}
      {emergencyActive && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-red-600/20 backdrop-blur-[2px] animate-pulse pointer-events-auto" onClick={() => setEmergencyActive(false)}></div>
          
          <div className="relative bg-white dark:bg-slate-900 border-4 border-red-600 rounded-[3rem] p-10 shadow-[0_0_100px_rgba(220,38,38,0.5)] max-w-2xl w-full mx-4 pointer-events-auto animate-in zoom-in-95 duration-300">
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-red-600 text-white px-8 py-3 rounded-2xl font-black italic tracking-[0.3em] shadow-xl flex items-center gap-4 border-4 border-white dark:border-slate-900">
              <AlertTriangle className="w-6 h-6 animate-bounce" />
              EMERGENCIA NACIONAL
              <AlertTriangle className="w-6 h-6 animate-bounce" />
            </div>

            <div className="text-center mb-8">
              <div className="inline-flex p-5 bg-red-100 dark:bg-red-900/30 rounded-full mb-6">
                <Flame className="w-16 h-16 text-red-600 animate-pulse" />
              </div>
              <h2 className="text-4xl font-black text-slate-800 dark:text-white mb-4 uppercase tracking-tighter">
                Múltiples Focos de Incendio Detectados
              </h2>
              <p className="text-slate-500 dark:text-slate-400 font-bold text-lg">
                Se han identificado <span className="text-red-600 text-2xl font-black underline decoration-red-600/30">{criticalParks.length + criticalStates.length} zonas críticas</span> con condiciones de propagación extrema.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-red-100 dark:border-red-900/20">
                <div className="flex items-center gap-3 mb-3">
                  <Mountain className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-black text-sm uppercase tracking-widest text-slate-400">Parques Nacionales</h4>
                </div>
                <div className="space-y-2">
                  {criticalParks.map(p => (
                    <div key={p.nombre} className="text-red-600 font-bold text-sm flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full"></div>
                      {p.nombre}
                    </div>
                  ))}
                  {criticalParks.length === 0 && <p className="text-slate-400 text-xs italic">Ninguno afectado</p>}
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-red-100 dark:border-red-900/20">
                <div className="flex items-center gap-3 mb-3">
                  <Navigation className="w-5 h-5 text-blue-600" />
                  <h4 className="font-black text-sm uppercase tracking-widest text-slate-400">Estados / Regiones</h4>
                </div>
                <div className="space-y-2">
                  {criticalStates.map(s => (
                    <div key={s.nombre} className="text-red-600 font-bold text-sm flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-red-600 rounded-full"></div>
                      {s.nombre}
                    </div>
                  ))}
                  {criticalStates.length === 0 && <p className="text-slate-400 text-xs italic">Ninguno afectado</p>}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={() => {
                  setEmergencyActive(false);
                  stopSiren();
                }}
                className="w-full py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-xl shadow-red-600/30 transition-all flex items-center justify-center gap-3 group"
              >
                <Volume2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                Silenciar Alarma y Atender
              </button>
              <button 
                onClick={() => {
                  setEmergencyActive(false);
                  stopSiren();
                }}
                className="w-full py-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-xs uppercase tracking-widest transition-colors"
              >
                Ignorar Aviso (Solo Monitoreo)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PronosticoClima;
