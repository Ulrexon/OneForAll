import { useEffect } from 'react';

// Evita que se apague la pantalla (del proyector o del móvil) mientras la página está a la vista
export const useDespierta = () => {
  useEffect(() => {
    let bloqueo: WakeLockSentinel | null = null;
    let vivo = true;
    const pedir = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        const b = await navigator.wakeLock.request('screen');
        if (vivo) bloqueo = b;
        else void b.release();
      } catch {
        // Batería baja o navegador sin permiso: no es imprescindible
      }
    };
    void pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      vivo = false;
      document.removeEventListener('visibilitychange', pedir);
      void bloqueo?.release();
    };
  }, []);
};
