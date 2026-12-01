# language: es
Característica: Visibilidad de vehículos del usuario hijo

  El usuario hijo solo debe ver los vehículos de los grupos que le fueron asignados,
  no toda la flota de la cuenta.

  @CP-12
  Escenario: HU-06 - El usuario hijo solo ve los vehículos de sus grupos
    Dado que existe un usuario hijo con dos grupos de vehículos asignados
    Cuando el usuario hijo inicia sesión en el portal
    Entonces solo se presentan los vehículos de los grupos que le fueron asignados
    Y el contador refleja esa misma cantidad de vehículos
