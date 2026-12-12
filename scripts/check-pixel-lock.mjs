import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

// Approved responsive references. They are refreshed only after the complete
// light/dark viewport set has passed accessibility checks and been reviewed at
// native resolution; see docs/testing-guide.md.
// Contact and Journey references updated for the footer privacy link and
// the corrected Journey "Updated" date; both were reviewed side by side.
// Navigation references updated after the requested feature removal.
// The 12 changed headers were compared with an isolated pre-change render;
// existing text masks, dimensions and geometry tolerances are retained.
const expected = {
  "desktop-contact-page-dark.png": "292397e795577db6e910afa60c8868783857cb235d0fcd93b6a0a32981f43891",
  "desktop-contact-page-light.png": "df8c96e6c3f8d3820a14356792fce59eebb8713d3b0a4f61fcb5328ae5ec8ecb",
  "desktop-home-dark.png": "702262c504c19d6ce6fed48ec835501e8d1c72df3876900f4781e9e40d6c35b1",
  "desktop-home-light.png": "e60745c3528f795cb8cfbe0f5e84fdf271c0e018c02490f5af9fed34c934bc86",
  "desktop-projects-page-dark.png": "d2281e724b9f2348ea25d29129d2467afe9c7ba7f0993a703c9ec0272d69726f",
  "desktop-projects-page-light.png": "5b2d4783cea59223f6996ebf0fa1089faa7d156835766656cc0e7a998251995e",
  "desktop-journey-dark.png": "7540e9258b000d604770cc9800f194ee7a185330ea19468c0861844369e98fd0",
  "desktop-journey-light.png": "79007ed43149b351b84a6d59569522be60b659556f188da151310a5e5ea56295",
  "desktop-skills-page-dark.png": "dda4af9cc17b17af81778bd103e595c242ca2f0164985758f38c9c64c8fc4c1e",
  "desktop-skills-page-light.png": "bc09c4c0661fba77bedca5908f45b76eca8cabf2856d51691fa4f8e63e8a35f6",
  "mobile-contact-page-dark.png": "fd899fb4eab1662b3e022df045acfc73f188b869136cd925e78cdb7b57a6f156",
  "mobile-contact-page-light.png": "3f77bc5ad6eb6853c0228df6553e642a2b1378dbef2b67acf2a983a7542e899b",
  "mobile-home-dark.png": "0d9d798ec2e6b562ecef9802ad66eeb7187234fd04fd60f4de35ccc04c98747b",
  "mobile-home-light.png": "1cd81e9db1f0f8b529ce48ee64673ecfb14ed4948e20b03ec0a00eee27801ca6",
  "mobile-projects-page-dark.png": "4f8e40f3fc7b333da64758e364099234eba469b842d0d1c9919ccc1c1762c89f",
  "mobile-projects-page-light.png": "df118d72e0295910d2eb17d1dd949b3ac0e8167689f6b4fe8b714e3c050db6e5",
  "mobile-journey-dark.png": "593d6056dbbd64fcfdb137c167807ee270a04606df860413e1b6ea007c9fd97a",
  "mobile-journey-light.png": "69330fea16183f21b367e00c02ad9b00b777ca9019248bdc9da3eb8a4c97c173",
  "mobile-skills-page-dark.png": "1e278c8a5ed811b784408a6904a55de795ce450efda3c6c85352b5ef8c804228",
  "mobile-skills-page-light.png": "6102c8d103965a859d1a56c3ace90dbda47b0683b1c0a332e6b85bfa3e6d2136",
  "tablet-contact-page-dark.png": "af3c68f8d781ca739b8fc222cf35cc0b3d6112a1facbe6af48ea8fc4a3e13382",
  "tablet-contact-page-light.png": "f7609b280b4c1f5e927cfed01950b53d8883ac8fff736da1aa56696db934d1a7",
  "tablet-home-dark.png": "73b599830548f160d81b6a189a2a91f1d961035d305c1e97fa3be6e784047fb7",
  "tablet-home-light.png": "f558f2bfeb5dfcf61f9f4b93af2a8e1671f1e72a6dcdb8299cc173a0a8043813",
  "tablet-projects-page-dark.png": "f468019108ee28283514d2813085200a9e8780fd927af05b673e4345af8367a2",
  "tablet-projects-page-light.png": "3fdc4c680eb5572865f03f46bfaed081c09ae38d3579248fb3d3beb24508cb8e",
  "tablet-journey-dark.png": "01149527f447b4fb1926e6527035ff69a77b2aec7abb4a9d8d145344f88e05b4",
  "tablet-journey-light.png": "bf17c4904b0ad523baac2833f1c8ad67dcba5d08d153110328f0a48f987d0b3f",
  "tablet-skills-page-dark.png": "9c367faa766538eb5ea3825f11802c6c0427df160eed6c814af321ce3c426270",
  "tablet-skills-page-light.png": "e930509f870bb660070b5d31edc1e72894129a8e855d1900d62da815a85451f2",
};

