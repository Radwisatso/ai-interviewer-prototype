import type { Chat } from '@google/genai';

export enum InterviewState {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  FINISHED = 'FINISHED',
}

export type Message = {
  role: 'user' | 'model';
  text: string;
};

export type ChatSession = Chat;
