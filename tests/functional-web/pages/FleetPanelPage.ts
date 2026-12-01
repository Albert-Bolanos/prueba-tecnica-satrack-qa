import { Page, expect } from '@playwright/test';

/**
 * Panel lateral izquierdo de vehículos (pantalla principal del portal).
 *
 * Es la vista que usa el punto 6: un usuario hijo solo debe ver los vehículos de los grupos
 * que le fueron asignados, y el panel permite filtrarlos por grupo.
 */
export class FleetPanelPage {
  constructor(private readonly page: Page) {}

  async esperarPanelCargado(): Promise<void> {
    await this.page.locator('#vehicleCount').waitFor({ state: 'visible', timeout: 60_000 });
  }

  /** Texto literal del contador, por ejemplo "14 vehículos". */
  async textoContador(): Promise<string> {
    return (await this.page.locator('#vehicleCount').innerText()).trim();
  }

  async cantidadDeVehiculos(): Promise<number> {
    const texto = await this.textoContador();
    const numero = texto.match(/(\d+)/);
    return numero ? Number(numero[1]) : 0;
  }

  /**
   * Placas visibles en el panel. Cada fila expone su placa en el id
   * (`div_row_vehicle_<PLACA>`), lo que permite leerlas sin depender del texto renderizado.
   */
  async placasVisibles(): Promise<string[]> {
    await this.esperarPanelCargado();
    return this.page.evaluate(() =>
      Array.from(document.querySelectorAll('[id^="div_row_vehicle_"]')).map((el) =>
        el.id.replace('div_row_vehicle_', ''),
      ),
    );
  }

  async esperarCantidadDeVehiculos(esperada: number): Promise<void> {
    await this.esperarPanelCargado();
    await expect
      .poll(async () => this.cantidadDeVehiculos(), { timeout: 60_000 })
      .toBe(esperada);
  }
}