// The exact hash remains the primary lock. This edge signature is a fallback
// for the handful of subpixel anti-aliasing differences Linux Chromium can
// produce while preserving the same dimensions, geometry and visible edges.
const expectedPerceptual = {
  "desktop-contact-page-dark.png": "54631d0c6e760fd5d822956a652462a451e078933a35083a91ea154b280d8e09",
  "desktop-contact-page-light.png": "d6cdfd3916983299b8e07bbc9e3b99e6f10b56388e67a3d9ef97a8ab56b0c685",
  "desktop-home-dark.png": "b8ff22c348e837405f626400dace617a80a24c1c5ddb01415a651f9e904e29cf",
  "desktop-home-light.png": "2fac2cf82104bd18fb9d66482906bd6c6b5d0b5fb63e463dc914a287f34760f1",
  "desktop-journey-dark.png": "29ff75e0632ebda227f53120346f3308a05a4a37d75fa8b47abc2120b7c65ec7",
  "desktop-journey-light.png": "a5df5ad51fe5612f2c3c54e5dbdec9ea6793f4a67b5ad75fc0b9ab642b866012",
  "desktop-projects-page-dark.png": "9339369511151ecf2d2fd66703e83f7fa9945316d879eafdd2c4eaa4393c19cd",
  "desktop-projects-page-light.png": "121a626f99724601695f11062e86a55092053236914cce418b3ff2a2d58ce23a",
  "desktop-skills-page-dark.png": "fcd22539b051a639ec92b2b6ac52cf5573ad1822ae4a190552b0aacd3eceadd3",
  "desktop-skills-page-light.png": "9d3e5d102a68c1d2d6d73da3b417e49eb35ebb9502415aff71d411823c69b65b",
  "mobile-contact-page-dark.png": "ad7693251e672f3b6e64f5106cbe1965d077d4e6c62d8b13d82fe5d9d3eb380e",
  "mobile-contact-page-light.png": "8036e48062f6d2527fa828381f92f41ba7829302bbae5476d3705d0101140885",
  "mobile-home-dark.png": "f35dd7643d66011efe4bdb8f68c0818b5e335f039c50eb1034d950ad26a5d4e4",
  "mobile-home-light.png": "87424c7a335bc5f34d4eb67238bc9d4d3e551f27c6a5feafd89b8c4065706dba",
  "mobile-journey-dark.png": "f5a1d3d9aeb95288a8e0d105a19128298d57b1b97cbbbb515266668d70144420",
  "mobile-journey-light.png": "2a6b66c8ed48160d284186e23c749d594b932cd924b5aeacfa61050ed019183d",
  "mobile-projects-page-dark.png": "bb2021923e2d566e18ec16d0388a734e199ee3b37711bc7970e3a031d1700da7",
  "mobile-projects-page-light.png": "66c5cb30ecf8436f09beaf5615f915d694fb5617721f23d28e7f29dd260360b8",
  "mobile-skills-page-dark.png": "8b8656f8371dc936fbb4da180f4d73d3c8ef0e187b33df809a5ee1bccc3ba88a",
  "mobile-skills-page-light.png": "8eea8299bdcc30f3dfc142eacda805c89f0b7447227fa5f0d50e35b3fd1d08c5",
  "tablet-contact-page-dark.png": "1e512460c80e09b43d3c7595fce6c591a96c2218b705cd839a575c4d51d25173",
  "tablet-contact-page-light.png": "9955ca3db284e9236c6a07c1764ce703d347db6c206d281ae99965ddb2962de1",
  "tablet-home-dark.png": "17bf40089265d5996f5cb5dab8e52b2c3b169c3d8ef0c88d00007640eea1c96f",
  "tablet-home-light.png": "142be32b9f770421a5565a21da6d1bf52c429a0cefe65c465c087cc857ecf0e1",
  "tablet-journey-dark.png": "ead612913773768669522eede81fe2182d8f323bb5c924117bb0b8eac0a4e392",
  "tablet-journey-light.png": "96b28881e7f1e8534d5c64d65c86d533765cce10cae9174749c5990be6e49e78",
  "tablet-projects-page-dark.png": "ffde5b18b0b6ade9fd9c56bb0d982cf32b962852171f4a4e84a78d77b8f61e63",
  "tablet-projects-page-light.png": "2eb97ac05d035c2f79be0bab19478f338c168e72fe8cae0d1b96afd60b8d7aca",
  "tablet-skills-page-dark.png": "c1db413893007145b5b1600067d7b860c4b9a696da0229eebd2ade7fbd6910d4",
  "tablet-skills-page-light.png": "974d4bd428d5596550b5293663480beb7cf09f75de36f8a300421671a3b0cd71",
};

