import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.SAGA_URL ?? "http://localhost:8080";

function telefono(name: string, dispositivo: string) {
  if (!devices[dispositivo])
    throw new Error(`Playwright no trae el dispositivo "${dispositivo}"`);
  return { name, testMatch: /cp-nf-03/, use: { ...devices[dispositivo] } };
}

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/sistema-en-marcha.ts",
  outputDir: "./resultados",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    {
      name: "rendimiento",
      testMatch: /cp-nf-01/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "seguridad",
      testMatch: /cp-nf-02/,
      use: { ...devices["Pixel 7"] },
    },
    telefono("portabilidad-pixel-7", "Pixel 7"),
    telefono("portabilidad-galaxy-s8", "Galaxy S8"),
    telefono("portabilidad-iphone-14", "iPhone 14"),
    telefono("portabilidad-iphone-se", "iPhone SE (3rd gen)"),
  ],
});
