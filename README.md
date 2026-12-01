# Prueba Técnica — Analista de Calidad de Software (Satrack)

Monorepositorio con el análisis de calidad, la automatización funcional de UI y las respuestas a
los puntos teóricos de la prueba.

**Aplicación bajo prueba:** portal web de Satrack (ambiente de pruebas).
La autenticación ocurre en `testloginwebportal.satrack.com` y el portal en
`testwebportal.satrack.com` — son dos dominios distintos, y eso condiciona la automatización.

---

## Entregables — dónde está cada punto de la prueba

| Punto de la prueba | Entregable | Archivo |
|---|---|---|
| **4** — Automatización módulo de grupos | ✅ **Automatizado y en verde** | [`tests/functional-web/features/02-grupos.feature`](tests/functional-web/features/02-grupos.feature) |
| **5** — Automatización módulo de usuarios | ✅ **Automatizado y en verde** | [`tests/functional-web/features/03-usuarios.feature`](tests/functional-web/features/03-usuarios.feature) |
| **6** — Login del usuario hijo y visibilidad | ✅ **Automatizado y en verde** | [`tests/functional-web/features/04-filtros-usuario-hijo.feature`](tests/functional-web/features/04-filtros-usuario-hijo.feature) |
| **7** — API y pruebas de rendimiento | No implementado | — |
| **8** — Análisis del informe de recorrido | ✅ **Respondido** | [`RESPUESTAS.md`](RESPUESTAS.md) |
| **9** — Reto de seguridad (XSS) | ✅ **Respondido** | [`RESPUESTAS.md`](RESPUESTAS.md) |
| **10** — Consultas SQL | ✅ **Respondido** | [`RESPUESTAS.md`](RESPUESTAS.md) |

### Documentación de calidad adjunta

Además de lo que pide el enunciado, se adjunta el trabajo de análisis previo a automatizar:

| Documento | Contenido |
|---|---|
| 📋 [**`test-plan.md`**](test-plan.md) | **Plan de pruebas completo**: contexto, alcance, estrategia (niveles, tipos, ambiente, enfoque de automatización, criterios de entrada y salida), **16 casos de prueba** diseñados aplicando técnicas formales (valores límite, partición de equivalencia), componentes involucrados y **8 riesgos identificados** |
| 🧪 [**`casos-de-prueba.feature`**](casos-de-prueba.feature) | **Casos de prueba en Gherkin** (español), uno por cada caso del plan y trazados con él mediante tags `@CP-01` … `@CP-16` |
| 🔎 [`docs/flujo-funcional-portal-satrack.md`](docs/flujo-funcional-portal-satrack.md) | Flujo funcional de cada módulo, documentado interactuando con la aplicación real |
| 🧭 [`docs/selectores-portal-satrack.md`](docs/selectores-portal-satrack.md) | Selectores verificados en el DOM, arquitectura del front y hallazgos de implementación |

> El `test-plan.md` y el `casos-de-prueba.feature` son el **análisis de calidad que sustenta la
> automatización**: los casos automatizados salen de ahí, y cada escenario del `.feature` conserva
> el mismo identificador `@CP-XX` del plan para que la trazabilidad sea verificable.

---

## Requisitos

- **Node.js 20 o superior** (verificado sobre v24.18.0)
- Conexión al ambiente de pruebas de Satrack
- Credenciales de la cuenta administradora (no se versionan, ver abajo)

---

## Puesta en marcha

```bash
cd tests/functional-web

npm install                      # instala dependencias
npx playwright install chromium  # descarga el navegador

cp .env.example .env             # y completar con las credenciales reales
```

Contenido de `.env`:

```bash
BASE_URL=https://testloginwebportal.satrack.com
SATRACK_USER=<usuario>
SATRACK_PASSWORD=<contraseña>
TEST_DATA_PREFIX=QA             # prefijo de los datos que crea la automatización
```

> `.env` está en `.gitignore` y **nunca debe versionarse**. `.env.example` es la plantilla.

## Ejecución

