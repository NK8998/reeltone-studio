'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StudioError, type Editor, type Input, type Mode, type Operation, type Output, type StudioRequest } from './contracts';
import { demoRequest } from './demo/adapter';

const live: StudioRequest = async (operation, input) => {
  const response = await fetch('/api/studio', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation, input }),
  });
  const payload = await response.json();
  if (!response.ok) throw new StudioError(payload.error || 'The request could not be completed.', response.status);
  return payload.data;
};

type Workspace = {
  mode: Mode;
  editor: Editor;
  streamUrl: string;
  request: StudioRequest;
  notify: (message: string) => void;
};
const Context = createContext<Workspace | null>(null);

export function WorkspaceProvider({ mode, editor, streamUrl, children }: {
  mode: Mode; editor: Editor; streamUrl: string; children: ReactNode;
}) {
  const [toast, setToast] = useState('');
  const dismiss = useRef<number | undefined>(undefined);
  const notify = useCallback((message: string) => {
    window.clearTimeout(dismiss.current);
    setToast(message);
    dismiss.current = window.setTimeout(() => setToast(''), 3800);
  }, []);
  useEffect(() => () => window.clearTimeout(dismiss.current), []);
  const value = useMemo(() => ({ mode, editor, streamUrl, request: mode === 'demo' ? demoRequest : live, notify }),
    [mode, editor, streamUrl, notify]);
  return <Context.Provider value={value}>
    {children}
    <div className="toast-zone" aria-live="polite">{toast && <div className="toast">{toast}</div>}</div>
  </Context.Provider>;
}

export function useStudio() {
  const context = useContext(Context);
  if (!context) throw new Error('Studio workspace is unavailable');
  return context;
}

export function useResource<K extends Operation>(operation: K, input: Input<K> | null, interval?: number) {
  const { request } = useStudio();
  const key = input === null ? '' : JSON.stringify(input);
  const [state, setState] = useState<{ key: string; data?: Output<K>; error?: string }>({ key: '' });
  const sequence = useRef(0);

  const refresh = useCallback(async () => {
    if (!key) return;
    const version = ++sequence.current;
    try {
      const data = await request(operation, JSON.parse(key) as Input<K>);
      if (sequence.current === version) setState({ key, data });
    } catch (error) {
      if (sequence.current === version) setState((current) => ({
        key, data: current.key === key ? current.data : undefined, error: readableError(error),
      }));
    }
  }, [key, operation, request]);

  useEffect(() => {
    void refresh();
    const timer = key && interval ? window.setInterval(refresh, interval) : null;
    return () => {
      sequence.current++;
      if (timer !== null) window.clearInterval(timer);
    };
  }, [refresh, interval, key]);

  const current = state.key === key ? state : null;
  return { data: current?.data, error: current?.error, loading: Boolean(key && !current), refresh };
}

export function readableError(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

export function useAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const active = useRef(false);
  async function run(action: () => Promise<void>) {
    if (active.current) return;
    active.current = true;
    setPending(true);
    setError('');
    try { await action(); }
    catch (error) { setError(readableError(error)); }
    finally { active.current = false; setPending(false); }
  }
  return { run, error, pending };
}
