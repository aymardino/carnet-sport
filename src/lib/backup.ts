import { useStore, type Data } from './store';
import { isoDate } from './dates';

export interface BackupFile {
  app: 'forge' | 'carnet-sport';
  version: 1;
  exportedAt: string;
  data: Partial<Data>;
}

export function makeBackup(): BackupFile {
  const s = useStore.getState();
  // la clé API n'est jamais exportée : un fichier de sauvegarde peut circuler
  const { apiKey: _omit, ...settings } = s.settings;
  void _omit;
  return {
    app: 'forge', version: 1, exportedAt: new Date().toISOString(),
    data: {
      templates: s.templates, programs: s.programs, sessions: s.sessions, body: s.body,
      customExercises: s.customExercises, activeProgram: s.activeProgram, settings: { ...settings, apiKey: undefined },
      nutri: s.nutri, foodLog: s.foodLog, foods: s.foods, favorites: s.favorites, savedMeals: s.savedMeals, water: s.water, mealPlan: s.mealPlan, saved: s.saved
    }
  };
}

export async function exportBackup(share: boolean): Promise<'shared' | 'downloaded'> {
  const json = JSON.stringify(makeBackup());
  const name = `forge-sauvegarde-${isoDate(new Date())}.json`;
  const file = new File([json], name, { type: 'application/json' });
  useStore.getState().setSettings({ lastBackup: Date.now() });
  if (share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: name });
    return 'shared';
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}

const byId = <T extends { id: string }>(a: T[] = [], b: T[] = []) => {
  const m = new Map(a.map((x) => [x.id, x]));
  for (const x of b) m.set(x.id, x);
  return [...m.values()];
};

/** Importe un fichier : « fusion » ajoute sans rien effacer, « remplacer » écrase tout. */
export async function importBackup(file: File, mode: 'merge' | 'replace') {
  return applyBackup(JSON.parse(await file.text()) as BackupFile, mode);
}

/** Applique une sauvegarde (fichier ou Google Drive). Accepte aussi les fichiers de l'ancienne version « Carnet Sport ». */
export function applyBackup(parsed: BackupFile, mode: 'merge' | 'replace') {
  if ((parsed?.app !== 'forge' && parsed?.app !== 'carnet-sport') || !parsed.data) throw new Error('format');
  const d = parsed.data;
  const s = useStore.getState();
  const keepKey = s.settings.apiKey;
  if (mode === 'replace') {
    s.replaceAll({
      templates: d.templates ?? [], programs: d.programs ?? [], sessions: d.sessions ?? [], body: d.body ?? [],
      customExercises: d.customExercises ?? [], activeProgram: d.activeProgram ?? null, active: null,
      settings: { ...s.settings, ...(d.settings ?? {}), apiKey: keepKey },
      nutri: d.nutri ?? null, foodLog: d.foodLog ?? [], foods: d.foods ?? [], favorites: d.favorites ?? [],
      savedMeals: d.savedMeals ?? [], water: d.water ?? {}, mealPlan: d.mealPlan ?? null, saved: d.saved ?? []
    });
  } else {
    s.replaceAll({
      templates: byId(s.templates, d.templates), programs: byId(s.programs, d.programs),
      sessions: byId(s.sessions, d.sessions).sort((a, b) => a.start - b.start), body: byId(s.body, d.body).sort((a, b) => a.date.localeCompare(b.date)),
      customExercises: byId(s.customExercises, d.customExercises), activeProgram: d.activeProgram ?? s.activeProgram,
      active: s.active,
      nutri: s.nutri ?? d.nutri ?? null,
      foodLog: byId(s.foodLog, d.foodLog).sort((a, b) => a.date.localeCompare(b.date)),
      foods: byId(d.foods, s.foods).slice(0, 250),
      favorites: [...new Set([...s.favorites, ...(d.favorites ?? [])])],
      savedMeals: byId(s.savedMeals, d.savedMeals),
      water: { ...(d.water ?? {}), ...s.water },
      mealPlan: s.mealPlan ?? d.mealPlan ?? null,
      saved: [...new Set([...s.saved, ...(d.saved ?? [])])],
      settings: {
        ...s.settings,
        ...(d.settings?.targetKg ? { targetKg: d.settings.targetKg } : {}),
        profile: { ...(d.settings?.profile ?? {}), ...s.settings.profile, prenom: s.settings.profile.prenom || d.settings?.profile?.prenom }
      }
    });
  }
  return {
    sessions: d.sessions?.length ?? 0, templates: d.templates?.length ?? 0, programs: d.programs?.length ?? 0, body: d.body?.length ?? 0,
    meals: d.foodLog?.length ?? 0
  };
}

/** Demande au navigateur de ne pas effacer les données en cas de manque de place. */
export async function askPersist(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
