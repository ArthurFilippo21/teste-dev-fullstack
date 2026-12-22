module.exports = {
  testEnvironment: 'node',
  testRegex: '\\.(spec|int-spec)\\.ts$',
  modulePathIgnorePatterns: ['<rootDir>/dist'],
  globalSetup: '<rootDir>/test/preparar-banco.ts',
  // Os tipos são conferidos por `npm run typecheck`; aqui só transpila, para rodar rápido.
  transform: { '^.+\\.ts$': ['ts-jest', { diagnostics: false }] },
};
