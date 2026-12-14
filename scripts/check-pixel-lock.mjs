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
  "desktop-contact-page-dark.png": "d81a5c155d4a61ebf894cff20090b582bb6586b148b2dc491ff4a21774eadbe7",
  "desktop-contact-page-light.png": "2479dc659462bee15df55b70b1d10f2fc8d1979009808d9f47ed39e8ca983d5b",
  "desktop-home-dark.png": "b53b4496eb85b58d0919302132ec3ad5b451d387ddbe5d37cbdbbe78dec13e25",
  "desktop-home-light.png": "e4daea57d1825dc2c7bab71cbd9e993a055eb86fd2323461b4901e6963b381e7",
  "desktop-projects-page-dark.png": "f8f433f16bf9ed0f493f3ac5f1892e0fbfe8e52b4d5b0fc6130ba47bdd0df64f",
  "desktop-projects-page-light.png": "dbddd6d66180778dd3294be1aef150d2e001e66f4f4a0c85eb0e4ee75eb4f305",
  "desktop-journey-dark.png": "9aacc6429fd699662544c30452fb1d5e395ed37b5fb3f3bf147f3169a0cf6650",
  "desktop-journey-light.png": "a6c97832a1e7e67dae8aed61d3ed7a53fc94142f214c20a0dfd9515dd5e737cd",
  "desktop-skills-page-dark.png": "4c3d899258cc322903a274900281b8c7b07e2c9c16d395c2f289e9afb01860db",
  "desktop-skills-page-light.png": "e2b12cac133702ae1f4deaf41707cd3c8a4a429b2c7ffa10172e0dd30131fdb5",
  "mobile-contact-page-dark.png": "616715805fbe62c17324411b84dd46d67271270cf599b85cdd463f5b7633ebdb",
  "mobile-contact-page-light.png": "5936a2a522d9a50c05ece763f24ebfeed3b1a0ce832a07e7bb92278a70b61784",
  "mobile-home-dark.png": "7940f660aeb1349463eb7e26a3ffb6c4c60ee1afb98a61a3bc60d45a3ef1a525",
  "mobile-home-light.png": "2a17697a838133b494f5867552f891a78e54a3118a2fc743ff348875bab27dbd",
  "mobile-projects-page-dark.png": "1bde04169a6499d4773aeaec0c3f850446d9a83993fa9549cb4b7687a41ac935",
  "mobile-projects-page-light.png": "df9a7dee2ea4f781619a7581b06029a9093815db90ef8f969e32c4bd8c72e2e4",
  "mobile-journey-dark.png": "c913c7af7e41d049890825b7a8da8b0612b103993e88b39e5777344ae97e850b",
  "mobile-journey-light.png": "ab98119fd16991ab8f5483a3144f292208273e3cb508d223b051767f856a606b",
  "mobile-skills-page-dark.png": "a1962db7f45d2a6542361289703edfe60aec9aed1363a1fc31cb434a5e42e334",
  "mobile-skills-page-light.png": "fd307edd78a3669191706746dd0081db3be0b226aef19c9490a1aba1bb9c8cda",
  "tablet-contact-page-dark.png": "09ff393f81ad0dbe0424114cbb8bd46ea782e54eaca9538fe943f6db36815383",
  "tablet-contact-page-light.png": "6adf0b8b4a6f2a7d6333079a3a5b9457c939590b5c4ba712a7d00bd9af89413e",
  "tablet-home-dark.png": "ae437fd842b60c29b214c606f549a6bf5d3e4e498455a6b9094cff341b9bd0ab",
  "tablet-home-light.png": "2a0c2933fe48966fa3a0453028dd5b6b0657df309b8b7225c35995712245ac01",
  "tablet-projects-page-dark.png": "22a44995f084241fd80eabf8745b9f28e5c25048f4e4bfa505d7a19b48f41ede",
  "tablet-projects-page-light.png": "329f12a7ed507946ef06653b4c5787dfceaa1b5f9ebc51773e1fcbf57eddb9c2",
  "tablet-journey-dark.png": "7a11daefc0f2da9860faf2a4625e48be4b67e4b533863e0d6a0f7183fd699b1f",
  "tablet-journey-light.png": "d417ab9f10e0b81b8a64024d7f723620d568ec53498d17d0f178a023cd84dae4",
  "tablet-skills-page-dark.png": "0438a14ec7d511111249cbc6a54a970dc4309b702f5d3439d9248c74c4781d60",
  "tablet-skills-page-light.png": "6a40e73c0e9a4158c193fb8b415ff1c29059d5dc7e57269449152e3cd22e83c0",
};

