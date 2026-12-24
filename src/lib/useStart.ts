import { useNavigate } from 'react-router-dom';
import type { Template } from '../types';
import { useStore } from './store';
import { getLang, Lg } from './i18n';
import { getProgram, whenLibrary } from './exercises';
import { buildSession, phaseAt } from './training';

/** Démarre une séance (depuis un modèle ou libre) en tenant compte de la phase du programme. */
export function useStartWorkout() {
  const nav = useNavigate();
  return async (t: Template | undefined, programId?: string) => {
    await whenLibrary();
    const s = useStore.getState();
    if (s.active && !window.confirm(Lg('Une séance est déjà en cours. La remplacer ?', 'A workout is already in progress. Replace it?'))) {
      nav('/entrainement');
      return;
    }
    const lang = getLang();
    const pid = programId ?? (s.activeProgram && getProgram(s.activeProgram.id)?.days.some((d) => d.templateId === t?.id) ? s.activeProgram.id : undefined);
    const phase = pid ? phaseAt(getProgram(pid), s.activeProgram, new Date(), lang) : null;
    s.startSession(buildSession(t, {
      programId: pid, deload: phase?.kind === 'decharge', phase: phase?.label, sessions: s.sessions, settings: s.settings, lang
    }));
    nav('/entrainement');
  };
}
