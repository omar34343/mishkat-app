// Metro bundler config: lets the app ship the read-only Quran database (assets/db/quran.db)
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('db');

module.exports = config;
