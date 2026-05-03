import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src/tests"],
  clearMocks: true,
  moduleFileExtensions: ["ts", "js", "json"]
};

export default config;
