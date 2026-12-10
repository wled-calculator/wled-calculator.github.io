import type { SiteConfig } from '../shared';

export const site: SiteConfig = {
  tool: 'calculator',
  title: { de: 'WLED Power Calculator', en: 'WLED Power Calculator' },
  languages: ['de', 'en'],
  // the view (guided/compact, CAL-33) is stored like language and theme; wording approved by the owner 2026-12-03 (TODO 48)
  legal: {
    storageChoices: {
      de: 'eine Sprache, Darstellung (hell/dunkel) oder Ansicht (geführt/kompakt)',
      en: 'a language, appearance (light/dark) or view (guided/compact)',
    },
  },
  counter: true,
};

/** legacy colour sequence of the calculator title "WLED power calculator" (one per letter, G-35) */
export const titleColors = [
  'red',
  'orange',
  'darkblue',
  'lightpink',
  'mediumblue',
  'brown',
  'hotpink',
  'lightcoral',
  'red',
  'seagreen',
  'crimson',
  'darkgreen',
  'darkmagenta',
  'darkblue',
  'red',
  'darksalmon',
  'lightpink',
  'darkolivegreen',
  'orangered',
] as const;

/** FAQ answers linked from the results (slugs = stable legacy URLs of wled-faq.github.io) */
export const FAQ = {
  fuse: { de: 'Wie_muss_ich_eine_Sicherung_auswaehlen_', en: 'How_do_I_select_a_fuse' },
  injection: {
    de: 'Was_sind_die_Zwischeneinspeisungen_Brauche_ich_sie_und_wie_viele',
    en: 'What_are_the_power_injections_Do_I_need_them_and_how_many',
  },
  cable: { de: 'Welchen_Querschnitt_muessen_die_Kabel_besitzen', en: 'What_cross_section_must_the_cables_have' },
  stripTypes: {
    de: 'Welche_LED_Streifentypen_werden_von_WLED_SW_unterstuetzt',
    en: 'Which_LED_strip_types_are_supported_by_WLED_software',
  },
  powerOff: {
    de: 'Wie_schalte_ich_die_LED_Stromversorgung_im_Aus_Zustand_ab',
    en: 'How_do_I_switch_off_the_LED_power_supply_when_the_LEDs_are_off',
  },
} as const;
export const faqUrl = (k: keyof typeof FAQ, lang: string) =>
  `https://wled-faq.github.io/${lang === 'de' ? 'de' : 'en'}/${FAQ[k][lang === 'de' ? 'de' : 'en']}.html`;