```bash
npm test                                        # toda la suite
npx playwright test features/02-grupos.feature     # solo grupos
npx playwright test features/03-usuarios.feature   # solo usuarios
npx playwright test --grep @CP-01               # un caso por su tag
npm run typecheck                               # verificación de tipos, sin ejecutar pruebas
npm run limpiar                                 # mantenimiento: borra usuarios de prueba residuales
```

Antes de cada ejecución, `bddgen` traduce los `.feature` a specs de Playwright (ya está
enganchado en el script `pretest`).

## Reportes

```bash
npm run report    # reporte HTML de Playwright, con trace viewer
npm run allure    # genera y abre el reporte de Allure
```

En cada fallo se capturan automáticamente **screenshot, video y trace**. El trace es la mejor
herramienta para diagnosticar: reproduce paso a paso el DOM, la red y la consola.

```bash
npx playwright show-trace test-results/<carpeta-del-fallo>/trace.zip
```

---

## Arquitectura de la automatización

```
tests/functional-web/
  features/     Casos en Gherkin (español), numerados porque comparten datos en secuencia
  steps/        Definiciones de pasos
  pages/        Page Objects (LoginPage, GroupsPage, UsersPage)
  fixtures/     Inyección de dependencias vía test.extend()
  setup/        Autenticación única por corrida (storageState)
  utils/        Generación de datos y estado de la corrida
```

Decisiones de diseño y su porqué:

- **Un solo login por corrida (`storageState`).** No es solo velocidad: el portal activa
  **reCAPTCHA** y deshabilita el botón de ingreso tras varias autenticaciones seguidas. El
  proyecto `setup` autentica una vez y el resto de escenarios reutiliza la sesión.
- **El token se inyecta manualmente.** El portal guarda la sesión en `sessionStorage`
  (`loginRequest<uuid>`), que `storageState` **no** captura. El setup lo exporta y las fixtures lo
  reinyectan con `addInitScript`.
- **Ejecución secuencial (`workers: 1`).** Los escenarios comparten datos reales sobre una única
  cuenta: el usuario hijo necesita los grupos creados antes. Paralelizar produciría fallos
  intermitentes que parecerían defectos de la aplicación.
- **Sin reintentos (`retries: 0`).** Un reintento sobre un escenario que *crea* entidades las
  duplicaría en la plataforma, justo lo que el criterio de integridad de datos prohíbe.
- **Datos con sufijo único por corrida**, para que ejecuciones sucesivas no colisionen por nombre.
- **Los features van numerados** (`01-` … `04-`) porque forman una cadena: los grupos alimentan al
  usuario hijo, y el usuario hijo alimenta la verificación de visibilidad. Playwright ejecuta en
  orden alfabético, así que el prefijo fija la secuencia de forma explícita.

---

## Estado de la automatización

Se reporta tal cual quedó, sin redondear:

Suite completa: **7/7 escenarios en verde**, en torno a 2.4 minutos.

| Punto | Alcance | Estado |
|---|---|---|
| 4 — Grupos | Crear 2 grupos de 7 placas y validarlos | ✅ **En verde**, verificado en ejecuciones consecutivas |
| 5 — Usuarios | Crear usuario hijo y asignarle los 2 grupos | ✅ **En verde**, con los 2 grupos asignados (14 vehículos) |
| 6 — Visibilidad del usuario hijo | Iniciar sesión como usuario hijo y verificar los vehículos | ✅ **En verde.** Ve exactamente las 14 placas de sus grupos, de las 16 de la cuenta |
| DoD — Integridad de datos | Ejecutar n veces sin dejar datos basura | ✅ **Cumplido para usuarios** (`@CP-16`). Grupos pendientes |
| 7 — API y k6 | Endpoint de creación de grupo y carga | **No implementado.** No se alcanzó a capturar el contrato del endpoint |

### Un falso negativo que vale la pena contar

