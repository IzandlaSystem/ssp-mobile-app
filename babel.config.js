module.exports = function (api) {
  api.cache(true);

  return {
    presets: [['babel-preset-expo']],

    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],

          alias: {
            '@/': './',
          },
        },
      ],
      'react-native-worklets/plugin',
    ],

    overrides: [
      {
        exclude: [
          function (filename) {
            if (!filename) return false;
            return /node_modules[/\\]react-native-web/.test(filename);
          },
        ],
        presets: ['nativewind/babel'],
      },
    ],
  };
};
