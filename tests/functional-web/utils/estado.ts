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
