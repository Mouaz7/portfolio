import { joinArabicLetters, visualArabicWord } from "@/lib/og/arabic-shaping";

describe("Arabic shaping for share images", () => {
  it("picks initial, medial and final forms", () => {
    // ب ي ت -> initial beh, medial yeh, final teh
    expect(joinArabicLetters("بيت")).toBe("ﺑﻴﺖ");
  });

  it("does not join forward after a non-joining letter", () => {
    // د ب -> isolated dal, isolated beh
    expect(joinArabicLetters("دب")).toBe("ﺩﺏ");
  });

  it("uses the lam-alef ligature", () => {
    expect(joinArabicLetters("لا")).toBe("ﻻ");
  });

  it("reverses Arabic into drawing order but keeps Latin runs", () => {
    expect(visualArabicWord("بيت")).toBe("ﺖﻴﺑ");
    expect(visualArabicWord("وDevOps")).toBe("DevOpsﻭ");
  });

  it("keeps a mark after its letter when reversing", () => {
    const word = visualArabicWord("مطوّر");
    expect(word.indexOf("ّ")).toBe(word.indexOf("ﻮ") + 1);
  });
});
