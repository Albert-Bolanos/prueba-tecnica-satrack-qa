import { Given, When, Then, expect } from '../fixtures/index';
import { nombreDeGrupo } from '../utils/datos';

/** Nombres reales generados en la corrida, indexados por el nombre lógico del .feature. */
const nombresReales = new Map<string, string>();

Given('que el administrador ha iniciado sesión en el portal', async ({ page }) => {
  // La sesión ya viene del proyecto "setup" vía storageState; aquí solo se confirma que
  // efectivamente está activa antes de operar.
  await page.goto('https://testwebportal.satrack.com/main');
  await page.locator('#toolbar_nav_menu_ppal').waitFor({ state: 'visible', timeout: 45_000 });
});

Given('que el administrador está en el formulario de creación de grupo', async ({ groupsPage }) => {
  await groupsPage.abrirFormularioDeCreacion();
});

When(
  'crea el grupo {string} con {int} vehículos desde la posición {int}',
  async ({ groupsPage, datosCreados }, logico: string, cantidad: number, desde: number) => {
    const real = nombreDeGrupo(logico);
    nombresReales.set(logico, real);
    await groupsPage.escribirNombre(real);
    await groupsPage.seleccionarVehiculos(desde, cantidad);
    await groupsPage.guardar();
    datosCreados.push(real);
  },
);

When(
  'selecciona {int} vehículos desde la posición {int} sin indicar nombre',
  async ({ groupsPage }, cantidad: number, desde: number) => {
    await groupsPage.seleccionarVehiculos(desde, cantidad);
  },
);

When('indica un nombre de grupo pero no selecciona ningún vehículo', async ({ groupsPage }) => {
  await groupsPage.escribirNombre(nombreDeGrupo('SIN_VEHICULOS'));
});

Then('el grupo {string} aparece en el listado de grupos', async ({ groupsPage }, logico: string) => {
  const real = nombresReales.get(logico);
  expect(real, `No se registró el nombre real para ${logico}`).toBeTruthy();
  await groupsPage.esperarGrupoEnListado(real!);
});

Then('el portal no permite guardar el grupo', async ({ groupsPage }) => {
  expect(await groupsPage.puedeGuardar()).toBe(false);
});
