# language: es
Característica: Administración de grupos de vehículos

  Antecedentes:
    Dado que el administrador ha iniciado sesión en el portal

  @CP-01
  Esquema del escenario: HU-04 - Crear un grupo con siete placas
    Dado que el administrador está en el formulario de creación de grupo
    Cuando crea el grupo "<nombre_grupo>" con 7 vehículos desde la posición <desde>
    Entonces el grupo "<nombre_grupo>" aparece en el listado de grupos

    Ejemplos:
      | nombre_grupo | desde |
      | GRUPO_A      | 0     |
      | GRUPO_B      | 7     |
