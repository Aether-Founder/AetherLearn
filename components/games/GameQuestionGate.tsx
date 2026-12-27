'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { authFetch } from '@/lib/auth-token';
import type { GateAnswer, GateQuestion } from '@/lib/game-bridge';
import type { GameFrameHandle } from './GameFrame';

export function useGameQuestionGate(studySetId: string | undefined, frame: RefObject<GameFrameHandle>) {
  const [question, setQuestion] = useState<GateQuestion | null>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef<GateQuestion | null>(null);
  const pending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reset = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    active.current = null;
    pending.current = false;
    setQuestion(null);
    setBusy(false);
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const request = useCallback(async () => {
    if (!studySetId || active.current || pending.current) return;
    pending.current = true;
    try {
      const response = await authFetch('/api/game-questions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'issue', studySetId }),
      });
      if (!response.ok || !pending.current) return;
      const next = await response.json() as GateQuestion;
      active.current = next;
      setQuestion(next);
      frame.current?.sendCommand('question', next);
      frame.current?.sendCommand('time-scale', { scale: 0.2, durationMs: 3000 });
      timer.current = setTimeout(() => frame.current?.pause(), 3000);
    } catch { /* Continue the game if questions are unavailable. */ }
    finally { pending.current = false; }
  }, [studySetId, frame]);

  const answer = useCallback(async (selection: GateAnswer) => {
    const current = active.current;
    if (!current || selection.questionId !== current.id || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const response = await authFetch('/api/game-questions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'answer', ...selection }),
      });
      if (response.ok) {
        const { correct } = await response.json() as { correct: boolean };
        frame.current?.sendCommand('answer-result', { questionId: current.id, correct });
      }
    } catch { /* Leave the game playable if recording fails. */ } finally {
      if (timer.current) clearTimeout(timer.current);
      frame.current?.resume();
      reset();
    }
  }, [frame, reset]);

  const overlay = question && (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-center bg-slate-950/25 p-4 backdrop-blur-[2px]">
      <section role="dialog" aria-modal="true" aria-label="Study question"
        className="pointer-events-auto mt-12 w-full max-w-lg rounded-2xl border border-white/20 bg-slate-950/95 p-5 text-white shadow-2xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-sky-300">Study gate</p>
        <h2 className="text-lg font-semibold">{question.prompt}</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {question.options.map((option, index) => (
            <button key={index} disabled={busy} className="rounded-xl border border-white/20 px-3 py-2 text-left hover:bg-white/10 disabled:opacity-50"
              onClick={() => void answer({ questionId: question.id, choiceIndex: index })}>
              {String.fromCharCode(65 + index)}. {option}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
  return { request, answer, reset, overlay };
}
