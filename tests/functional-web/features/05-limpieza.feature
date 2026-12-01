# language: es
Característica: Limpieza de los datos creados durante la corrida

  La prueba exige poder ejecutar n veces sin generar datos basura. Este escenario cierra ese
  ciclo: elimina lo que la propia corrida creó y verifica que la cuenta queda como estaba.

  @CP-16
  Escenario: HU-05 - Eliminar el usuario hijo creado en la corrida
    Dado que la corrida creó un usuario hijo
    Cuando el administrador lo elimina
    Entonces el usuario ya no aparece en el listado de usuarios
