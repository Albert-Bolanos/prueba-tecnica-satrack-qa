import { Page, expect } from '@playwright/test';

/**
 * Módulo Cuenta -> Usuarios (/settingsuser).
 *
 * La creación es un wizard de 3 pasos:
 *   1. Información  2. Asignar vehículos y/o grupos  3. Horarios y fechas
 *
 * Dos comportamientos del portal que condicionan la automatización y no son evidentes:
 *  - Un snackbar ("Para una experiencia más segura, registra tus datos de contacto") se monta
 *    sobre el overlay e intercepta los clics del formulario hasta que se cierra.
 *  - El rol "Personalizado" abre una ventana de permisos; mientras no se cierre, el botón
 *    SIGUIENTE permanece deshabilitado con el error "Debes seleccionar al menos un permiso".
 */
export class UsersPage {
  private readonly BASE = 'https://testwebportal.satrack.com';

  constructor(private readonly page: Page) {}

  async abrirFormularioDeCreacion(): Promise<void> {
    await this.page.goto(`${this.BASE}/settingsuser/create/step1`);
    await this.page.locator('#txt_usermanager_username input').waitFor({
      state: 'visible',
      timeout: 45_000,
    });
  }

  /**
   * El snackbar "registra tus datos de contacto" se monta sobre el overlay y tapa el formulario.
   *
   * Importante: NO vale cerrar cualquier elemento con clase "close" del overlay — el overlay
   * también contiene un botón "Cancelar" del propio formulario, y pulsarlo descarta el usuario
   * en vez de cerrar el aviso. Se localiza el snackbar por su texto y se cierra solo ese.
   */
  async cerrarAvisosSuperpuestos(): Promise<void> {
    // El snackbar "registra tus datos de contacto" se monta sobre el overlay y tapa el
    // formulario. Se cierra por su ícono "close", excluyendo explícitamente cualquier control
    // cuyo texto sea Cancelar: ese pertenece al formulario y descartaría el usuario.
    const cerrar = this.page
      .locator('.cdk-overlay-container [class*="close"]')
      .filter({ hasNotText: /cancelar/i })
      .first();
    if (await cerrar.isVisible().catch(() => false)) {
      await cerrar.click({ timeout: 5_000 }).catch(() => undefined);
    }
  }

  async diligenciarInformacion(usuario: string, email: string, clave: string): Promise<void> {
    await this.page.locator('#txt_usermanager_username input').fill(usuario);
    await this.page.locator('#txt_usermanager_email input').fill(email);
    await this.page.locator('#txt_usermanager_create_password input').fill(clave);
    await this.cerrarAvisosSuperpuestos();
    await this.seleccionarRolConPermisos();
  }

  /**
   * El rol "Personalizado" abre una ventana de permisos. No basta con cerrarla: hay que marcar
   * al menos un permiso y GUARDAR, o el formulario queda inválido con el error
   * "Debes seleccionar al menos un permiso en la ventana de permisos".
   *
   * Los botones CANCELAR y GUARDAR de esa ventana comparten el id
   * #btn_usermanager_customroleslist_save, así que se distinguen por su atributo label.
   */
  async seleccionarRolConPermisos(): Promise<void> {
    await this.page.locator('#btn_usermanager_custom').click();

    const raiz = this.page.locator('#chk_usermanager_customroleslist_root');
    await raiz.waitFor({ state: 'visible', timeout: 20_000 });
    await raiz.click();

    await this.page
      .locator('.cdk-overlay-container st-button[label="GUARDAR"]')
      .first()
      .click();
    await raiz.waitFor({ state: 'hidden', timeout: 20_000 });
    await this.cerrarAvisosSuperpuestos();
  }

  async irAPasoDeAsignacion(): Promise<void> {
    const siguiente = this.page.locator('#btn_usermanager_nextsteptovehicles');
    // st-button expone su estado como atributo, no como propiedad del DOM.
    await expect
      .poll(async () => siguiente.evaluate((el) => el.hasAttribute('disabled')), {
        timeout: 20_000,
      })
      .toBe(false);
    await siguiente.click();
    await this.page.waitForURL(/create\/step2/, { timeout: 30_000 });
  }

  /** Cambia la vista del paso 2 de "Vehículos" a "Grupos". */
  async verGrupos(): Promise<void> {
    await this.page.locator('#rbt_usermanager_vehiclesform_groups').click();
    await this.page.locator('#st-search-groups').waitFor({ state: 'visible', timeout: 20_000 });
  }

  /**
   * Marca un grupo por su nombre. La cuenta tiene decenas de grupos, así que se filtra con el
   * buscador en vez de recorrer la lista: tras filtrar, el grupo buscado queda en la posición 0.
   */
  async asignarGrupo(nombre: string): Promise<void> {
    const buscador = this.page.locator('#fld_input_sfld_fld_input_st-search-groups');
    await buscador.fill(nombre);
    const primero = this.page.locator('#chk_usermanager_vehiclesform_group_0');
    await expect(primero).toContainText(nombre, { timeout: 20_000 });
    await primero.click();
  }

