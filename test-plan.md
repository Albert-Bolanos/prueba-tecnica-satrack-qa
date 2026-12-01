# Test Plan: Gestión de grupos y usuarios (HU-04, HU-05, HU-06 & HU-07)

> **Trazabilidad de IDs:** la prueba técnica llega como un único documento con retos numerados.
> `HU-04` = numeral 4 (módulo de grupos), `HU-05` = numeral 5 (módulo de usuarios),
> `HU-06` = numeral 6 (login del usuario hijo y filtros), `HU-07` = numeral 7 (API y rendimiento).

## 1. Alcance de Pruebas

### 1.1 Contexto

El portal Satrack es una plataforma de rastreo vehicular. Una cuenta administradora agrupa sus
vehículos en **grupos** y crea **usuarios hijos** con visibilidad restringida a los grupos que se
les asignen. La prueba valida esa cadena completa: agrupar vehículos, delegar su visibilidad a un
usuario subordinado, y comprobar que ese usuario efectivamente ve solo lo asignado.

El front es una aplicación **single-spa** (microfrontends) sobre Angular Material con web
components propios, repartida en dos dominios: la autenticación ocurre en
`testloginwebportal.satrack.com` y el portal en `testwebportal.satrack.com`.

La exploración en vivo del 2026-12-01 fue **cortada por restricción de tiempo**, por lo que varias
reglas de negocio quedaron sin confirmar. Este plan las declara como riesgo en la sección 6 en
lugar de suponerlas.

### 1.2 Alcance

- Creación de dos grupos de siete placas cada uno, con placas **disjuntas** entre grupos.
- Validación de que ambos grupos quedan efectivamente creados y visibles en el listado.
- Creación de un usuario hijo y asignación de los dos grupos creados.
- Validación de las reglas de contraseña que el portal aplica en vivo al crear el usuario.
- Validación de que el usuario hijo, al autenticarse, ve mediante el filtro de grupos exactamente
  las placas que se le asignaron.
- Consumo directo del endpoint de creación de grupo y su comportamiento bajo carga controlada.
- Limpieza de los datos creados al cierre de cada corrida.

## 2. Estrategia de Pruebas

### 2.1 Niveles de prueba

| Nivel | En alcance | Qué cubre aquí |
|---|---|---|
| Unitario | No | No se dispone del código fuente del portal; es un producto de terceros sobre el que solo se tiene acceso de usuario |
| Integración / componente | No | Misma razón: sin acceso al código ni a los servicios internos, no hay superficie de integración que ejercitar aisladamente |
| End-to-end (API o UI) | Sí | Todo el plan. UI para los retos 4, 5 y 6; API directa para el reto 7 |

### 2.2 Tipos de prueba

| Tipo | En alcance | Razón |
|---|---|---|
| Funcional | Sí | Es el objeto central de la prueba: crear grupos, crear usuario hijo y verificar la visibilidad resultante |
| Datos / valores límite | Sí | La regla de contraseña del usuario hijo está documentada en pantalla y verificada en vivo: de 8 a 15 caracteres. Un rango explícito admite análisis de límites |
| Seguridad | No | El único ejercicio de seguridad de la prueba técnica es el reto 9 (XSS), que corre sobre un sitio externo ajeno a Satrack. No se evalúa la seguridad del portal Satrack en este plan |
| Performance / carga | Sí | El reto 7 lo exige explícitamente: 2 usuarios concurrentes, 15 segundos o 15 iteraciones, mostrando el status code de cada solicitud |
| Resiliencia | No | No hay forma de provocar timeouts, caídas del backend ni fallos de red a voluntad desde una cuenta de usuario del portal. Sin capacidad de provocar la condición, no hay prueba que diseñar |

### 2.3 Ambiente y datos de prueba

- **Ambiente:** ambiente de pruebas de Satrack — login en `testloginwebportal.satrack.com`, portal
  en `testwebportal.satrack.com`. Proviene de la HU y está confirmado en `config.yaml`
  (`ui_exploration_url`). **No es producción.**
- **Datos a sembrar:** ninguno previo. La cuenta de prueba ya tiene 16 vehículos registrados
  (contador "16 Vehículos" verificado en vivo), de los cuales el plan usa 14 en dos grupos
  disjuntos de 7. Los grupos y el usuario hijo los crea la propia automatización.
- **Dependencia entre casos:** HU-05 requiere los grupos de HU-04, y HU-06 requiere el usuario de
  HU-05. No es un detalle de implementación: condiciona el orden de ejecución y hace que un caso
  aislado falle por falta de precondición. Por eso la suite corre secuencialmente.
