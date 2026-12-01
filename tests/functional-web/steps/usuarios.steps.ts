import { Given, When, Then } from '../fixtures/index';
import { nombreDeGrupo, sufijoDeCorrida } from '../utils/datos';
import { registrarGrupo, gruposCreados, registrarUsuarioHijo, registrarPlacas } from '../utils/estado';

/** Nombre del usuario creado en el escenario, para poder verificarlo al final. */
let usuarioCreado = '';

Given('que existen dos grupos de vehículos creados previamente', async ({ groupsPage }) => {
  // El reto 5 depende del reto 4: si no hay grupos de esta corrida, se crean aquí para que el
  // escenario sea autónomo y pueda ejecutarse n veces sin depender de datos preexistentes.
  if (gruposCreados().length >= 2) return;

  for (const [indice, base] of [['0', 'GRUPO_A'], ['7', 'GRUPO_B']] as const) {
    const nombre = nombreDeGrupo(base);
    await groupsPage.abrirFormularioDeCreacion();
    await groupsPage.escribirNombre(nombre);
    const placas = await groupsPage.seleccionarVehiculos(Number(indice), 7);
    await groupsPage.guardar();
    registrarGrupo(nombre);
    registrarPlacas(placas);
  }
});

When('el administrador crea un usuario hijo y le asigna esos dos grupos', async ({ usersPage, datosCreados }) => {
  usuarioCreado = `QA_HIJO_${sufijoDeCorrida()}`;
  const clave = 'Qa2025$test';

  await usersPage.abrirFormularioDeCreacion();
  await usersPage.diligenciarInformacion(
    usuarioCreado,
    `${usuarioCreado.toLowerCase()}@satrack-test.com`,
    clave,
  );
  await usersPage.irAPasoDeAsignacion();

  await usersPage.verGrupos();
  for (const grupo of gruposCreados().slice(0, 2)) {
    await usersPage.asignarGrupo(grupo);
  }

  await usersPage.irAPasoDeHorarios();
  await usersPage.guardar();
  datosCreados.push(usuarioCreado);
  // El portal normaliza el usuario a minúsculas: así es como habrá que autenticarse después.
  registrarUsuarioHijo(usuarioCreado.toLowerCase(), clave);
});

Then('el usuario hijo aparece en el listado de usuarios', async ({ usersPage }) => {
  await usersPage.esperarUsuarioEnListado(usuarioCreado);
});
