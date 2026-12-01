/**
 * Genera un sufijo único por corrida para que los datos de prueba no colisionen entre
 * ejecuciones. La prueba exige poder correr n veces sin generar datos basura; mientras el
 * borrado automático no esté confirmado, el sufijo evita al menos el fallo por duplicado.
 */
export function sufijoDeCorrida(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function nombreDeGrupo(base: string): string {
  const prefijo = process.env.TEST_DATA_PREFIX ?? 'QA';
  return `${prefijo}_${base}_${sufijoDeCorrida()}`;
}
