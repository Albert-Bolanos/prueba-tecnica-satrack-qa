import { Given, When, Then, expect } from '../fixtures/index';

Given('que el administrador abre la página de ingreso', async ({ loginPage }) => {
  await loginPage.abrir();
});

When('se autentica con sus credenciales', async ({ loginPage }) => {
  await loginPage.autenticarConCredencialesDeEntorno();
});

Then('accede al portal', async ({ page }) => {
  await expect(page).toHaveURL(/testwebportal\.satrack\.com/);
});
