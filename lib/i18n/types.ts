import en from "./dictionaries/en";

type DeepString<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends Record<string, unknown>
      ? DeepString<T[K]>
      : T[K];
};

export type Dictionary = DeepString<typeof en>;

export type TranslationValues = Record<string, string | number>;

/** One word per CLDR plural category, so every language can pick its own. */
export type PluralForms = {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
  other: string;
};

/** The form of `forms` that `count` takes in the language tagged `localeTag`. */
export function selectPlural(localeTag: string, count: number, forms: PluralForms): string {
  const category = new Intl.PluralRules(localeTag).select(count) as keyof PluralForms;
  return forms[category] ?? forms.other;
}

export function formatMessage(message: string, values?: TranslationValues): string {
  if (!values) return message;
  return message.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : placeholder,
  );
}
