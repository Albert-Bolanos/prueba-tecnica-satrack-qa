import { Given, When, Then, expect } from '../fixtures/index';
import { credencialesUsuarioHijo, placasEsperadas } from '../utils/estado';

Given('que existe un usuario hijo con dos grupos de vehículos asignados', async () => {
  // Lo crea el escenario del punto 5, que corre antes dentro de la misma ejecución.
  // Si no existe, credencialesUsuarioHijo() falla con un mensaje explícito.
  credencialesUsuarioHijo();
  expect(placasEsperadas().length).toBe(14);
});

When('el usuario hijo inicia sesión en el portal', async ({ loginPage, fleetPanelPage }) => {
  const { usuario, clave } = credencialesUsuarioHijo();
  await loginPage.abrir();
  await loginPage.autenticar(usuario, clave);
  await fleetPanelPage.esperarPanelCargado();
});

Then(
  'solo se presentan los vehículos de los grupos que le fueron asignados',
  async ({ fleetPanelPage }) => {
    const esperadas = placasEsperadas();
    await fleetPanelPage.esperarCantidadDeVehiculos(esperadas.length);
    const visibles = await fleetPanelPage.placasVisibles();
    expect(visibles.slice().sort()).toEqual(esperadas.slice().sort());
  },
);

Then('el contador refleja esa misma cantidad de vehículos', async ({ fleetPanelPage }) => {
  expect(await fleetPanelPage.cantidadDeVehiculos()).toBe(placasEsperadas().length);
});
