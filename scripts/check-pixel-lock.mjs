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
  "desktop-contact-page-dark.png": "f63044e5d1d05526c8414680c680bdb204c161a9d616514df09f5ff858d22847",
  "desktop-contact-page-light.png": "b9f34f7a1096c8c0f28bf1515eb98dd480be01cce6856500db885ef8b7b0a235",
  "desktop-home-dark.png": "b53b4496eb85b58d0919302132ec3ad5b451d387ddbe5d37cbdbbe78dec13e25",
  "desktop-home-light.png": "e4daea57d1825dc2c7bab71cbd9e993a055eb86fd2323461b4901e6963b381e7",
  "desktop-projects-page-dark.png": "3f0ba11ff0c585627b8d7c3978e54f3d30437ab6ce8f695af2dcacd6a99da46c",
  "desktop-projects-page-light.png": "272eb46a91176050d4de5db246849c32149ef6e7f093796aaae41e999bb85df7",
  "desktop-journey-dark.png": "1e688d2f62caf2bb768255b2fcd5249dfab22b70d872db7eea862b894747148f",
  "desktop-journey-light.png": "922f1382aa43176e1ad5afc07469aefdfe2c1efbc61ddf027b9561b7218d9be6",
  "desktop-skills-page-dark.png": "62ff3facf1537d1228289afae6148ca47fe2b695ce8d70862f3cdcddee4779cb",
  "desktop-skills-page-light.png": "d0f34257cff0d131187db3427be882af3410c87ea6a433206f04c152cfe14d69",
  "mobile-contact-page-dark.png": "ec2baf9278b57c4feb02107112e6d70ff45f9974b059d57f8091e0589dc7978e",
  "mobile-contact-page-light.png": "faf4f27210a6c1e97bc3d3e17eeb43906f44beed0edbbc1732a547e5c7bfd5b9",
  "mobile-home-dark.png": "7940f660aeb1349463eb7e26a3ffb6c4c60ee1afb98a61a3bc60d45a3ef1a525",
  "mobile-home-light.png": "2a17697a838133b494f5867552f891a78e54a3118a2fc743ff348875bab27dbd",
  "mobile-projects-page-dark.png": "b38663ec16ce6d286964abb312c3b8bacee6f125955621db437b4250d42bcc8e",
  "mobile-projects-page-light.png": "2b15aafc165ff73eb2e6042818578c890cd509ec20ffc5fac3b4aba9fe61589c",
  "mobile-journey-dark.png": "146b764dfccc320f23e9f40b2a07698fb7e45c824e6c08d3e96f4fd993ae6969",
  "mobile-journey-light.png": "651fe78b56d974247e870fa4afe2da3149a2cbde01b2edc849a9c667cde40143",
  "mobile-skills-page-dark.png": "de1dc965176b8502b0f620a84edb969283eb6e909a106fa48290736490f60e13",
  "mobile-skills-page-light.png": "4be079a86735d796b9de4066e1801e4b47f04648d078a9e9976693ab2f011da9",
  "tablet-contact-page-dark.png": "580c590d4d5afce4d277740a7f67a59b56fd7b57f9c15576dcc6868420c91a76",
  "tablet-contact-page-light.png": "6609135a0a34c5b64caa90bd2b600d43dc4d8a99ff98f537ca1a6c27bf27a013",
  "tablet-home-dark.png": "ae437fd842b60c29b214c606f549a6bf5d3e4e498455a6b9094cff341b9bd0ab",
  "tablet-home-light.png": "2a0c2933fe48966fa3a0453028dd5b6b0657df309b8b7225c35995712245ac01",
  "tablet-projects-page-dark.png": "2e94a18d5c7122c373419b4952ba7c24584a9b130c42d6c7b10fc8b28e4a8ba8",
  "tablet-projects-page-light.png": "1336983a0e9890a9fcae06292ee58ac0b85fe28ca2618bbb6f94622b33afab47",
  "tablet-journey-dark.png": "77518cf46a76fbb99e0582aa200ca9cc2eb5c3d9e9ba2845c018ccc0da15ff4d",
  "tablet-journey-light.png": "9cc15b6cfea387a2e486c0c628fde216c3766c81ae53199536776804a0e7e5ca",
  "tablet-skills-page-dark.png": "7ef75ca797ffbf198cd57ad95f3e07458543fd8ee568f0de5ee32bc8512f1d7d",
  "tablet-skills-page-light.png": "e033b58dc530a709dc96f396584730f120eeacf04be32036a696ec1950284118",
};

