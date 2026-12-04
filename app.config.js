// Adjusts app.json per build. Release builds talk to the backend over HTTPS
// only; plain-HTTP traffic stays allowed in development so a dev build can
// reach `npm run dev` on the local network (http://<Metro host>:3000).
// EAS sets EAS_BUILD_PROFILE while it resolves this config.

module.exports = ({ config }) => {
  const release = process.env.EAS_BUILD_PROFILE === "production" || process.env.EAS_BUILD_PROFILE === "preview";
  if (!release) return config;
  return {
    ...config,
    plugins: config.plugins.map(plugin =>
      Array.isArray(plugin) && plugin[0] === "expo-build-properties"
        ? [plugin[0], { ...plugin[1], android: { ...plugin[1].android, usesCleartextTraffic: false } }]
        : plugin
    ),
  };
};
