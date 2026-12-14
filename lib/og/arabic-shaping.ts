/**
 * Arabic for the share-image renderer. The renderer measures Arabic words
 * before joining their letters, so every word box came out too wide, and it
 * lays text out left to right. Here each word is joined in advance
 * (Arabic Presentation Forms-B) and put in visual order, so the renderer only
 * draws glyphs it can measure. Words are then placed right to left by the
 * caller. Covers the basic Arabic letters, lam-alef ligatures and marks,
 * which is all the share copy uses.
 */

// [isolated, final, initial, medial]; two forms means it never joins forward.
const FORMS: Record<number, readonly number[]> = {
  0x0621: [0xfe80], 0x0622: [0xfe81, 0xfe82], 0x0623: [0xfe83, 0xfe84], 0x0624: [0xfe85, 0xfe86],
  0x0625: [0xfe87, 0xfe88], 0x0626: [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c], 0x0627: [0xfe8d, 0xfe8e],
  0x0628: [0xfe8f, 0xfe90, 0xfe91, 0xfe92], 0x0629: [0xfe93, 0xfe94], 0x062a: [0xfe95, 0xfe96, 0xfe97, 0xfe98],
  0x062b: [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c], 0x062c: [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0],
  0x062d: [0xfea1, 0xfea2, 0xfea3, 0xfea4], 0x062e: [0xfea5, 0xfea6, 0xfea7, 0xfea8], 0x062f: [0xfea9, 0xfeaa],
  0x0630: [0xfeab, 0xfeac], 0x0631: [0xfead, 0xfeae], 0x0632: [0xfeaf, 0xfeb0],
  0x0633: [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4], 0x0634: [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8],
  0x0635: [0xfeb9, 0xfeba, 0xfebb, 0xfebc], 0x0636: [0xfebd, 0xfebe, 0xfebf, 0xfec0],
  0x0637: [0xfec1, 0xfec2, 0xfec3, 0xfec4], 0x0638: [0xfec5, 0xfec6, 0xfec7, 0xfec8],
  0x0639: [0xfec9, 0xfeca, 0xfecb, 0xfecc], 0x063a: [0xfecd, 0xfece, 0xfecf, 0xfed0],
  0x0641: [0xfed1, 0xfed2, 0xfed3, 0xfed4], 0x0642: [0xfed5, 0xfed6, 0xfed7, 0xfed8],
  0x0643: [0xfed9, 0xfeda, 0xfedb, 0xfedc], 0x0644: [0xfedd, 0xfede, 0xfedf, 0xfee0],
  0x0645: [0xfee1, 0xfee2, 0xfee3, 0xfee4], 0x0646: [0xfee5, 0xfee6, 0xfee7, 0xfee8],
  0x0647: [0xfee9, 0xfeea, 0xfeeb, 0xfeec], 0x0648: [0xfeed, 0xfeee], 0x0649: [0xfeef, 0xfef0],
  0x064a: [0xfef1, 0xfef2, 0xfef3, 0xfef4],
};

// Lam followed by an alef: [isolated, final].
const LAM_ALEF: Record<number, readonly [number, number]> = {
  0x0622: [0xfef5, 0xfef6], 0x0623: [0xfef7, 0xfef8], 0x0625: [0xfef9, 0xfefa], 0x0627: [0xfefb, 0xfefc],
};

const isMark = (c: number) => (c >= 0x064b && c <= 0x065f) || c === 0x0670;
const isArabic = (c: number) =>
  (c >= 0x0600 && c <= 0x06ff) || (c >= 0xfb50 && c <= 0xfdff) || (c >= 0xfe70 && c <= 0xfeff);
const joinsForward = (c: number | null) => c !== null && FORMS[c]?.length === 4;

/** Logical-order text with every letter replaced by its joined form. */
export function joinArabicLetters(text: string): string {
  const cps = Array.from(text, (ch) => ch.codePointAt(0)!);
  const out: number[] = [];
  const letterAt = (from: number, step: 1 | -1): [number | null, number] => {
    for (let j = from; j >= 0 && j < cps.length; j += step) if (!isMark(cps[j])) return [cps[j], j];
    return [null, -1];
  };

  for (let i = 0; i < cps.length; i++) {
    const c = cps[i];
    const forms = FORMS[c];
    if (!forms) {
      out.push(c);
      continue;
    }
    const [previous] = letterAt(i - 1, -1);
    const linkBefore = joinsForward(previous);
    const [next, nextIndex] = letterAt(i + 1, 1);

    if (c === 0x0644 && next !== null && LAM_ALEF[next]) {
      out.push(LAM_ALEF[next][linkBefore ? 1 : 0]);
      for (let j = i + 1; j < nextIndex; j++) out.push(cps[j]);
      i = nextIndex;
      continue;
    }

    const linkAfter = forms.length === 4 && next !== null && FORMS[next] !== undefined;
    const form = linkBefore && linkAfter ? forms[3] : linkBefore ? forms[1] : linkAfter ? forms[2] : forms[0];
    out.push(form ?? forms[0]);
  }
  return String.fromCodePoint(...out);
}

/**
 * One word in left-to-right drawing order: its Arabic runs are joined and
 * reversed by cluster (a mark stays after its letter), Latin runs such as
 * "DevOps" keep their order, and the runs themselves are reversed.
 */
export function visualArabicWord(word: string): string {
  const runs: { arabic: boolean; cps: number[] }[] = [];
  for (const ch of joinArabicLetters(word)) {
    const c = ch.codePointAt(0)!;
    const arabic = isArabic(c) || isMark(c);
    const last = runs[runs.length - 1];
    if (last && last.arabic === arabic) last.cps.push(c);
    else runs.push({ arabic, cps: [c] });
  }
  return runs
    .map((run) => {
      if (!run.arabic) return String.fromCodePoint(...run.cps);
      const clusters: number[][] = [];
      for (const c of run.cps) {
        if (isMark(c) && clusters.length > 0) clusters[clusters.length - 1].push(c);
        else clusters.push([c]);
      }
      return clusters.reverse().map((cluster) => String.fromCodePoint(...cluster)).join("");
    })
    .reverse()
    .join("");
}
