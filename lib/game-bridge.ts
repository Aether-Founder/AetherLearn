import { z } from 'zod';

export const gameMessageSchema = z.object({
  source: z.string().min(1).max(80),
  type: z.enum(['ready', 'state', 'score', 'powerup', 'gameover', 'question', 'answer']),
  state: z.string().optional(),
  score: z.number().finite().optional(),
  coins: z.number().finite().optional(),
  best: z.number().finite().optional(),
  newBest: z.boolean().optional(),
  power: z.string().optional(),
  active: z.boolean().optional(),
  payload: z.unknown().optional(),
});

export interface GateQuestion {
  id: string;
  prompt: string;
  options: string[];
  expiresAt: number;
}

export interface GateAnswer {
  questionId: string;
  choiceIndex: number;
}

export type GateCommand =
  | { action: 'question'; payload: GateQuestion }
  | { action: 'answer-result'; payload: { questionId: string; correct: boolean } }
  | { action: 'time-scale'; payload: { scale: number; durationMs: number } };

export function parseGateAnswer(value: unknown): GateAnswer | null {
  const result = z.object({ questionId: z.string().min(1).max(4096), choiceIndex: z.number().int().min(0).max(7) }).safeParse(value);
  return result.success ? result.data : null;
}
