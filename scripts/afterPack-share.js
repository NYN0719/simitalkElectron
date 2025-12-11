const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Source folder not found: ${src}`);
  }

  const stat = fs.statSync(src);
  if (!stat.isDirectory()) {
    throw new Error(`Source path must be a directory: ${src}`);
  }

  fs.mkdirSync(dest, { recursive: true });

  for (const entry of fs.readdirSync(src)) {
    const srcEntry = path.join(src, entry);
    const destEntry = path.join(dest, entry);
    const entryStat = fs.statSync(srcEntry);

    if (entryStat.isDirectory()) {
      copyDirSync(srcEntry, destEntry);
    } else {
      fs.copyFileSync(srcEntry, destEntry);
    }
  }
}

exports.default = async function (context) {
  const { electronPlatformName, appOutDir } = context;
  if (electronPlatformName !== 'darwin') {
    return;
  }

  const appPath = path.join(appOutDir, `${context.packager.appInfo.productFilename}.app`);
  const pluginsDir = path.join(appPath, "Contents", "PlugIns");
  const appexPath = path.join(pluginsDir, "shareServices.appex");
  const sourceAppexPath = path.resolve(__dirname, "..", "extension", "shareServices.appex");

  console.log("[afterPack-share] source appex:", sourceAppexPath);

  if (!fs.existsSync(sourceAppexPath)) {
    console.warn("[afterPack-share] Source appex missing, skip");
    return;
  }

  fs.mkdirSync(pluginsDir, { recursive: true });

  if (fs.existsSync(appexPath)) {
    console.log("[afterPack-share] Removing existing appex before copy");
    fs.rmSync(appexPath, { recursive: true, force: true });
  }

  if (typeof fs.cpSync === "function") {
    fs.cpSync(sourceAppexPath, appexPath, { recursive: true });
  } else {
    copyDirSync(sourceAppexPath, appexPath);
  }

  console.log("[afterPack-share] Copied appex to", appexPath);

  console.log("[afterPack-share] Signing appex with entitlements.appex.plist ...");

  execSync(
    `/usr/bin/codesign --force --deep --verbose=4 ` +
    `--entitlements build/entitlements.appex.plist ` +
    `--options runtime ` +
    `--sign "Developer ID Application: NEXTAURA TECHNOLOGY COMPANY LIMITED (6X97AH5URL)" ` +
    `"${appexPath}"`,
    { stdio: "inherit" }
  );
};
