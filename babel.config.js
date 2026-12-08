module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      "module-resolver",
      {
        root: ['./src'],
        alias: {
          '@': './src',
          '@assets': './src/assets',
          '@components': './src/components',
          '@context': './src/context',
          '@data': './src/Data',
          '@hooks': './src/hooks',
          '@navigation': './src/navigations',
          '@screens': './src/screens',
          '@service': './src/services',
          '@store': './src/store',
          '@theme': './src/theme',
          '@types': './src/types',
          '@features': './src/features',
          '@lib': './src/lib',
          '@config': './src/config',
          '@providers': './src/providers'
        },
      }
    ],
    'react-native-worklets/plugin'
  ]
};
