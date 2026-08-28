// Configuracion de las pruebas del movil.
//
// El preset `jest-expo` es el que entiende el codigo de Expo: aplica el mismo
// Babel que el build —incluido el compilador de React— y sabe resolver los
// modulos nativos. Sin el, cualquier import que llegue a `react-native` falla.

/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",

  // El alias `@/` de tsconfig.json no lo conoce Jest: hay que repetirlo aqui.
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },

  // Los paquetes de React Native se publican en ESM sin transpilar, asi que
  // hay que dejar que Babel los procese en lugar de ignorarlos como al resto
  // de node_modules.
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg))",
  ],

  testMatch: ["**/__tests__/**/*.test.[jt]s?(x)"],

  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "components/**/*.{ts,tsx}",
    "!**/node_modules/**",
  ],
};
