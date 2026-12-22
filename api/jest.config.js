module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testRegex: '\\.(spec|int-spec)\\.ts$',
  modulePathIgnorePatterns: ['<rootDir>/dist'],
};
