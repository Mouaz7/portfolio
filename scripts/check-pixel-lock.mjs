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
  "desktop-contact-page-dark.png": "7902c76a24479da2bb90450a3bd27f065a70c2467259a7ca9a61165b498c5726",
  "desktop-contact-page-light.png": "68b2671548b194cb39b079a2b93cceef9a851b9288d9e2f604f486338c8991f2",
  "desktop-home-dark.png": "4b7950e3c833580f0c0835f7c3ac05e4962c1ac8a80b34b33e79a50232652789",
  "desktop-home-light.png": "67cfde6db1bc8f92cec5b3307a660b3400a9e56642cece7a1a70ebbebf17f339",
  "desktop-projects-page-dark.png": "621d5bdc5fcf0215ec08a7472e8faa7d3268d04994aa24bcf593c2caa3a396a6",
  "desktop-projects-page-light.png": "e46a137e9a7417c62e35ecf04bec108aecd6249e845d43cbc01c1f645e6ef4f1",
  "desktop-journey-dark.png": "8e35fd94e1895abfafdbca9d75d2f2285d3309a5e0ee31f8d9ff690146bc84e6",
  "desktop-journey-light.png": "3e07006c5ed8e54f53163938dbefb2f8b540239b136afcaccb3b7364aafe2955",
  "desktop-skills-page-dark.png": "b4567b9f13706d277f4997911fa5fea4cb867d98e4641a0858141b41ad90f52d",
  "desktop-skills-page-light.png": "fa250c7dbb7cbaf75434b3de6999efac2bc970bedaef0f1f11ac9896ae7d5e46",
  "mobile-contact-page-dark.png": "17d69f2a85ad182b15c5ddeb566637268d9af7a819951783a27e7ae3152130e0",
  "mobile-contact-page-light.png": "49eaece1ac1832529b3a03443e1f54a947e519f38b230911e03d0a0eb0dd22a4",
  "mobile-home-dark.png": "3e8e26908d12337240f371f7bf1cd76cf5613efdef9b10ef88b09250d423c4ea",
  "mobile-home-light.png": "acf3d66ba0c1d6a2ee67eadaf880e350fbd1e807edd39db2c62f952c5a38a16e",
  "mobile-projects-page-dark.png": "e44abcec058bedbce2f610c60968b803fac45489fdd8a775f6d86da68f069afd",
  "mobile-projects-page-light.png": "f670d7025a82ee6a998cd3e1ca2163718d3464dbbc013ea48222bf33f3ca3613",
  "mobile-journey-dark.png": "693d0f0f9d256640aeab0fe94b24494985e429e68380c97eacaf666ed23dc10d",
  "mobile-journey-light.png": "796e897bc1aac928bb2143a2bbc20dc894976c5c50a1a6f1b5867f3a19a5998e",
  "mobile-skills-page-dark.png": "b8f614dcbc7a6ed048d561acd6a632156a69e00be57e610312e99187a14c5d27",
  "mobile-skills-page-light.png": "734dcd2b3c1af575b8202f0e5dc0a3d72b4ac93c44c2bcdb961de9eacf1713a5",
  "tablet-contact-page-dark.png": "0e1cfb4cf33aedcf125ce846a0338d74c67d86c07be208f7eb18d76725673667",
  "tablet-contact-page-light.png": "18a5bc7cc494afb9e9acc0a85fa3e2a190f76419485f4d3833bbb1bee2d0dcef",
  "tablet-home-dark.png": "dca97e0bbff20a4c7e34ce0cbf4c76fc7aeb0b74e80acb307563dc002e674577",
  "tablet-home-light.png": "5ea04b6eb4a1d2c120960b67e253a3046aa02ce9d7f60c71f294eadaa56f2c9f",
  "tablet-projects-page-dark.png": "a43ded757bab974cb378551604a5c8df47cf7e97f3209fe3775fd39902d765b9",
  "tablet-projects-page-light.png": "bf4417c05bec0bf8513c19ead936f325ac556468b5740ffff23163f70d414508",
  "tablet-journey-dark.png": "542e5cbcde50a33db31f22be60575bc85f402c2237254ae1d70d2eb8f849ce3f",
  "tablet-journey-light.png": "6c34e649cea026362368913458b5049b145b0db5f35367f20bd1e35b5d93014b",
  "tablet-skills-page-dark.png": "9e0ceb60302d85c6ac1263d72546d36dd7ee2cffa4325aa34305644cfae20925",
  "tablet-skills-page-light.png": "0ca2cae6ac2f9ce8af9354684ce5fff59f146250c484da9b14b770250b7a1af5",
};

