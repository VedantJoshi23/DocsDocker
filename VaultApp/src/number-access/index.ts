export { wordsProblem, type OwnWords, type SpokenName } from './core/listening';
export { createNumberAccess, type NumberAccess } from './core/controller';
export type { SpeechEngine, SpeechListener, VoiceProblem } from './core/speech';
export { connectVoice } from './core/voiceSession';
export type { Command, Target } from './core/types';
export { ConfirmationStrip } from './ui/ConfirmationStrip';
export {
  NumberAccessProvider,
  useNumberAccess,
  useNumberAccessState,
  useNumbersVisible,
  useScreenTargets,
} from './ui/context';
export { LevelBars } from './ui/LevelBars';
export { ListeningPanel } from './ui/ListeningPanel';
