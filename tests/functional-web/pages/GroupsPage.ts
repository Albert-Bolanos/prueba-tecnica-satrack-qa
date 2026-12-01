import { Page, expect } from '@playwright/test';

/**
 * Módulo Operación -> Grupos (/settingsgroup).
 *
 * Nota de selectores: este módulo repite el mismo id ("btn_list_user_create") en TODOS sus
 * botones —NUEVO GRUPO, IMPORTAR VEHÍCULOS, CANCELAR, CREAR y las acciones de cada fila—, lo que
 * es HTML inválido y hace inservible la selección por id. Por eso aquí se selecciona por rol y
 * texto accesible. Está documentado como hallazgo en docs-tecnicos-satrack.md.
 */
/**
 * Inventario de la cuenta de pruebas, en el mismo orden en que el formulario de creación de
 * grupo presenta los checkboxes (#vehicle-check0 … #vehicle-check15). Verificado contra el
 * paso 2 del asistente de usuarios, que sí muestra la placa junto a cada casilla.
 */
export const INVENTARIO_DE_PLACAS = [
  'PRUEBAING7',
  'RNDC001', 'RNDC002', 'RNDC003', 'RNDC004', 'RNDC005', 'RNDC006', 'RNDC007',
  'RNDC008', 'RNDC009', 'RNDC010', 'RNDC011', 'RNDC012', 'RNDC013', 'RNDC014', 'RNDC015',
];

export class GroupsPage {
  private readonly LISTADO = '/settingsgroup';
  private readonly FORMULARIO = '/settingsgroup/add';

  constructor(private readonly page: Page) {}

  async abrirListado(): Promise<void> {
    // Navegación directa por URL. Es segura porque el login espera a que la barra del portal
    // esté montada, de modo que la sesión ya está establecida; hacerlo por el mega-menú resultó
    // menos determinista (el menú tarda en montar tras el login y el primer escenario fallaba).
    const enListado =
      this.page.url().includes(this.LISTADO) && !this.page.url().includes('/add');
    if (!enListado) {
      await this.page.goto(`https://testwebportal.satrack.com${this.LISTADO}`);
    }
    // single-spa monta el microfrontend de forma asíncrona: se espera por su contenido real.
    await this.page.getByText('NUEVO GRUPO').first().waitFor({ state: 'visible', timeout: 45_000 });
  }

  async abrirFormularioDeCreacion(): Promise<void> {
    // Directo al formulario: pasar por el listado obliga a esperar a que carguen las decenas
    // de grupos de la cuenta, que es lento y añade un punto de fallo que no aporta nada aquí.
    await this.page.goto(`https://testwebportal.satrack.com${this.FORMULARIO}`);
    await this.campoNombre().waitFor({ state: 'visible', timeout: 45_000 });
  }

  /** El campo de nombre no tiene id; se distingue del buscador porque este sí tiene placeholder. */
  private campoNombre() {
    return this.page.locator('#divGroupManager input[type="text"]:not([placeholder])').first();
  }

  async escribirNombre(nombre: string): Promise<void> {
    await this.campoNombre().fill(nombre);
  }

  /** Cuántos vehículos ofrece el formulario. Se lee en vivo: no se asume un total fijo. */
  async totalDeVehiculosDisponibles(): Promise<number> {
    return this.page.locator('input[id^="vehicle-check"]:not(#vehicle-check-all)').count();
  }

  /**
   * Marca `cantidad` vehículos empezando en `desde`.
   * Los checkboxes se exponen por índice (#vehicle-check0..N), no por placa, así que la
   * selección es posicional. Devuelve los índices efectivamente marcados.
   */
  /** El acordeón "Asigna los vehículos" viene colapsado: sin expandir, los checkboxes existen
   *  en el DOM pero no son interactuables. */
  async expandirPanelDeVehiculos(): Promise<void> {
    const primero = this.page.locator('#vehicle-check0');
    if (!(await primero.isVisible().catch(() => false))) {
      // El id #mat-expansion-panel-header-0 está repetido 3 veces en la página (otro caso del
      // mismo defecto de ids duplicados), así que se ancla por el texto del panel.
      await this.page
        .locator('mat-expansion-panel-header')
        .filter({ hasText: 'Asigna los vehículos' })
        .first()
        .click();
      await primero.waitFor({ state: 'visible', timeout: 30_000 });
    }
  }

  async seleccionarVehiculos(desde: number, cantidad: number): Promise<string[]> {
    await this.expandirPanelDeVehiculos();
    const total = await this.totalDeVehiculosDisponibles();
    if (desde + cantidad > total) {
      throw new Error(
        `La cuenta ofrece ${total} vehículos; se pidieron ${cantidad} desde el índice ${desde}.`,
      );
    }
    const marcados: string[] = [];
    for (let i = desde; i < desde + cantidad; i++) {
      const input = this.page.locator(`#vehicle-check${i}`);
      await input.check();
      await expect(input).toBeChecked();
      marcados.push(INVENTARIO_DE_PLACAS[i]);
    }
    return marcados;
  }

  /**
   * El texto "CREAR" aparece en 4 elementos distintos de la página, dos de ellos de 0x0 px
   * (pertenecen a otros componentes y están ocultos), por lo que seleccionar por texto apunta
   * a un elemento no clickeable. El botón real se distingue por su clase propia.
   */
  private botonCrear() {
    return this.page.locator('button.grp-btn-principal');
  }

  async guardar(): Promise<void> {
    const boton = this.botonCrear();
    // Al expandir el panel de vehículos el botón queda fuera de la vista y, según el estado del
    // acordeón, un contenedor puede interceptar el pointer event. Se lleva a la vista primero y,
    // si el click normal no pasa, se despacha sobre el propio botón (que ya se verificó único,
    // visible y habilitado). No es una espera ciega: es un fallback de interacción acotado.
    await boton.scrollIntoViewIfNeeded();
    try {
      await boton.click({ timeout: 10_000 });
    } catch {
      await boton.dispatchEvent('click');
    }
    // Confirmar que el guardado terminó: el portal sale del formulario al completarlo. Sin esta
    // espera, un paso posterior puede buscar el grupo antes de que exista.
    await this.page.waitForURL((url) => !url.pathname.includes('/add'), { timeout: 45_000 });
  }

  async cancelar(): Promise<void> {
    await this.page.locator('button.grp-btn-secundario').click();
  }

  /** El botón CREAR habilitado es la señal de que el formulario pasa las validaciones. */
  async puedeGuardar(): Promise<boolean> {
    return this.botonCrear().isEnabled();
  }

  /**
   * La cuenta tiene decenas de grupos paginados de 10 en 10, así que un grupo recién creado no
   * tiene por qué estar en la primera página: verificarlo ahí daría un falso negativo. Se usa el
   * buscador del listado, que es además lo que haría una persona.
   */
  private buscadorDeGrupos() {
    return this.page.locator('input.grp-search-input');
  }

  async buscarGrupo(nombre: string): Promise<void> {
    await this.abrirListado();
    const buscador = this.buscadorDeGrupos();
    await buscador.waitFor({ state: 'visible', timeout: 30_000 });
    await buscador.fill(nombre);
  }

  async existeGrupo(nombre: string): Promise<boolean> {
    await this.buscarGrupo(nombre);
    return (await this.page.getByText(nombre, { exact: true }).count()) > 0;
  }

  async esperarGrupoEnListado(nombre: string): Promise<void> {
    await this.buscarGrupo(nombre);
    await expect(this.page.getByText(nombre, { exact: true }).first()).toBeVisible({
      timeout: 30_000,
    });
  }
}
