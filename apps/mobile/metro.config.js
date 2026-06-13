const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];
config.resolver.assetExts.push("hdr"); // equirectangular skybox asset

// Pin "three" to a single build file. With package exports enabled, ESM
// importers get three.module.js while CJS importers get three.cjs — two
// instances of the library. @react-three/fiber's native polyfills patch the
// loaders on *its* instance, so the second instance crashes on native with
// "Property 'document' doesn't exist" / HDRLoader read errors.
const threeEntry = require.resolve("three");
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "three") {
    return { type: "sourceFile", filePath: threeEntry };
  }
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
