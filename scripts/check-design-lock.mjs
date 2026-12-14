import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { basename, join } from "node:path";

const lockedFiles = {
  "app/fonts.ts": "c6132ac9f3af551fefa720bab1edecff3dc8ccf05184e878e101979c7e5fac8c",
  "app/fonts/urbanist-latin.woff2": "ce6e0dd89c3ffa4de97bda85f9b08bcb775bea4df456b3dbb7e819c1c879be50",
  "app/global.css": "da2ecc641f16d58f24f40ac5b9bc2d0cd566d6e64fbd97263a442a3f0f03daaf",
  "app/home-page.module.css": "9f4f21023150ba3e219cfc01fb7dbdcd2f1662f12acf7f7faa4fbbea6e46916f",
  "app/i18n.css": "51aeef440b7621a167fd3a8c97e4789876c027aa4964472dafe13b989694d9b4",
  "app/styles/performance-tier.css": "c8293e67030919578c2cf2691714469b2d2a72cbc9cc7e8fe5d75e8f9451f611",
  "app/contact/contact-repository.css": "20709ed6e137a8e81426bb23295bedd811d753fba5e0c455211e2436aab1e2c1",
  "components/brand/MouazPremiumLogo.module.css": "10e7b16344705f5739adce71f88fca565cb2222965f3735145d3d5294dca415b",
  "components/contact/ContactRepositoryHeader.tsx": "ed9d675b1332c22026b686826489c631919ae1f59dd5b171ebd19a347ee086d8",
  "components/contact/photo-social-container.tsx": "285c1ef729c1ebdf217a647109a8c63eb8b13844e0989b5f58a25fd45c4c88e5",
  "components/project/ProjectCard.tsx": "d46a7c302a857fd6153400e6b46e460b856627705801c4fb2438940537bc22a0",
  "components/navigation/Header.tsx": "023842f0955df14f567bbcb880fa2fb0dab028552d18268a5940c7d6dbccfe0f",
  "components/skills/SkillCard.module.css": "681f1c93f7b19516b6c3bcc5ca0cefa2b88fae99f088037827dc0b72dbcc7f2a",
  "components/skills/SkillCard.tsx": "cd72fb8d2af16d31d4093f3b147a944bbbb6433ad05b33d6d5b9e9c1a2de5012",
  "components/skills/SkillIcon.tsx": "b926ebdd6bfc854009418937e4ca2f736e01aef27346dc2faacec42bb9f0ea5f",
  "public/brand/mouaz-logo.svg": "663081d638244c242715749df6066070b24a067b2b4a7e6d7f542f944b8dcb9d",
  "public/contact/check.svg": "abd410a3361f682a8bc24a2ce005bf5a4918c79ee0bb4b309eb9a508cc92495d",
  "public/contact/send-alt.svg": "6fa98ec84360d23c9359e31375abb542ee4f21afc943479dca3c19ff309420ce",
  "public/home/portfolio-cutout-1600.webp": "6964524a5ce31423595a555ac9256fe4167af40c65b56ac9acefea606990dbda",
  "public/project-icons/android.svg": "d6c8aa6c2b94c90ff02c1b7e89f9cf863d54db59b459b8b287c19bfb8e664c41",
  "public/project-icons/c.svg": "8cce48da91084256f15653e02bfd7046ccb34489d030cb1aa34dee766daad6b7",
  "public/project-icons/category-full-stack.svg": "5825b649c8c04dec13ecf01d0182401bd0ec71789d2fa06224866d882cd1515f",
  "public/project-icons/category-systems.svg": "0441e1212591c5dc4cbfde4446b56f22f561359f8194f0d65a4477b8adfa125e",
  "public/project-icons/cplusplus.svg": "7ff8253551235e3a6b002a7c2bd6e3190d85113a64fcb40f2254473caeb025d4",
  "public/project-icons/docker.svg": "6d762b03f0815f114ac87e3caa3e3463c5c6ef1d39f4f5493f8ddddff7aa380b",
  "public/project-icons/firebase.svg": "8534346c6590a6414cae0e58896295592b9b2081e955be999cd0963bd1b6158c",
  "public/project-icons/githubactions.svg": "3a2524052ccf301d1a239f20cfef98d655e060c51cc29c5e94c867913899a47e",
  "public/project-icons/java.svg": "7582e518a9c02425f97155e5a3bd39d1a3a7d421b78caf9c8df7443dad3edc5d",
  "public/project-icons/javascript.svg": "0656ff65fc8eeacda5c78d7f9ffe91ec1eb919db64f56e0b7dcd460af4bbd36c",
  "public/project-icons/nextjs.svg": "d9435c4ede7133b376c0173a80226bb3856729366707cd96e9a66e39448d0288",
  "public/project-icons/nodejs-badge.svg": "e24e14ec56ccf6ff0e782a341d154cf02963abb30275ae43742470bc45142f7d",
  "public/project-icons/postgresql.svg": "d68b3da8c1ba0aa8a9ff18b0599836e00928dae10962ad479f01f82b130e393f",
  "public/project-icons/python.svg": "71493b4a732f0532b3a03a7a95da3ee11a65766367c8303b901ffbe7bf91a3a2",
  "public/project-icons/react.svg": "5825b649c8c04dec13ecf01d0182401bd0ec71789d2fa06224866d882cd1515f",
  "public/project-icons/typescript.svg": "c9191199f4049920c2fc19035b8a6664f37f4689fcd9e8434e786097e78863f0",
  "public/journey/bth-logo.webp": "3f8e7d55837dc3b5ab8d697a101575bca78a9b1d52573124db1245acdd130ad9",
  "public/journey/softhouse.webp": "a3bed70d2057d32bad63de6f04630a015a0e9716107f00042c8c531436bb5702"
};

