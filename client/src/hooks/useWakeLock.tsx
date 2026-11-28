import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const key = 'rosarium-keep-screen-awake';
const WakeLockContext = createContext({ enabled: false, supported: false, active: false, setEnabled: (_value: boolean) => {} });

export function WakeLockProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(key) === 'true'; } catch { return false; }
  });
  const [active, setActive] = useState(false);
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  useEffect(() => {
    try { localStorage.setItem(key, String(enabled)); } catch {}
    if (!enabled || !supported) { setActive(false); return; }
    let disposed = false;
    let pending = false;
    let lock: WakeLockSentinel | null = null;
    async function acquire() {
      if (disposed || pending || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      pending = true;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (disposed || document.visibilityState !== 'visible') { await next.release(); return; }
        lock = next;
        setActive(true);
        next.addEventListener('release', () => {
          if (lock === next) { lock = null; if (!disposed) setActive(false); }
        }, { once: true });
      } catch { if (!disposed) setActive(false); }
      finally { pending = false; }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire();
      else if (lock) void lock.release().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', acquire);
    document.addEventListener('pointerdown', acquire);
    void acquire();
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', acquire);
      document.removeEventListener('pointerdown', acquire);
      if (lock) void lock.release().catch(() => {});
    };
  }, [enabled, supported]);
  return <WakeLockContext.Provider value={{ enabled, supported, active, setEnabled }}>{children}</WakeLockContext.Provider>;
}

export function useWakeLock() { return useContext(WakeLockContext); }
