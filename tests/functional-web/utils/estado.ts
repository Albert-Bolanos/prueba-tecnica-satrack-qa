/**
 * Estado compartido dentro de una corrida. El reto 5 exige asignar al usuario "los 2 grupos
 * creados anteriormente", así que el escenario de usuarios necesita saber qué nombres reales
 * (con sufijo de corrida) generó el paso de creación de grupos.
 */
const gruposDeLaCorrida: string[] = [];

export function registrarGrupo(nombre: string): void {
  gruposDeLaCorrida.push(nombre);
}

export function gruposCreados(): string[] {
  return [...gruposDeLaCorrida];
}

/** Credenciales del usuario hijo creado en la corrida, para el escenario del punto 6. */
let usuarioHijo: { usuario: string; clave: string } | null = null;

export function registrarUsuarioHijo(usuario: string, clave: string): void {
  usuarioHijo = { usuario, clave };
}

export function credencialesUsuarioHijo(): { usuario: string; clave: string } {
  if (!usuarioHijo) {
    throw new Error('No se registró el usuario hijo: el escenario que lo crea debe correr antes.');
  }
  return usuarioHijo;
}

/** Placas que quedaron asignadas al usuario hijo a través de sus grupos. */
const placasAsignadas: string[] = [];

export function registrarPlacas(placas: string[]): void {
  placasAsignadas.push(...placas);
}

export function placasEsperadas(): string[] {
  return [...placasAsignadas];
}
