import { useNavigate } from 'react-router-dom';
import type { Template } from '../types';
import { useStore } from './store';
import { getLang, Lg } from './i18n';
import { getProgram, whenLibrary } from './exercises';
import { parseIso } from './dates';
import { buildSession, phaseAt, weekFor } from './training';

/** Démarre une séance (depuis un modèle ou libre) en tenant compte de la phase du programme. */
export function useStartWorkout() {
  const nav = useNavigate();
  return async (t: Template | undefined, programId?: string, ahead?: string) => {
    await whenLibrary();
    const s = useStore.getState();
    if (s.active && !window.confirm(Lg('Une séance est déjà en cours. La remplacer ?', 'A workout is already in progress. Replace it?'))) {
      nav('/entrainement');
      return;
    }
    const lang = getLang();
    const pid = programId ?? (s.activeProgram && getProgram(s.activeProgram.id)?.days.some((d) => d.templateId === t?.id) ? s.activeProgram.id : undefined);
    const program = getProgram(pid);
    // séance faite en avance : elle compte pour la semaine suivante, avec sa phase
    const week = ahead ?? (program ? weekFor(program, s.sessions, t?.id, new Date()) : undefined);
    const phase = pid ? phaseAt(program, s.activeProgram, week ? parseIso(week) : new Date(), lang) : null;
    s.startSession(buildSession(t, {
      programId: pid, deload: phase?.kind === 'decharge', phase: phase?.label, week, sessions: s.sessions, settings: s.settings, lang
    }));
    nav('/entrainement');
  };
}
