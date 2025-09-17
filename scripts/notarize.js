const { notarize } = require('@electron/notarize');

exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir } = context;
  if (electronPlatformName !== 'darwin') {
    return;
  }

  const appName = context.packager.appInfo.productFilename;
  console.log('start notarize app', `${appOutDir}/${appName}.app`);

  return await notarize({
    appPath: `${appOutDir}/${appName}.app`,
    appleId: "cb@nextaura-tech.hk",
    appleIdPassword: "empv-exoq-lhre-bdlm",
    teamId: "6X97AH5URL",
  });
};