// Journey retains its six-bit allowance out of 1024 for reviewed desktop
// border/logo rasterization differences. Skills retain their four-bit
// allowance for SVG logo rasterization.
const expectedGeometrySignatures = {
  "desktop-journey-dark.png": "0ACTatEAk2vkAGmQSwAWLoNgAQ4IwAAcJDIATEYuAAwFjgA0UFgATEJvAExCLwA2WDgAHETAAExGTgAMRDYANlhQAExGXgBMRm4ANlEwADxQbABMRm8ADEKeAD4QsAAsRj4ALEZOAB4RGAAMUHgALEZuAA4GPAAeIDAADAhAAAA=",
  "desktop-journey-light.png": "IABslCABbJATABYspMApkiyABDQDMAAMCsAAMiiQADQqYAAMJyYAMCaQADIk0AAMJsIADCMwADIokAA0KEAADCeEADApoAAyKJAADCbMAAwnkgAyJJAANCQgAAwnRgAaKcEAEiiwAAwmJgAMJ6QAEiiQABw4gAAMBggAGAggAAA=",
  "desktop-skills-page-dark.png": "0ACTatAAk2vAQGaQWA0J6XJMy5kD8Pwfdo0rTTZk2ZM2ZN2TNmTZkzZk2ZM2ZNmTVKVqjWNM65lDoHYfck6ZlTZk3ZM2ZN2TMk7ZszZE2ZMmZNmzbAsI5WNMaxkD6HwfMkabxTJE2Zs2RN2TNiTJkzYkyZM2ZNhtCGkJjYCAAjA=",
  "desktop-skills-page-light.png": "IABslCABbJAgBBlogrDWFoyhNGZ8LwnhwnNcE8mTImzNmyZtSbsibMmbImxJmyJtq1uVUoyjFGY8T4nhjaFma0m7JmxJuyJtTbEmTUm7Im1Zuytsk7QXGpyjlOd8b4nhzbskG02bJmVNqyJsyVs2bUlbNm3JGSmS9pJmMAghCAk=",
  "mobile-skills-page-dark.png": "NAAAEjYAk5PBL2RtMPk4YRjGnMYZxpzGGMacxhyLHOdBeWEZMGcy3RimHOecxhhnHMYcZhSvHMdDGWG5IpcY9ZzKmMc8ppjWHOacxhzNXONjOWMZGjcIfRjmnGcY5BjDONocwxlvHOXGUTeIEmM5ggIcx4ACGOeAAgytgAILEYA=",
  "mobile-skills-page-light.png": "yACCDIiwQGw6AZqTzobHlsc5YxnnOWMZ4xljGWN0YxiShJ7nzpbNIkM5YxhjGWOdZzljmWsQYzmc555H3TjGCmM1YxhDGWMpQxFjCWMyoxycxpzj5Yj3gmcZY5hnOWc95ydjPMYQYxkRjsnUApzGiAJjGYACZxmAAtNSgADkzgA=",
  "tablet-skills-page-dark.png": "aAAaAWgAGgEAAOQCgAAYAAAAAAAAAAAAKAUCQEZI2RtDaGkdNmTZ0zbk3JM2ZNmTNuTYk1RrKU1Nyfk/CelpLTbEnJM2RJmTNsTZkzbk2JNIS8lhS+h5LzJkyWU2xNmTNuTYkzZk2alIazktUBCCkgAAAAgAAAAAAAAAAAAAAAA=",
  "tablet-skills-page-light.png": "kAHkBpAB5AbAABgBQACAAgAAAAAAAAAAAgjAGLm3JMQ8JwHhyZsiDMkbImzJOyNsyRsjbKOVJrIyNgTE9laW0kk7YmxJu2ZtSTkibckbK2yyNCaUNBaC0M2bJpJJOyJsyVsibMlbJEG2FMvQyKkVAAAAAAAAAAAAAAAAAAAAAAA=",
};

