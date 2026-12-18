import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import Grain from './ui/Grain';
import Transition, { type Layer } from './ui/Transition';
import { TEXT } from './config';
import { flowReducer, initialScreen, initialState, nextScreen, type ScreenId } from './flow/flow';
import { getSavedDate, isFinished, clearAll } from './lib/storage';
import { openVault, type Vault } from './lib/vault';
import Opened from './screens/Opened';
import Entry from './screens/Entry';
import Stamp from './screens/Stamp';
import Window from './screens/Window';
import Flight from './screens/Flight';
import Blizzard from './screens/Blizzard';
import VoiceModal from './screens/VoiceModal';
import Door from './screens/Door';
import { applyChrome } from './lib/chrome';

const DEV_SCREEN = import.meta.env.DEV ? (new URLSearchParams(location.search).get('screen') as ScreenId | null) : null;

export interface ScreenProps { active: boolean; vault: Vault; onDone: () => void }

export default function App() {
  const saved = useRef({ date: getSavedDate(), finished: isFinished() }).current;
  const [state, dispatch] = useReducer(flowReducer, initialScreen(saved), initialState);
  const [pending, setPending] = useState<ScreenId | null>(null);
  const [openedError, setOpenedError] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  // повторный заход после финала: расшифровываем по сохранённой дате в фоне
  const loadSaved = useCallback(async () => {
    if (!saved.date) return;
    setOpenedError(false);
    const r = await openVault(saved.date);
    if (r.ok) dispatch({ type: 'unlocked', vault: r.vault });
    else if (r.reason === 'network' || r.reason === 'insecure') setOpenedError(true);
    else { clearAll(); location.reload(); }
  }, [saved.date]);
  useEffect(() => { if (state.screen === 'opened') void loadSaved(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // фон под панелями Safari и цвет панели под текущий экран
  useEffect(() => { applyChrome(state.screen); }, [state.screen]);

  const advance = useCallback(() => {
    if (pending) return;
    const nx = nextScreen(state.screen);
    if (nx === state.screen) return;
    setPending(nx);
    setTimeout(() => { dispatch({ type: 'next' }); setPending(null); }, 900);
  }, [pending, state.screen]);

  const render = (id: ScreenId, active: boolean): ReactNode => {
    const v = state.vault;
    switch (id) {
      case 'entry':
        return (
          <Entry
            autoDate={saved.date}
            onUnlocked={(vault) => {
              dispatch({ type: 'unlocked', vault });
              if (DEV_SCREEN) dispatch({ type: 'jump', screen: DEV_SCREEN });
            }}
          />
        );
      case 'opened':
        return (
          <Opened
            ready={!!v}
            error={openedError}
            onRetry={loadSaved}
            onFinale={() => dispatch({ type: 'toFinale' })}
            onRestart={() => dispatch({ type: 'restart' })}
          />
        );
      case 'stamp':
        return <Stamp active={active} onDone={advance} />;
      case 'window':
        return v && <Window active={active} vault={v} onDone={advance} />;
      case 'flight':
        return v && <Flight active={active} vault={v} onDone={advance} />;
      case 'blizzard':
        return v && <Blizzard active={active} vault={v} onDone={advance} onListen={() => setVoiceOpen(true)} />;
      case 'door':
        return v && <Door active={active} vault={v} finaleOnly={state.finaleOnly} />;
    }
  };

  const layers: Layer[] = [{ key: state.screen, node: render(state.screen, !pending), active: true }];
  if (pending) layers.unshift({ key: pending, node: render(pending, false), active: false });

  return (
    <>
      <Transition layers={layers} />
      {state.vault && (
        <VoiceModal
          open={voiceOpen && state.screen === 'blizzard'}
          voice={state.vault.voice}
          duration={state.vault.voiceDuration}
          lines={state.vault.transcript}
          onClose={() => setVoiceOpen(false)}
          onNext={() => { setVoiceOpen(false); advance(); }}
        />
      )}
      <Grain />
      <div className="edge edge-top" aria-hidden />
      <div className="edge edge-bottom" aria-hidden />
    </>
  );
}