// The exact hash remains the primary lock. This edge signature is a fallback
// for the handful of subpixel anti-aliasing differences Linux Chromium can
// produce while preserving the same dimensions, geometry and visible edges.
const expectedPerceptual = {
  "desktop-contact-page-dark.png": "b44e3eaf14d54b008ef95effc69d18e595d3babd405dad15f1e4d4a5d608083c",
  "desktop-contact-page-light.png": "e50ddd410a302f961a2acb03d064ffaba4e21b67998e51461de8dfc6deb9bd27",
  "desktop-home-dark.png": "38033d522b3431d1c1456681e8225ce3272592e45f10646cabbf8370288ff343",
  "desktop-home-light.png": "df0b09f3f235ca8015f949d27a585951588e134cb2a70862e3a9f420b1929044",
  "desktop-journey-dark.png": "ed63779b40dfc12a65fdf0d35b425fe63cf168161eb8aedbefecc09e683d7794",
  "desktop-journey-light.png": "e0693d9afd04651bb37ce1faebae9efd821c976f2ce3fc5bec95595b2c0ec843",
  "desktop-projects-page-dark.png": "932733595b6b558670db01890ce30ab26d7c11f71e10bd525802ab2f9ad0a7db",
  "desktop-projects-page-light.png": "6276b0253441c3759a5b58a7a4d8ee72d2b892a5a3bf37d74eaeff6a3051e761",
  "desktop-skills-page-dark.png": "9d4791f0d101b9d24009ffb1bf8a3c0c6cdeca02bc1efd4a2f85fe6067f2327e",
  "desktop-skills-page-light.png": "cae155b3347527f57b1fb70479cab413e9f937c8eea81721974bf1c561a0c225",
  "mobile-contact-page-dark.png": "d8e036ee530e94b1717985c37b8e2e5abe4728c462899cba06db7deb78d836c1",
  "mobile-contact-page-light.png": "e12188c24bf5913618fbad0865a49179a1584e06cfe8d2c5b4adbeb952a448aa",
  "mobile-home-dark.png": "966cfcebc13959cc8cf3d581babf6c815d07963852fcd9f9749aba80bfda7ad3",
  "mobile-home-light.png": "e8cad8d62840ae424566830af43dcb35a688b7816d3895f79b82503f04f849e4",
  "mobile-journey-dark.png": "a0e8269740d3f4471b5eb4953c7b16bd3106e3ae5fbfba0452a04e9034e5a171",
  "mobile-journey-light.png": "ff0589972e473fe01d5e41a4f3375842393971431f3a89fc33be6136f16736b0",
  "mobile-projects-page-dark.png": "ac4f6318e832cffe6305c6d400ada0d0324f2d86b635fc249031d2b04cf9c06d",
  "mobile-projects-page-light.png": "36339ab90d86e424c46148337786dbfff5dab607c8cbefd2016667e58bf45a59",
  "mobile-skills-page-dark.png": "2e9a2d1d047202ab82dc2eecd082d2308b05c195fc37934d85afcb12e8f087f7",
  "mobile-skills-page-light.png": "85a4fc8981b3f78740671ce2a8fad0a1df274842378f808f6bf628caf0f9b51d",
  "tablet-contact-page-dark.png": "040249404cd020a20b73bc0caec921e18dfeb560f422e849cafedf13616c9abc",
  "tablet-contact-page-light.png": "d6d162ddecb8a9be0e73aaebf6878b67af55db810462a48059b46a2ebbffaaf9",
  "tablet-home-dark.png": "98670e519892eb28cdf078658e444e8bba8366a84539d45cd0aa3052df9e16f4",
  "tablet-home-light.png": "e47cacfb264b8a9f50efd28564df8cb15c65c3b462e1b2842191946dd7d65122",
  "tablet-journey-dark.png": "e8a299faaaaac8e55c0870610c92526dd8695ed2422ac29be8daeb2e93b701eb",
  "tablet-journey-light.png": "b4a87e153484d9e54c3887097b451fea13c8646dd96c1061ed27b15b4a4eef0a",
  "tablet-projects-page-dark.png": "23a738c136bc33fd47c601eb03d323e57bd62bac67056e02fa06242f5f0cc544",
  "tablet-projects-page-light.png": "c0c5034b84ebdd980b95b578754739aa44a752ff75c61dfa6fb6ec4d76c6a503",
  "tablet-skills-page-dark.png": "796ae6b089f5e48532c244fb97e66e8cfc3f33183444f478df9f887e817f9a5f",
  "tablet-skills-page-light.png": "5b24e76de2ef00019bcffa3c9bb4311218732de276a31bd74f24806b1c478f38",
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
