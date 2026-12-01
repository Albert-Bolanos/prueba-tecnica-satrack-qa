import { test as base, createBdd } from 'playwright-bdd';
import * as fs from 'fs';
import * as path from 'path';
import { LoginPage } from '../pages/LoginPage';
import { GroupsPage } from '../pages/GroupsPage';
import { UsersPage } from '../pages/UsersPage';
import { FleetPanelPage } from '../pages/FleetPanelPage';

type Fixtures = {
  loginPage: LoginPage;
  groupsPage: GroupsPage;
  usersPage: UsersPage;
  fleetPanelPage: FleetPanelPage;
  /** Nombres creados durante el escenario, para poder reportarlos o limpiarlos al cierre. */
  datosCreados: string[];
};

const ARCHIVO_SESSION_STORAGE = path.join(__dirname, '..', 'tests-auth', 'session-storage.json');

export const test = base.extend<Fixtures>({
  // El token de sesión de este portal vive en sessionStorage, que storageState no guarda:
  // se reinyecta en cada documento nuevo del contexto.
  context: async ({ context }, use) => {
    if (fs.existsSync(ARCHIVO_SESSION_STORAGE)) {
      const datos = fs.readFileSync(ARCHIVO_SESSION_STORAGE, 'utf-8');
      await context.addInitScript((json: string) => {
        try {
          for (const [clave, valor] of Object.entries(JSON.parse(json) as Record<string, string>)) {
            window.sessionStorage.setItem(clave, valor);
          }
        } catch {
          // Si el JSON viniera corrupto, el test fallará en el login con un error claro.
        }
      }, datos);
    }
    await use(context);
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  groupsPage: async ({ page }, use) => {
    await use(new GroupsPage(page));
  },
  usersPage: async ({ page }, use) => {
    await use(new UsersPage(page));
  },
  fleetPanelPage: async ({ page }, use) => {
    await use(new FleetPanelPage(page));
  },
  datosCreados: async ({}, use) => {
    const creados: string[] = [];
    await use(creados);
    if (creados.length > 0) {
      // El portal no expone (aún) un borrado verificado de grupos: se reporta lo que quedó
      // para que la limpieza sea rastreable en vez de silenciosa.
      console.log(`[teardown] Datos creados en esta corrida: ${creados.join(', ')}`);
    }
  },
});

export const expect = test.expect;
export const { Given, When, Then, Before, After } = createBdd(test);
