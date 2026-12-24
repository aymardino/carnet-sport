import { useStore } from './store';
import type { Lang, Txt } from '../types';

export const tx = (v: Txt | undefined | null, lang: Lang): string =>
  v == null ? '' : typeof v === 'string' ? v : v[lang] ?? v.fr;

/** Espaces insécables du français : « : », « ? », « % » et les guillemets ne passent pas seuls à la ligne. */
export const nb = (s: string) => s.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (kg|g|kcal|min|s|cm|reps|L|t)\b/g, '$1\u00a0$2');

/** Hook de langue : L('texte FR', 'English text') et tx(contenu bilingue). */
export function useL() {
  const lang = useStore((s) => s.settings.lang);
  return {
    lang,
    L: (fr: string, en: string) => (lang === 'en' ? en : nb(fr)),
    tx: (v: Txt | undefined | null) => (lang === 'en' ? tx(v, lang) : nb(tx(v, lang)))
  };
}

export const getLang = (): Lang => useStore.getState().settings.lang;
export const Lg = (fr: string, en: string) => (getLang() === 'en' ? en : fr);

export const fmtNum = (n: number, lang: Lang, digits = 1) =>
  n.toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: digits });
