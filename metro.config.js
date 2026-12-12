const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const generatedExportChecks = /[\\/]\.expo-[^\\/]*-check(?:-[^\\/]*)?[\\/].*/;

config.resolver.blockList = [
  ...(Array.isArray(config.resolver.blockList)
    ? config.resolver.blockList
    : config.resolver.blockList
      ? [config.resolver.blockList]
      : []),
  generatedExportChecks,
];

module.exports = config;
