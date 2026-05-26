import React, { createContext, useContext, useState } from 'react';
import { X, Check, AlertTriangle, Info, Trash2 } from 'lucide-react';

const UIContext = createContext();

export const UIProvider = ({ children }) => {
  const [notification, setNotification] = useState(null);
  const [confirmData, setConfirmData] = useState(null);

  const showAlert = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const showConfirm = (msg, onConfirm) => {
    setConfirmData({ msg, onConfirm });
  };

  const handleConfirm = () => {
    if (confirmData?.onConfirm) confirmData.onConfirm();
    setConfirmData(null);
  };

  return (
    <UIContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      
      {/* Notificaciones flotantes */}
      {notification && (
        <div className={`fixed bottom-10 right-10 z-[9999] px-6 py-4 rounded-2xl shadow-2xl flex items-center animate-in slide-in-from-right duration-300 ${
          notification.type === 'success' ? 'bg-emerald-600' : 
          notification.type === 'error' ? 'bg-red-600' : 'bg-blue-600'
        } text-white`}>
          <div className="mr-3">
            {notification.type === 'success' ? <Check className="w-5 h-5" /> : 
             notification.type === 'error' ? <AlertTriangle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
          </div>
          <span className="font-black uppercase text-[10px] tracking-widest">{notification.msg}</span>
        </div>
      )}

      {/* Modal de confirmación global */}
      {confirmData && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-gray-900/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[40px] p-10 max-w-md w-full text-center shadow-2xl border-4 border-emerald-500/10">
            <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-gray-900 mb-2 uppercase tracking-tighter">¿Estás Seguro?</h3>
            <p className="text-gray-500 font-bold mb-8 leading-relaxed text-sm">{confirmData.msg}</p>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setConfirmData(null)} 
                className="py-4 rounded-2xl bg-gray-100 text-gray-500 font-black uppercase text-[10px] tracking-widest hover:bg-gray-200 transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={handleConfirm} 
                className="py-4 rounded-2xl bg-emerald-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-emerald-700 shadow-xl shadow-emerald-200 transition-all hover:scale-105"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </UIContext.Provider>
  );
};

export const useUI = () => useContext(UIContext);
