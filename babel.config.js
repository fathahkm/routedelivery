module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: [
      // Required for react-native-paper icons or other custom transformers
      "react-native-reanimated/plugin",
    ],
  };
};
