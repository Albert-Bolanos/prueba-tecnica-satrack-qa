import { test } from '@playwright/test';
import { UsersPage } from '../pages/UsersPage';
import * as fs from 'fs';
import * as path from 'path';

const ARCHIVO_SESSION_STORAGE = path.join(__dirname, '..', 'tests-auth', 'session-storage.json');

/**
 * El token del portal vive en sessionStorage, que storageState no guarda. La suite lo reinyecta
 * desde sus fixtures; este spec es nativo de Playwright, así que lo hace por su cuenta.
 */
test.beforeEach(async ({ context }) => {
  if (!fs.existsSync(ARCHIVO_SESSION_STORAGE)) return;
  const datos = fs.readFileSync(ARCHIVO_SESSION_STORAGE, 'utf-8');
  await context.addInitScript((json: string) => {
    try {
      for (const [clave, valor] of Object.entries(JSON.parse(json) as Record<string, string>)) {
        window.sessionStorage.setItem(clave, valor);
      }
    } catch {
      // Un JSON corrupto se manifestará como un rebote al login, con error explícito.
    }
  }, datos);
});

/**
 * Tarea de mantenimiento, NO es un caso de prueba.
 *
 * Elimina los usuarios de prueba que hayan quedado en la cuenta de corridas anteriores,
 * identificados por el prefijo de datos de prueba. Se ejecuta bajo demanda:
 *
 *   npm run limpiar
 *
 * La suite normal ya limpia lo que crea (escenario @CP-16); esto existe para barrer residuos
 * históricos o los que deje una corrida interrumpida a medias.
 */
test('eliminar usuarios de prueba residuales', async ({ page }) => {
  test.setTimeout(10 * 60_000);

  const prefijo = (process.env.TEST_DATA_PREFIX ?? 'QA').toLowerCase();
  const usersPage = new UsersPage(page);

  for (let vuelta = 1; vuelta <= 30; vuelta++) {
    await page.goto('https://testwebportal.satrack.com/settingsuser');
    // El portal deja a veces los microfrontends a medio montar: se recarga una vez si no aparece.
    const listado = page.locator('#divUserManager');
    const montado = await listado
      .waitFor({ state: 'visible', timeout: 30_000 })
      .then(() => true)
      .catch(() => false);
    if (!montado) {
      await page.reload();
      await listado.waitFor({ state: 'visible', timeout: 60_000 });
    }
    await page.waitForTimeout(3_000); // el listado carga por XHR tras montar el contenedor

    const pendientes = await page.evaluate((pre) => {
      const filas = Array.from(document.querySelectorAll('#tbl_users_list tr'));
      return filas
        .map((f) => (f.textContent || '').trim().split(/\s+/)[0])
        .filter((n) => n && n.toLowerCase().startsWith(`${pre}_`));
    }, prefijo);

    if (pendientes.length === 0) {
      console.log(`[limpieza] No quedan usuarios con prefijo "${prefijo}_".`);
      return;
    }

    console.log(`[limpieza] Pendientes: ${pendientes.length}. Eliminando ${pendientes[0]}…`);
    const borrado = await usersPage.eliminarUsuario(pendientes[0]);
    if (!borrado) {
      console.log(`[limpieza] No se pudo eliminar ${pendientes[0]}; se detiene.`);
      return;
    }
  }
});