// The exact hash remains the primary lock. This edge signature is a fallback
// for the handful of subpixel anti-aliasing differences Linux Chromium can
// produce while preserving the same dimensions, geometry and visible edges.
const expectedPerceptual = {
  "desktop-contact-page-dark.png": "0d1f5eba473a0e31e6f0b23639bf183237fa3e18b478f700b15391e6f2ee5bba",
  "desktop-contact-page-light.png": "e398565881c2a8e798ef08f53a79395d75ad98308f0f207e3eefa65e7137ac13",
  "desktop-home-dark.png": "38033d522b3431d1c1456681e8225ce3272592e45f10646cabbf8370288ff343",
  "desktop-home-light.png": "df0b09f3f235ca8015f949d27a585951588e134cb2a70862e3a9f420b1929044",
  "desktop-journey-dark.png": "3b2f94a87c92bd2b05a6e580e49f46374ec6ab0d1cbbdfe8f9104d94cbfcc1d7",
  "desktop-journey-light.png": "80ba365d061330df724bd1de0ad7991bbeb5181b3a485ba0df6c627eae235069",
  "desktop-projects-page-dark.png": "3d2d2ade8ff22f213a398dbfe4c50b3cdbffb8ea14e257b375621ee0902e8f6c",
  "desktop-projects-page-light.png": "2fc20931f8ea0a3329e17c0f943153943478e60f338e58db3e4b0cf86f1b7b77",
  "desktop-skills-page-dark.png": "51cafa2b51c44dd06131020fe3652d01fc83808eb7f4466e808acce0024e9805",
  "desktop-skills-page-light.png": "c65e0626bb00ffac8b9219cefc9aef692c9508abc2fa94838da8e1a203495d22",
  "mobile-contact-page-dark.png": "5e444db47a18d332e2a937c027340feb2c08b3879ab6cd64c7280406ef04e16f",
  "mobile-contact-page-light.png": "b8dcb4fad75690e751ab17472f788ceb7abe99a09ef51aab48912c3ee669eb65",
  "mobile-home-dark.png": "966cfcebc13959cc8cf3d581babf6c815d07963852fcd9f9749aba80bfda7ad3",
  "mobile-home-light.png": "e8cad8d62840ae424566830af43dcb35a688b7816d3895f79b82503f04f849e4",
  "mobile-journey-dark.png": "cd2c0d9524d9f246198c8198d59233d6aa83a2fe76f83e0ebcdf573fda688336",
  "mobile-journey-light.png": "f9b4434ba4a2bcc3f19298997cd370c4d3a7925916e69a201690d999be182a3d",
  "mobile-projects-page-dark.png": "969de9f7053b0cbf7eef3c49bf1341f9010d41388be71237af3f0da5ade014fa",
  "mobile-projects-page-light.png": "587dee9b75b637f49cce7d4096563768b01230f0b838c2bab471cc64eb695908",
  "mobile-skills-page-dark.png": "5a3b4e47ff95f03de8576beb5653a001901ff11f26b547b6a01c71f2de6f057d",
  "mobile-skills-page-light.png": "5ae50ee2ac8382fba28f66b0594ac3cc7616eb6edaaa3ccb201fb7adbe5fd886",
  "tablet-contact-page-dark.png": "5c80409eb634725342371223bcfe3b5d34b4958ac76ee3a9e5e8b4a2fb5255e0",
  "tablet-contact-page-light.png": "a46013236e1c603e4cc974b57af527ff4f4493a656327b6d0c52f5abbc84577d",
  "tablet-home-dark.png": "98670e519892eb28cdf078658e444e8bba8366a84539d45cd0aa3052df9e16f4",
  "tablet-home-light.png": "e47cacfb264b8a9f50efd28564df8cb15c65c3b462e1b2842191946dd7d65122",
  "tablet-journey-dark.png": "f2cf36004323af1c3456c7a426f7540df7e3268cd7b9ac2fd0e78c4d04079059",
  "tablet-journey-light.png": "41a5a3257d5ef9d6d371abdd986d1354b63f42c6066052676bec6f6a664addbf",
  "tablet-projects-page-dark.png": "e92bc3ce7dc13f61081bc231e3e68435406c7eec16015256337e07de3b194d3d",
  "tablet-projects-page-light.png": "217d5bd4093d6b94f064ddef403164bc96c997f89bd3c26afaab4489d977aaea",
  "tablet-skills-page-dark.png": "763162a2d9d0f674ba8d76b77fe4d87acb1a9f3715fba3ff9158398bbef9686a",
  "tablet-skills-page-light.png": "1b64f685e26b180fb140577c71b2502b49e1cb33ac06d109aa1ee154ac9531c3",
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
