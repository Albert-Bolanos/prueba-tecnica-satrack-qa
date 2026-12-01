import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import * as dotenv from 'dotenv';

dotenv.config();

// bddgen traduce los .feature (en español) a specs de @playwright/test.
// El archivo de fixtures va incluido en `steps`: si no, bddgen falla con
// "Can't guess test instance" al no encontrar el `test` extendido.
const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['steps/**/*.ts', 'fixtures/**/*.ts'],
});

const ARCHIVO_SESION = 'tests-auth/sesion.json';

export default defineConfig({
  testDir,
  // Secuencial a propósito: los escenarios comparten datos (el usuario hijo del reto 5
  // necesita los grupos del reto 4) y la cuenta de prueba es una sola.
  workers: 1,
  fullyParallel: false,
  // Sin reintentos: un reintento sobre un escenario que crea datos duplicaría entidades
  // en la plataforma, justo lo que el DoD prohíbe.
  retries: 0,
  // El flujo completo (login + navegación single-spa + 7 selecciones + guardado) supera
  // holgadamente el minuto en este portal.
  timeout: 150_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright'],
  ],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://testloginwebportal.satrack.com',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
  },
  projects: [
    // Un único login por corrida: evita disparar el reCAPTCHA del portal y ahorra ~45 s por escenario.
    { name: 'setup', testDir: './setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      testDir,
      use: { ...devices['Desktop Chrome'], storageState: ARCHIVO_SESION },
      dependencies: ['setup'],
    },
    // Tarea de mantenimiento bajo demanda (npm run limpiar), fuera de la suite de pruebas.
    {
      name: 'mantenimiento',
      testDir: './mantenimiento',
      use: { ...devices['Desktop Chrome'], storageState: ARCHIVO_SESION },
      dependencies: ['setup'],
    },
  ],
});
