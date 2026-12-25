import { useEffect } from 'react';
import { useSeatDropStore } from '../store/useSeatDropStore';

export function useKeyboardNav() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const store = useSeatDropStore.getState();

      if (e.key === ' ' && store.drillLevel === 'intro') {
        e.preventDefault();
        store.skipIntro();
        return;
      }

      if (e.key === 'Escape') {
        if (store.drillLevel === 'intro') {
          store.skipIntro();
        } else if (store.drillLevel !== 'bowl') {
          store.stepBack();
        }
        return;
      }

      if (e.key === 'Backspace' && store.drillLevel !== 'intro' && store.drillLevel !== 'bowl') {
        e.preventDefault();
        store.stepBack();
        return;
      }

      // Quick utility & inspect shortcuts (skip 'D' during Seat POV so WASD works!)
      const k = e.key.toLowerCase();
      if (k === 'q') store.toggleQualityMode();
      else if (k === 'd' && store.drillLevel !== 'pov') store.toggleDevStats();
      else if (k === 'm') store.toggleMinimap();
      else if (k === 'b' && store.qualityMode === 'high') {
        store.setBloomEnabled(!store.bloomEnabled);
      } else if (k === 'l') {
        store.setBeamsEnabled(!store.beamsEnabled);
      } else if (e.key === '1') {
        store.goToBowl();
      } else if (e.key === '2' && store.drillLevel !== 'intro') {
        store.jumpToInspectView('pitch');
      } else if (e.key === '3' && store.drillLevel !== 'intro') {
        store.jumpToInspectView('upper');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
