import { Given, When, Then, expect } from '../fixtures/index';
import { credencialesUsuarioHijo } from '../utils/estado';

let usuarioAEliminar = '';
let seElimino = false;

Given('que la corrida creó un usuario hijo', async () => {
  usuarioAEliminar = credencialesUsuarioHijo().usuario;
  expect(usuarioAEliminar).toBeTruthy();
});

When('el administrador lo elimina', async ({ usersPage }) => {
  // El borrado es idempotente: si el usuario ya no está (por ejemplo, porque una corrida
  // anterior se interrumpió a medias), no se considera un fallo.
  seElimino = await usersPage.eliminarUsuario(usuarioAEliminar);
});

Then('el usuario ya no aparece en el listado de usuarios', async ({ page }) => {
  expect(seElimino, `No se encontró el usuario ${usuarioAEliminar} para eliminar`).toBe(true);
  await expect(page.locator('#divUserManager')).not.toContainText(
    new RegExp(usuarioAEliminar, 'i'),
  );
});