- **Limpieza:** los usuarios hijos creados se **eliminan al final de cada corrida** (decisión del
  usuario, 2026-12-01), para cumplir el criterio de la prueba de poder ejecutar n veces sin generar
  datos basura. El borrado debe ser idempotente: una corrida interrumpida no puede dejar la
  siguiente en rojo.
- **Valores de ambiente:** credenciales y URL base viven en `.env`, nunca en el código. El
  inventario real de placas se lee del portal, **no se hardcodea** una lista supuesta.

### 2.4 Enfoque de automatización

- **Framework:** Playwright + Cucumber (`playwright-bdd`) en TypeScript — **Reporte:** HTML nativo
  de Playwright con trace viewer, Allure, y screenshots en fallo. Ambos de `config.yaml`.
- **Se automatiza:** los retos 4, 5 y 6 por UI, y el reto 7 por API directa más un script de k6.
- **Queda manual:** la captura inicial del endpoint de creación de grupo mediante el inspector de
  red del navegador. Es un paso de descubrimiento, no una verificación repetible: una vez conocido
  el contrato, la prueba sí se automatiza.
- **Restricción de diseño impuesta por la app:** el módulo de grupos repite el mismo `id` en todos
  sus botones, por lo que los selectores de ese módulo se construyen por rol y texto accesible, no
  por id. Ver `docs-tecnicos/docs-tecnicos-satrack.md`.

### 2.5 Criterios de entrada y salida

- **Entrada:** ambiente accesible, credenciales de la cuenta administradora disponibles en `.env`,
  Node y navegador instalados, y la cuenta con al menos 14 vehículos activos.
- **Salida:** todos los casos automatizados en verde y sin datos residuales en la cuenta. Los
  bloqueos atribuibles a la plataforma (una funcionalidad que el portal no ofrece) no cuentan como
  fallo del plan: se documentan como hallazgo. Criterio definido por el usuario el 2026-12-01.

## 3. Componentes Involucrados

- **Portal web Satrack (`testwebportal.satrack.com`)**: aplicación single-spa que aloja los
  microfrontends de grupos (`@app/group-manager-ui`) y usuarios (`@app/user-manager-ui`).
- **Servicio de autenticación (`testloginwebportal.satrack.com`)**: emite la sesión; dominio
  distinto al del portal.
- **API de grupos**: endpoint que respalda la creación de grupos desde la UI. Es el sujeto directo
  del reto 7; su contrato está pendiente de capturar.
- **Inventario de vehículos de la cuenta**: los 16 vehículos sobre los que se arman los grupos.

## 4. Casos de Prueba

> Detalle completo (Gherkin) en `casos-de-prueba.feature`. Aquí solo el resumen de referencia.

| ID | HU origen | Técnica | Nombre | Propósito |
|---|---|---|---|---|
| CP-01 | HU-04 | Happy path | Crear dos grupos de siete placas | Valida el flujo central del reto 4 con placas disjuntas |
| CP-02 | HU-04 | Partición (nombre) | Crear grupo sin nombre | El portal no debe permitir guardar un grupo sin nombre |
| CP-03 | HU-04 | Partición (placas) | Crear grupo sin placas seleccionadas | Un grupo vacío no aporta valor; se espera rechazo |
| CP-04 | HU-04 | Formato (nombre) | Crear grupo con nombre ya existente | Confirma si el nombre de grupo debe ser único |
| CP-05 | HU-05 | Happy path | Crear usuario hijo con los dos grupos asignados | Flujo central del reto 5, incluida la asignación |
| CP-06 | HU-05 | Límite (contraseña, min-1) | Contraseña de siete caracteres | Debe rechazarse: el mínimo documentado es 8 |
| CP-07 | HU-05 | Límite (contraseña, min) | Contraseña de ocho caracteres | Debe aceptarse: es el mínimo exacto |
| CP-08 | HU-05 | Límite (contraseña, max) | Contraseña de quince caracteres | Debe aceptarse: es el máximo exacto |
| CP-09 | HU-05 | Límite (contraseña, max+1) | Contraseña de dieciséis caracteres | Debe rechazarse: excede el máximo documentado |
| CP-10 | HU-05 | Partición (contraseña) | Contraseña sin carácter especial | Valida la regla de composición, no la de longitud |
| CP-11 | HU-05 | Partición (email) | Email con formato inválido | Valida el formato del campo email |
| CP-12 | HU-06 | Happy path | El usuario hijo ve solo las placas de sus grupos | Cierre de la cadena: la asignación surte efecto real |
| CP-13 | HU-07 | Happy path | Crear un grupo consumiendo la API directamente | Verifica el contrato del endpoint fuera de la UI |
| CP-14 | HU-07 | Partición (autenticación) | Crear grupo por API sin token válido | El endpoint no debe aceptar peticiones no autenticadas |
| CP-15 | HU-07 | Operatividad | Carga controlada de creación de grupos | Dos usuarios concurrentes, 15 s o 15 iteraciones, mostrando el status code de cada solicitud |
| CP-16 | HU-05 | Operatividad | Limpieza de los datos creados | El usuario hijo y los grupos se eliminan al cierre; sin residuos |