const splitFileParts = {
  "app/global.css": [
    "app/global.css",
    "app/styles/home-and-skills.css",
    "app/styles/projects-and-contact.css",
    "app/styles/adaptive-and-motion.css",
  ],
  "app/contact/contact-repository.css": [
    "app/contact/contact-repository.css",
    "app/contact/contact-repository-adaptive.css",
  ],
};

const byteIdenticalAssetAliases = {
  "public/project-icons/android.svg": "public/skill-icons/mobile-android.svg",
  "public/project-icons/category-systems.svg": "public/skill-icons/devops-linux.svg",
  "public/project-icons/cplusplus.svg": "public/skill-icons/backend-c-plus-plus.svg",
  "public/project-icons/githubactions.svg": "public/skill-icons/devops-ci-cd.svg",
  "public/project-icons/java.svg": "public/skill-icons/backend-java.svg",
  "public/project-icons/javascript.svg": "public/skill-icons/frontend-javascript.svg",
  "public/project-icons/python.svg": "public/skill-icons/backend-python.svg",
  "public/project-icons/react.svg": "public/project-icons/category-full-stack.svg",
  "public/project-icons/typescript.svg": "public/skill-icons/frontend-typescript.svg",
};

const changed = [];
for (const [file, expected] of Object.entries(lockedFiles)) {
  const sharedAsset = byteIdenticalAssetAliases[file];
  if (sharedAsset) {
    // Keep legacy URLs valid until their database references and deployed
    // replacements have been verified. Both files must retain approved bytes.
    for (const asset of [file, sharedAsset]) {
      const actual = createHash("sha256").update(await readFile(asset)).digest("hex");
      if (actual !== expected) changed.push(`${asset}: expected ${expected}, received ${actual}`);
    }
    continue;
  }
  const contents = await Promise.all(
    (splitFileParts[file] ?? [file])
      .map((part) => readFile(part)),
  );
  const actual = createHash("sha256").update(Buffer.concat(contents)).digest("hex");
  if (actual !== expected) changed.push(`${file}: expected ${expected}, received ${actual}`);
}

const skillManifestFile = "docs/skill-icon-sources.json";
const skillManifest = await readFile(skillManifestFile);
const skillManifestHash = createHash("sha256").update(skillManifest).digest("hex");
const expectedSkillManifestHash = "82ecc6abdfc06d832772f962f4ea2fc156a5a662a1ee9515fcbb64c0abd1c2c6";
if (skillManifestHash !== expectedSkillManifestHash) {
  changed.push(`${skillManifestFile}: expected ${expectedSkillManifestHash}, received ${skillManifestHash}`);
}

const skillSources = JSON.parse(skillManifest.toString("utf8"));
const expectedSkillFiles = new Set();
for (const source of skillSources) {
  for (const [pathKey, digestKey] of [["localPath", "primary"], ["localPathLight", "light"]]) {
    const publicPath = source[pathKey];
    const digest = source[digestKey]?.sha256;
    if (!publicPath || !digest) continue;
    const file = join("public", publicPath.replace(/^\//, ""));
    expectedSkillFiles.add(basename(file));
    const actual = createHash("sha256").update(await readFile(file)).digest("hex");
    if (actual !== digest) changed.push(`${file}: expected ${digest}, received ${actual}`);
  }
}

const actualSkillFiles = new Set(await readdir("public/skill-icons"));
for (const file of actualSkillFiles) {
  if (!expectedSkillFiles.has(file)) changed.push(`public/skill-icons/${file}: unexpected asset`);
}
for (const file of expectedSkillFiles) {
  if (!actualSkillFiles.has(file)) changed.push(`public/skill-icons/${file}: missing asset`);
}
if (changed.length > 0) {
  throw new Error(`Design lock failed:\n${changed.join("\n")}`);
}
console.log(
  `Design lock passed for ${Object.keys(lockedFiles).length} files and ${expectedSkillFiles.size} skill icons.`,
);
