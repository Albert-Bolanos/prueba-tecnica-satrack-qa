# language: es
Característica: Gestión de grupos y usuarios en el portal Satrack

  Como administrador de una cuenta de rastreo
  quiero agrupar mis vehículos y delegar su visibilidad a un usuario hijo
  para que cada usuario vea únicamente la flota que le corresponde.

  Antecedentes:
    Dado que el administrador ha iniciado sesión en el portal

  @CP-01
  Esquema del escenario: HU-04 - Crear un grupo con siete placas
    Dado que el administrador está en el módulo de grupos
    Cuando crea el grupo "<nombre_grupo>" con las placas del bloque "<bloque_placas>"
    Entonces el grupo "<nombre_grupo>" aparece en el listado de grupos
    Y el grupo "<nombre_grupo>" contiene 7 placas

    Ejemplos:
      | nombre_grupo | bloque_placas |
      | GRUPO_QA_A   | primeras_7    |
      | GRUPO_QA_B   | siguientes_7  |

  @CP-02
  Escenario: HU-04 - Crear un grupo sin nombre
    Dado que el administrador está creando un grupo nuevo
    Cuando intenta guardarlo sin indicar un nombre
    Entonces el portal impide guardar el grupo

  @CP-03
  Escenario: HU-04 - Crear un grupo sin placas seleccionadas
    Dado que el administrador está creando un grupo nuevo
    Cuando intenta guardarlo con nombre pero sin seleccionar ninguna placa
    Entonces el portal impide guardar el grupo

  @CP-04
  Escenario: HU-04 - Crear un grupo con un nombre ya existente
    Dado que existe un grupo llamado "GRUPO_QA_A"
    Cuando el administrador intenta crear otro grupo con el nombre "GRUPO_QA_A"
    Entonces el portal impide guardar el grupo

  @CP-05
  Escenario: HU-05 - Crear un usuario hijo con dos grupos asignados
    Dado que existen los grupos "GRUPO_QA_A" y "GRUPO_QA_B"
    Cuando el administrador crea un usuario hijo y le asigna ambos grupos
    Entonces el usuario hijo aparece en el listado de usuarios
    Y el usuario hijo tiene asignados los grupos "GRUPO_QA_A" y "GRUPO_QA_B"

  @CP-06
  Escenario: HU-05 - Contraseña con un caracter menos que el mínimo
    Dado que el administrador está creando un usuario hijo
    Cuando indica una contraseña de 7 caracteres que cumple las demás reglas
    Entonces el portal no permite continuar al siguiente paso

  @CP-07
  Escenario: HU-05 - Contraseña en el mínimo exacto
    Dado que el administrador está creando un usuario hijo
    Cuando indica una contraseña de 8 caracteres que cumple las demás reglas
    Entonces el portal permite continuar al siguiente paso

  @CP-08
  Escenario: HU-05 - Contraseña en el máximo exacto
    Dado que el administrador está creando un usuario hijo
    Cuando indica una contraseña de 15 caracteres que cumple las demás reglas
    Entonces el portal permite continuar al siguiente paso

  @CP-09
  Escenario: HU-05 - Contraseña con un caracter más que el máximo
    Dado que el administrador está creando un usuario hijo
    Cuando indica una contraseña de 16 caracteres que cumple las demás reglas
    Entonces el portal no permite continuar al siguiente paso

  @CP-10
  Escenario: HU-05 - Contraseña sin caracter especial
    Dado que el administrador está creando un usuario hijo
    Cuando indica una contraseña de longitud válida pero sin caracter especial
    Entonces el portal no permite continuar al siguiente paso
    Y la regla de caracter especial se muestra como no cumplida

  @CP-11
  Escenario: HU-05 - Email con formato inválido
    Dado que el administrador está creando un usuario hijo
    Cuando indica un email con formato inválido
    Entonces el portal no permite continuar al siguiente paso

  @CP-12
  Escenario: HU-06 - El usuario hijo solo ve las placas de sus grupos
    Dado que existe un usuario hijo con los grupos "GRUPO_QA_A" y "GRUPO_QA_B" asignados
    Cuando el usuario hijo inicia sesión y filtra por el grupo "GRUPO_QA_A"
    Entonces solo se presentan las placas que pertenecen al grupo "GRUPO_QA_A"
    Y el contador de vehículos refleja esa misma cantidad

  @CP-13
  Escenario: HU-07 - Crear un grupo consumiendo la API directamente
    Dado que se cuenta con un token de sesión válido
    Cuando se solicita la creación de un grupo al endpoint de grupos
    Entonces la respuesta indica que el grupo fue creado
    Y el grupo aparece en el listado del portal

  @CP-14
  Escenario: HU-07 - Crear un grupo por API sin autenticación válida
    Dado que no se cuenta con un token de sesión válido
    Cuando se solicita la creación de un grupo al endpoint de grupos
    Entonces la respuesta indica que la petición no está autorizada
    Y el grupo no se crea

  @CP-15
  Escenario: HU-07 - Carga controlada sobre la creación de grupos
    Dado que se configura una carga de 2 usuarios concurrentes
    Cuando se ejecuta durante 15 segundos o hasta completar 15 iteraciones
    Entonces se muestra en consola el código de estado de cada solicitud
    Y ninguna solicitud responde con un error del servidor

  @CP-16
  Escenario: HU-05 - Limpieza de los datos creados durante la corrida
    Dado que la corrida creó grupos y un usuario hijo
    Cuando finaliza la ejecución de la suite
    Entonces el usuario hijo creado ya no existe en el portal
    Y los grupos creados ya no existen en el portal