## 5. Fuera del Alcance

- **Pruebas unitarias y de integración**: no se dispone del código fuente del portal, que es un
  producto de terceros sobre el que solo se tiene acceso de usuario.
- **Pruebas de seguridad sobre el portal Satrack**: el único ejercicio de seguridad de la prueba
  técnica es el reto 9 (XSS), que corre sobre un sitio externo ajeno a Satrack.
- **Pruebas de resiliencia**: no hay forma de provocar timeouts, caídas del backend ni fallos de
  red a voluntad desde una cuenta de usuario del portal.
- **Los pasos 3 del wizard de usuario (Horarios y fechas)**: no forman parte de lo que piden los
  retos 4 a 7; se dejan en sus valores por defecto.
- **La causa de los errores de consola** observados durante la navegación (21 en el módulo de
  usuarios, 6 en el de grupos): se reportan como hallazgo, no se diagnostican. Corresponde al
  equipo de desarrollo del portal.
- **Límites de longitud del nombre de grupo**: quedan en partición simple (un valor válido, uno
  inválido) porque la regla no está documentada ni fue verificada. No es el objeto de estos retos.

## 6. Riesgos Identificados

- **R-01 (Reglas de grupo sin confirmar)**: la exploración fue cortada por tiempo y no llegó a
  abrir el formulario de creación de grupo. Se desconocen sus campos, el límite de longitud del
  nombre, si el nombre debe ser único, cómo se seleccionan las placas y cuál es el mensaje de
  éxito. Los casos CP-02, CP-03 y CP-04 están diseñados sobre comportamiento esperable pero **no
  verificado**; sus asertos deben ajustarse contra el comportamiento real en la primera ejecución.
- **R-02 (Borrado no confirmado)**: no se verificó que el portal permita eliminar grupos ni
  usuarios hijos. Toda la estrategia de limpieza (CP-16) depende de ello. Si el portal no ofrece
  borrado, el requisito de "ejecutar n veces sin generar datos basura" **no se puede cumplir
  plenamente** y habría que degradar a nombres únicos por corrida, dejando residuos acumulados.
  Es el riesgo con mayor impacto sobre el criterio de finalización de la prueba.
- **R-03 (Reutilización de identificadores)**: se desconoce si un login de usuario eliminado puede
  reutilizarse. Si no puede, los datos de prueba requieren sufijo único por corrida, lo que a su
  vez multiplica los residuos si R-02 se confirma negativo.
- **R-04 (Inventario de placas no obtenido)**: la lista de vehículos está virtualizada y no se
  alcanzó a recorrer completa. Solo está confirmada la placa `PRUEBAING7`. La automatización debe
  **leer el inventario del portal en tiempo de ejecución**, nunca partir de una lista supuesta.
- **R-05 (Solapamiento de placas entre grupos)**: no está documentado si una placa puede pertenecer
  a dos grupos simultáneamente. El plan evita la ambigüedad usando placas disjuntas, pero la regla
  sigue sin confirmar con desarrollo.
- **R-06 (Selectores frágiles por defectos del DOM)**: el módulo de grupos repite el mismo `id` en
  todos sus botones y el portal no expone ningún `data-testid`. Los selectores dependen de texto
  visible, que se rompe ante cualquier cambio de copy o de idioma. Es deuda técnica del portal que
  encarece el mantenimiento de la automatización.
- **R-07 (Contrato de API sin capturar)**: el endpoint de creación de grupo no se capturó, por lo
  que CP-13, CP-14 y CP-15 no pueden implementarse hasta obtenerlo con el inspector de red.
- **R-08 (Cuenta de prueba única y compartida)**: todas las pruebas corren sobre una sola cuenta.
  Ejecuciones simultáneas o una corrida interrumpida a mitad pueden dejar estado inconsistente y
  producir fallos que parecen defectos del portal sin serlo.
