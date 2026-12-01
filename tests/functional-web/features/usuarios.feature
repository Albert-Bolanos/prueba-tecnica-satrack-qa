# language: es
Característica: Administración de usuarios hijos

  Antecedentes:
    Dado que el administrador ha iniciado sesión en el portal

  @CP-05
  Escenario: HU-05 - Crear un usuario hijo con dos grupos asignados
    Dado que existen dos grupos de vehículos creados previamente
    Cuando el administrador crea un usuario hijo y le asigna esos dos grupos
    Entonces el usuario hijo aparece en el listado de usuarios
