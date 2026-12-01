import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import * as fs from 'fs';
import * as path from 'path';

export const ARCHIVO_SESION = path.join(__dirname, '..', 'tests-auth', 'sesion.json');
export const ARCHIVO_SESSION_STORAGE = path.join(__dirname, '..', 'tests-auth', 'session-storage.json');

/**
 * Autentica UNA sola vez por corrida y guarda el estado de sesión.
 *
 * Por qué importa en este portal: hacer login por UI en cada escenario no solo es lento
 * (40-60 s cada uno), sino que dispara la protección anti-automatización — tras varias
 * sesiones seguidas el portal muestra reCAPTCHA y deshabilita el botón Ingresar.
 * Con storageState hay un único login por corrida.
 */
setup('autenticar una sola vez', async ({ page }) => {
  const login = new LoginPage(page);
  await login.abrir();
  await login.autenticarConCredencialesDeEntorno();

  await expect(page.locator('#toolbar_nav_menu_ppal')).toBeVisible({ timeout: 45_000 });

  fs.mkdirSync(path.dirname(ARCHIVO_SESION), { recursive: true });
  await page.context().storageState({ path: ARCHIVO_SESION });

  // storageState NO incluye sessionStorage, y este portal guarda ahí el token de sesión
  // (clave "loginRequest<uuid>"). Sin esto, la sesión restaurada rebota al login.
  //
  // El token se escribe unos instantes DESPUÉS de que la barra del portal ya es visible, así
  // que esperar solo por la barra captura un sessionStorage incompleto. Se espera por la clave.
  await page.waitForFunction(
    () => Object.keys(window.sessionStorage).some((k) => k.startsWith('loginRequest')),
    undefined,
    { timeout: 45_000 },
  );
  const sesionDeNavegador = await page.evaluate(() => JSON.stringify(window.sessionStorage));
  fs.writeFileSync(ARCHIVO_SESSION_STORAGE, sesionDeNavegador, 'utf-8');
});
