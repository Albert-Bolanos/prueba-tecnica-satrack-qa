# Flujo funcional — Portal Satrack (testwebportal.satrack.com)

Explorado el 2026-12-01. **Exploración cortada por tiempo** (el usuario tenía una hora para
entregar), por lo que este documento es deliberadamente parcial: cubre navegación, estructura de
los módulos y las validaciones que alcanzaron a observarse, y declara explícitamente lo que no se
verificó. Nada aquí está inferido: lo no observado está en "Dudas / no verificado".

Alcance cubierto: Login, navegación principal, módulo Grupos (listado), módulo Usuarios
(formulario de creación, paso 1), panel lateral de vehículos.
Alcance NO cubierto: creación efectiva de un grupo, pasos 2 y 3 del wizard de usuario, borrado de
grupos y usuarios, y el filtrado por grupo del reto 6.

## Módulo: Login

**Flujo principal:**
1. El usuario abre `testloginwebportal.satrack.com/login`.
2. Ingresa usuario y contraseña (credencial provista por configuración) y confirma.
3. **Resultado observado:** la plataforma autentica y redirige a `testwebportal.satrack.com`,
   un dominio distinto al del login. La sesión se mantiene al navegar directamente por URL a las
   rutas internas del portal.

**Validaciones detectadas:** el formulario marca "Usuario *" y "Contraseña *" como obligatorios.
Ofrece "Recuperar usuario o contraseña".

**Dudas / no verificado:** no se disparó un intento con credenciales incorrectas, por lo que **no
se conoce el mensaje de error textual** ni si existe bloqueo por reintentos. Se evitó
deliberadamente para no arriesgar el bloqueo de la única cuenta de prueba disponible.

## Módulo: Operación → Grupos

**Cómo se llega:** menú "Operación" en la barra superior → opción "Grupos". También es alcanzable
directamente por `/settingsgroup/`.

**Flujo principal observado:**
1. El usuario abre el módulo y ve la pantalla "Administración de grupos" con el listado de grupos
   existentes, paginado (10 elementos por página por defecto).
2. Dispone de dos acciones principales: **"NUEVO GRUPO"** e **"IMPORTAR VEHÍCULOS"**.
3. Cada grupo del listado ofrece acciones por fila (íconos de edición/eliminación).

**Resultado esperado observado:** el listado carga con grupos ya existentes en la cuenta y un
paginador funcional.

**Dudas / no verificado (lo más relevante que falta):**
- **No se abrió el formulario de creación de grupo**, por lo que se desconocen sus campos, si el
  nombre tiene límite de longitud, cómo se seleccionan las placas (checkbox, drag, buscador) y si
  permite "seleccionar todos".
- **No se conoce el mensaje de éxito** al guardar un grupo.
- No se verificó si el nombre de grupo debe ser único ni qué ocurre al guardar sin placas.
- **No se confirmó que un grupo pueda eliminarse.** Los botones de acción por fila existen, pero no
  se ejecutó ninguno. Esto es crítico para la estrategia de limpieza de datos.
- No se verificó si una misma placa puede pertenecer a dos grupos simultáneamente.

## Módulo: Cuenta → Usuarios

**Cómo se llega:** ícono de cuenta/configuración en la parte superior derecha → "Usuarios".
La creación vive en `/settingsuser/create/step1`.

**Flujo principal observado:** la creación de un usuario hijo es un **wizard de 3 pasos**:
1. **Información** — datos del usuario.
2. **Asignar vehículos y/o grupos** — aquí se asignan los grupos (es el núcleo del reto 5).
3. **Horarios y fechas**.

**Campos del paso 1 observados:** usuario, email, prefijo telefónico (desplegable), teléfono,
contraseña, comentario (marcado "Opcional") y un perfil mostrado como "Personalizado".

**Validaciones detectadas (confirmadas en vivo):** la contraseña se valida **mientras se escribe**,
con cuatro reglas que la pantalla lista literalmente y marca en verde al cumplirse:
- De 8 a 15 caracteres
- Una mayúscula y una minúscula
- Un valor numérico
- Un caracter especial:($%&/*)

El botón "SIGUIENTE" permanece deshabilitado hasta que el formulario es válido, y se habilita
cuando las reglas se cumplen — comportamiento observado directamente.

Dos textos informativos aparecen asociados a email y teléfono: *"Este email tiene uso exclusivo
para funcionalidades de la plataforma, no es válido como contacto de emergencia de sus vehículos"*
y su equivalente para el número telefónico.

**Dudas / no verificado:**
- **No se completó la creación del usuario.** La exploración se cortó en el paso 2, así que no se
  conoce la mecánica real de asignación de grupos, ni el mensaje de éxito final.
- No se verificó si existe opción de **eliminar o inactivar** un usuario hijo. Es el dato que la
  estrategia de datos acordada (teardown por corrida) necesita para ser viable.
- No se verificó si un login eliminado puede reutilizarse.
- No se dispararon validaciones negativas (email inválido, usuario duplicado).

## Panel lateral de vehículos (base del reto 6)

**Observado:** el panel izquierdo muestra un buscador, un contador que indica **"16 Vehículos"**, y
un juego de pestañas de filtrado: Estado, Viajes, **Grupos**, Vehículos, Búsqueda de vehículo
avanzada, En Ruta, Manifiestos. La pestaña "Grupos" es el mecanismo de filtrado que pide el reto 6.

La lista de vehículos está **virtualizada** (renderiza solo lo visible). Cada fila expone un
identificador que incluye la placa, lo que permite asertar por placa concreta.

**Placa confirmada en la cuenta:** `PRUEBAING7` (la que menciona la HU en el reto 8).

**Dudas / no verificado:**
- **No se obtuvo el inventario completo de las 16 placas** — la virtualización exige hacer scroll
  por toda la lista y no hubo tiempo. Es un insumo necesario para armar los dos grupos de 7.
- No se aplicó un filtro por grupo, así que no se observó cómo cambia el contador ni el listado.

## Estado de los datos de prueba

Durante la exploración **no se creó ningún grupo ni ningún usuario**. El formulario de creación de
usuario quedó diligenciado en pantalla con el nombre `QA-EXPLORACION-TMP` pero **nunca se envió**,
y la sesión se abandonó navegando a otra ruta. **La cuenta queda sin datos residuales.**

## Calidad observada

Durante la navegación normal se registraron errores de consola (21 en el módulo de usuarios, 6 en
el de grupos). No se investigó su causa. Los defectos de implementación del DOM (ids duplicados,
ids semánticamente incorrectos, ausencia de `data-testid`) están documentados en
`docs-tecnicos-satrack.md`.