Durante la construcción, el escenario de creación de usuario fallaba de forma intermitente aunque
**todos los pasos se ejecutaban sin error**. El trace de red mostró la causa: la petición
`POST /api/v1/Users` quedaba con estado `-1`, es decir **abortada**. La automatización navegaba al
listado inmediatamente después de pulsar GUARDAR y cancelaba la petición en vuelo.

La corrección es esperar explícitamente la respuesta del backend antes de continuar, y validar su
código de estado. El caso ilustra algo que conviene recordar al automatizar: **que todos los pasos
pasen no significa que la operación haya ocurrido**; hay que verificar el efecto, no la acción.

### Integridad de los datos

La prueba exige poder ejecutar *n* veces sin generar datos basura. La suite lo cumple para los
usuarios hijos: el escenario `@CP-16` **elimina el usuario que la propia corrida creó** y verifica
que ya no aparece en el listado. El borrado es idempotente, de modo que una corrida interrumpida a
medias no deja la siguiente en rojo.

Además, los datos creados llevan un prefijo configurable (`TEST_DATA_PREFIX`, `QA` por defecto) y
un sufijo único por corrida, lo que permite identificarlos sin ambigüedad.

Para barrer residuos históricos —por ejemplo, de corridas anteriores a este mecanismo— hay una
tarea de mantenimiento aparte, que no forma parte de la suite:

```bash
npm run limpiar     # elimina los usuarios de prueba que queden en la cuenta
```

**Pendiente:** los grupos creados no se eliminan todavía. El portal sí ofrece la acción, pero su
listado reutiliza el mismo `id` en todos los botones de fila (ver hallazgos), por lo que requiere
un localizador por fila como el que ya se usa para usuarios.

---

## Hallazgos de calidad del portal

Detectados al automatizar. Varios tienen impacto más allá de las pruebas:

1. **Identificadores duplicados en el DOM.** En el módulo de grupos, *todos* los botones comparten
   `id="btn_list_user_create"` (NUEVO GRUPO, IMPORTAR VEHÍCULOS, CANCELAR, CREAR y las acciones de
   cada fila). También `mat-expansion-panel-header-0` aparece tres veces, y en la ventana de
   permisos los botones GUARDAR y CANCELAR comparten `id`. Un `id` debe ser único en el documento:
   esto invalida el HTML, degrada la accesibilidad e impide seleccionar por id.
2. **Identificador semánticamente incorrecto.** La opción "Grupos" del menú Operación se renderiza
   con `id="btn_generated_alarms"`, que pertenece a "Alarmas generadas" de otro menú.
3. **Ausencia total de `data-testid`**, lo que obliga a depender de texto visible o de ids
   inestables generados por Angular Material (`mat-select-0`).
4. **Un aviso flotante intercepta los clics.** El mensaje "registra tus datos de contacto" se monta
   sobre el overlay y bloquea la interacción con el formulario hasta que se cierra.
5. **Validación poco consistente al crear grupos.** El botón CREAR aparece habilitado aun sin
   seleccionar ningún vehículo, pese a que el campo se rotula "Asigna los vehículos\*" como
   obligatorio.
6. **Normalización silenciosa.** El nombre de usuario se guarda en minúsculas sin avisar.
7. **Errores de consola durante la navegación normal** (21 en el módulo de usuarios, 6 en el de
   grupos). No se analizó su causa.

---

## Endpoints observados

Capturados del tráfico real durante la automatización (insumo para el punto 7):

| Operación | Método y endpoint | Respuesta |
|---|---|---|
| Autenticación | `POST https://testsecurityproxyapi.satrack.com/api/v1/Keycloak/authenticate` | 200 |
| Crear grupo | `POST https://testusermanagerapi.satrack.com/api/v1/Group` | 201 |
| Crear usuario | `POST https://testuserapi.satrack.com/api/v1/Users` | 201 |

---

## Datos del ambiente

La cuenta de pruebas tiene **16 vehículos**: `PRUEBAING7` y `RNDC001` … `RNDC015`.
Los dos grupos se arman con 7 placas **disjuntas** cada uno (14 en total), de modo que al filtrar
por grupo el resultado sea inequívoco.