  async irAPasoDeHorarios(): Promise<void> {
    // El snackbar reaparece entre pasos y vuelve a interceptar los clics.
    await this.cerrarAvisosSuperpuestos();
    await this.page.locator('#btn_usermanager_vehiclesform_nexttohours').click();
    await this.page.waitForURL(/create\/step3/, { timeout: 30_000 });
  }

  /**
   * Guarda el usuario y ESPERA la respuesta del backend antes de devolver el control.
   *
   * Sin esta espera, cualquier navegación posterior aborta la petición en vuelo y el usuario
   * nunca llega a crearse: el POST a /api/v1/Users queda cancelado (status -1 en el trace de red)
   * aunque el clic se haya ejecutado sin error. Este fue un falso negativo real de esta suite.
   */
  async guardar(): Promise<void> {
    await this.cerrarAvisosSuperpuestos();

    const creacion = this.page.waitForResponse(
      (r) => r.url().includes('/api/v1/Users') && r.request().method() === 'POST',
      { timeout: 60_000 },
    );
    await this.page.locator('#btn_usermanager_schedule_saveuser').click();

    const respuesta = await creacion;
    if (!respuesta.ok()) {
      throw new Error(
        `La creación del usuario respondió ${respuesta.status()} desde ${respuesta.url()}`,
      );
    }
  }

  /**
   * El portal normaliza el nombre de usuario a minúsculas al guardarlo (se envía "QA_HIJO_x" y
   * el listado muestra "qa_hijo_x"), por eso la comparación es insensible a mayúsculas.
   */
  async esperarUsuarioEnListado(usuario: string): Promise<void> {
    // Tras GUARDAR el portal no siempre redirige solo al listado, así que se navega de forma
    // explícita: la verificación debe mirar el listado real, no depender de la redirección.
    await this.page.goto(`${this.BASE}/settingsuser`);
    const listado = this.page.locator('#divUserManager');
    await expect(listado).toContainText(new RegExp(usuario, 'i'), { timeout: 45_000 });
  }

  /** Cantidad de vehículos que el listado reporta para el usuario (suma de sus grupos). */
  async vehiculosAsignados(usuario: string): Promise<number> {
    const fila = this.page.locator('#tbl_users_list tr', { hasText: new RegExp(usuario, 'i') });
    const texto = await fila.innerText();
    const numero = texto.match(/\b(\d+)\b/);
    return numero ? Number(numero[1]) : 0;
  }

  /**
   * Elimina un usuario hijo por su nombre.
   *
   * El listado expone un menú de acciones por fila (`btn_usermanager_list_menuitem_<n>`) con las
   * opciones Editar y Eliminar (`btn_usermanager_list_menudelete_<n>`). El índice `n` es
   * posicional, así que primero se localiza la fila del usuario para saber qué menú abrir.
   *
   * Devuelve true si el usuario quedó eliminado, false si no se encontró.
   */
  async eliminarUsuario(usuario: string): Promise<boolean> {
    await this.page.goto(`${this.BASE}/settingsuser`);
    const listado = this.page.locator('#divUserManager');
    await listado.waitFor({ state: 'visible', timeout: 45_000 });

    // Se localiza la FILA del usuario y se abre su propio menú, en vez de calcular un índice
    // posicional: el listado incluye una fila de encabezado y el id del menú es 1-based, un
    // desfase que llevaba a borrar el usuario equivocado.
    // El listado carga por XHR: contar filas apenas aparece el contenedor devuelve 0 aunque el
    // usuario exista. Se espera a que su nombre esté presente antes de localizar la fila.
    const presente = await expect(listado)
      .toContainText(new RegExp(usuario, 'i'), { timeout: 45_000 })
      .then(() => true)
      .catch(() => false);
    if (!presente) return false;

    const fila = this.page
      .locator('#tbl_users_list tr')
      .filter({ hasText: new RegExp(usuario, 'i') });

    if ((await fila.count()) === 0) return false;

    await fila.first().locator('button[id^="btn_usermanager_list_menuitem_"]').click();

    const borrado = this.page.waitForResponse(
      (r) => r.url().includes('/api/v1/Users') && r.request().method() === 'DELETE',
      { timeout: 45_000 },
    );
    // Dentro del menú abierto, la opción se identifica por su texto.
    await this.page.locator('.cdk-overlay-container').getByText('Eliminar', { exact: true })
      .first()
      .click();
    await this.confirmarDialogo();

    const respuesta = await borrado;
    if (!respuesta.ok()) {
      throw new Error(`El borrado respondió ${respuesta.status()} desde ${respuesta.url()}`);
    }

    // El listado no se refresca solo tras el borrado: se recarga antes de verificar.
    await this.page.goto(`${this.BASE}/settingsuser`);
    await listado.waitFor({ state: 'visible', timeout: 45_000 });
    await expect(listado).not.toContainText(new RegExp(usuario, 'i'), { timeout: 30_000 });
    return true;
  }

  private async confirmarDialogo(): Promise<void> {
    const confirmar = this.page
      .locator('.cdk-overlay-container')
      .getByText(/^(ELIMINAR|ACEPTAR|CONFIRMAR|SÍ|SI)$/i)
      .first();
    if (await confirmar.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await confirmar.click().catch(() => undefined);
    }
  }
}