// The exact hash remains the primary lock. This edge signature is a fallback
// for the handful of subpixel anti-aliasing differences Linux Chromium can
// produce while preserving the same dimensions, geometry and visible edges.
const expectedPerceptual = {
  "desktop-contact-page-dark.png": "312c20d82478ca32cd79baf7df13fae1f2e6d8adc534db5100b34af140ab48d5",
  "desktop-contact-page-light.png": "a016bfda18163cb85434be47a4349beec1f7e6ef79fe311e55d8ed6e5127ef80",
  "desktop-home-dark.png": "bc2314660fe9f8e9a99bd60fbe25d6bd4c5759d6348154513df3ee0d77cce347",
  "desktop-home-light.png": "ace9590f80bf46b277d9f291db9c7466f7c616bbe1b52b0cd62b85140aef8985",
  "desktop-journey-dark.png": "4c7e4a8edf72b4c9d6dd8d48e3cd140ec49026975ee5bbe40a3ef9f5f827ae75",
  "desktop-journey-light.png": "b4b10456077760bcecc948b7ba67046e799e3eec1fbb3ded5450c998c1ae527d",
  "desktop-projects-page-dark.png": "edae9a418608d97634a0f8bb24e2b52e6c0f194ad10c51c64cdce71599834223",
  "desktop-projects-page-light.png": "f719f70fcf83266444eecc611fea4d7cd10a55879e4448c5d5714519d4f7a593",
  "desktop-skills-page-dark.png": "70721adea48ad1e4119525ad0e7c663d8c716bc06caff8128089a3b83f321ef5",
  "desktop-skills-page-light.png": "392114682422271afed9894f73859d4badaa11b095a7dec6f26a71adeb0bde11",
  "mobile-contact-page-dark.png": "ccf36a7d63341cc49a7653c79ac25b43ba5cc7e944ba4e52ddeafadeb78d3292",
  "mobile-contact-page-light.png": "de9cd76563d836107eae5bcded568af4965e51e064ec0bfbd8a9e784741bb140",
  "mobile-home-dark.png": "36e0545697335deed10dcb29b57c4130086c02738e73f5d068ab5b761280fa7e",
  "mobile-home-light.png": "5b4b155e1ab53f5e5aa7cfb81ce178d478d59874fe1b4b6d5564e2aaee33c5a6",
  "mobile-journey-dark.png": "5ff901330b36f1bb6a2455af28a6128d4866746ce2435b99cdfcf16f989322fe",
  "mobile-journey-light.png": "ed9d1e06956298ad03008b276a0a00b6371d8f7a8d6e1c7c4201d6a1ae61ebcd",
  "mobile-projects-page-dark.png": "3bbcbedf6a2fdcba73bf5869cde0fc86e98196778c81033b5a058c5df2f9839c",
  "mobile-projects-page-light.png": "0ef65bd304daadd6d480dee3f870a7938227521c5749d5825d1016d694c746b3",
  "mobile-skills-page-dark.png": "28881b661a154a273889c4b4904cd53bd515065bd79639a632bc2233e071376e",
  "mobile-skills-page-light.png": "a37956240bbdde5a7189acf3c9dcb327eaa1b1454e138142bc4ba6b320bcf3a6",
  "tablet-contact-page-dark.png": "3bb4e0e42083cea69e61940bfe8742e4392bc527302a5180d84cb71ad7ea6e4d",
  "tablet-contact-page-light.png": "a4929589c4da2bb40a1c6008148e4db92efe334ab42f72bb7ec4ccf35d7dbd5e",
  "tablet-home-dark.png": "b3d74e1826b56fa9093fca9d9be92792ed0268ad06b89aeb40cb3ef0504ed6d3",
  "tablet-home-light.png": "cff46fad6a922475d73457de4e5d22fa9152852c5cf387c631cb67495b1f3e1d",
  "tablet-journey-dark.png": "56af62f78669b3d70d16fa5c566865fdcceea2b99ce6152ba7a404309ef61d5b",
  "tablet-journey-light.png": "f2d5f3e4acc52df88f10283ad77189d1a769fa6f9636622fe84b9ebecbb35b5d",
  "tablet-projects-page-dark.png": "e461252ab10b3bb0823744378f439b0b4b69970e9f3a37014bb3d75b634d67c9",
  "tablet-projects-page-light.png": "9ee32a6209802f614a2b4762f35eaeded3c4ed24e61e18f83c6c375407a45157",
  "tablet-skills-page-dark.png": "aacef3e2148612b068239fefef57bea38cf41d540916b225b3286e43b577ac08",
  "tablet-skills-page-light.png": "0745814c1865a6ba0bceb5d568e3e0f405b76cf789cce52e0df3c0d7d3d1fd14",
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
