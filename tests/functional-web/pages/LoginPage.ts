import { Page, expect } from '@playwright/test';

/**
 * Login del portal Satrack.
 *
 * Ojo con los dominios: el formulario vive en testloginwebportal.satrack.com y, al autenticar,
 * la plataforma redirige a testwebportal.satrack.com. Son hosts distintos, así que no se puede
 * esperar por una ruta relativa al baseURL.
 */
export class LoginPage {
  private readonly usuario = '#txt_login_username';
  private readonly password = '#txt_login_password';
  private readonly ingresar = '#btn_login_login';
  private readonly formulario = '#frm_login';

  constructor(private readonly page: Page) {}

  async abrir(): Promise<void> {
    await this.page.goto(process.env.LOGIN_URL ?? 'https://testloginwebportal.satrack.com/login');
    await expect(this.page.locator(this.formulario)).toBeVisible();
  }

  async autenticar(usuario: string, clave: string): Promise<void> {
    await this.page.locator(this.usuario).fill(usuario);
    await this.page.locator(this.password).fill(clave);
    await this.page.locator(this.ingresar).click();
    // El portal es single-spa: la redirección al host es necesaria pero NO suficiente.
    // Si se navega apenas cambia la URL, la sesión todavía no está establecida y el guard
    // devuelve al login. Se espera a que la barra de navegación esté montada.
    await this.page.waitForURL(/testwebportal\.satrack\.com/, { timeout: 45_000 });
    await this.page.locator('#toolbar_nav_menu_ppal').waitFor({ state: 'visible', timeout: 45_000 });
  }

  async autenticarConCredencialesDeEntorno(): Promise<void> {
    const usuario = process.env.SATRACK_USER;
    const clave = process.env.SATRACK_PASSWORD;
    if (!usuario || !clave) {
      throw new Error('Faltan SATRACK_USER o SATRACK_PASSWORD en el .env');
    }
    await this.autenticar(usuario, clave);
  }
}