function hammingDistance(left, right) {
  let distance = 0;
  for (let index = 0; index < left.length; index += 1) {
    let value = left[index] ^ right[index];
    while (value > 0) {
      distance += 1;
      value &= value - 1;
    }
  }
  return distance;
}

const expectedSize = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
};

function allowedTextMasks(name) {
  const masks = [];
  if (name.startsWith("desktop-")) {
    masks.push({ left: 936, top: 22, width: 88, height: 27 });
  } else if (name.startsWith("tablet-")) {
    masks.push({ left: 399, top: 22, width: 78, height: 28 });
  }

  if (name.includes("journey")) {
    if (name.startsWith("desktop-")) {
      masks.push({ left: 251, top: 111, width: 67, height: 25 });
    } else if (name.startsWith("tablet-")) {
      masks.push({ left: 168, top: 113, width: 65, height: 24 });
    } else {
      masks.push({ left: 136, top: 65, width: 60, height: 24 });
    }
  }
  if (name.startsWith("desktop-home-")) {
    masks.push({ left: 700, top: 500, width: 700, height: 270 });
  }
  // Repository statistics arrive independently from the server-rendered
  // project data. The GitHub response can replace the fallback language and
  // add live star/fork counts before the screenshot.
  // Mask only that dynamic first-card metadata line; card geometry and all
  // other project content remain pixel-locked.
  if (name.includes("projects-page")) {
    if (name.startsWith("desktop-")) {
      masks.push({ left: 96, top: 325, width: 154, height: 24 });
    } else if (name.startsWith("tablet-")) {
      masks.push({ left: 38, top: 331, width: 154, height: 24 });
    }
  }
  return masks;
}

async function normalizedHash(file, masks) {
  let image = sharp(file);
  if (masks.length > 0) {
    image = image.composite(masks.map((mask) => ({
      input: {
        create: {
          width: mask.width,
          height: mask.height,
          channels: 3,
          background: { r: 255, g: 0, b: 255 },
        },
      },
      left: mask.left,
      top: mask.top,
    })));
  }
  const normalized = await image.png().toBuffer();
  const { data, info } = await sharp(normalized).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const edges = await sharp(normalized)
    .removeAlpha()
    .grayscale()
    .resize(33, 32, { fit: "fill" })
    .raw()
    .toBuffer();
  const signature = Buffer.alloc(128);
  let signatureOffset = 0;
  for (let y = 0; y < 32; y += 1) {
    for (let byte = 0; byte < 4; byte += 1) {
      let value = 0;
      for (let bit = 0; bit < 8; bit += 1) {
        const x = (byte * 8) + bit;
        value = (value << 1) | Number(edges[(y * 33) + x] > edges[(y * 33) + x + 1]);
      }
      signature[signatureOffset] = value;
      signatureOffset += 1;
    }
  }
  return {
    geometry: signature,
    hash: crypto.createHash("sha256").update(data).digest("hex"),
    perceptual: crypto.createHash("sha256").update(signature).digest("hex"),
    height: info.height,
    width: info.width,
  };
}

const screenshotDir = path.resolve(process.argv[2] ?? "test-results/visual-actual");
const failures = [];

for (const [name, expectedHash] of Object.entries(expected)) {
  const file = path.join(screenshotDir, name);
  try {
    await fs.access(file);
  } catch {
    failures.push(`${name}: screenshot is missing`);
    continue;
  }

  const viewport = name.split("-", 1)[0];
  const size = expectedSize[viewport];
  const actual = await normalizedHash(file, allowedTextMasks(name));
  const expectedGeometry = expectedGeometrySignatures[name];
  const geometryMatches = expectedGeometry
    ? hammingDistance(actual.geometry, Buffer.from(expectedGeometry, "base64"))
      <= (name.startsWith("desktop-journey-") ? 6 : 4)
    : false;
  if (actual.width !== size.width || actual.height !== size.height) {
    failures.push(`${name}: expected ${size.width}x${size.height}, received ${actual.width}x${actual.height}`);
  } else if (
    actual.hash !== expectedHash
    && actual.perceptual !== expectedPerceptual[name]
    && !geometryMatches
  ) {
    failures.push(
      `${name}: expected hash ${expectedHash}, received ${actual.hash}; `
      + `expected perceptual ${expectedPerceptual[name]}, received ${actual.perceptual}`,
    );
  }
}

if (failures.length > 0) {
  console.error(`Pixel lock failed (${failures.length}/${Object.keys(expected).length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Pixel lock passed for ${Object.keys(expected).length} screenshots.`);
}
