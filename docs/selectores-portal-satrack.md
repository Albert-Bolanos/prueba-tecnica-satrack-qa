# Selectores — Portal Satrack (ambiente de prueba)

Verificado interactuando en vivo el 2026-12-01, leyendo el DOM real (atravesando shadow DOM).
Criterio de preferencia: `data-testid` > `id` > `name` > texto/rol. **En este portal NO existe
ningún `data-testid`**, y varios `id` están duplicados (ver "Defectos de implementación"), por lo
que en esos casos se prefiere el rol/texto accesible.

## Arquitectura del front (condiciona toda la automatización)

| Hecho observado | Consecuencia para automatizar |
|---|---|
| **single-spa** (microfrontends). Contenedores `single-spa-application:@app/group-manager-ui`, `@app/user-manager-ui`, `@satrack/portal-nav-menu-ui` | Cada módulo monta/desmonta de forma asíncrona. Hay que esperar por un elemento del módulo, no por `load` de página |
| **Angular Material** + **web components propios** (`st-field`, `st-button`, `st-icon`, `st-chip`) | Los `st-*` encapsulan el `<input>` real en **shadow DOM**. Playwright atraviesa shadow DOM con CSS, pero `document.querySelector` no |
| `cdk-virtual-scroll-viewport` en la lista de vehículos (`#cdk_scroll_location_vehicles_list`) | Las placas **no están todas en el DOM**: se renderizan al hacer scroll. Nunca asumir que `count()` devuelve el total |
| Dos dominios: login en `testloginwebportal.satrack.com`, portal en `testwebportal.satrack.com` | `baseURL` del portal ≠ URL de login. Documentado abajo |

## Rutas verificadas

| Módulo | URL |
|---|---|
| Login | `https://testloginwebportal.satrack.com/login` |
| Portal (post-login) | `https://testwebportal.satrack.com/` |
| Grupos (listado) | `https://testwebportal.satrack.com/settingsgroup/` |
| Usuarios — crear, paso 1 | `https://testwebportal.satrack.com/settingsuser/create/step1` |

## Login

| Elemento | Selector | Tipo | Notas |
|---|---|---|---|
| Contenedor del formulario | `#frm_login` | div | Texto "¡Hola! Bienvenido" |
| Campo usuario | `#txt_login_username` | input | Label flotante "Usuario *" |
| Campo contraseña | `#txt_login_password` | input[type=password] | Label "Contraseña *" |
| Botón Ingresar | `#btn_login_login` | button | Texto "Ingresar" |
| Link recuperar | `#link_login_restorepassword` | a | "Recuperar usuario o contraseña" |

Credencial: provista por configuración (`.env`), nunca en código ni en este documento.

## Navegación principal (barra superior)

| Elemento | Selector | Notas |
|---|---|---|
| Barra de navegación | `#toolbar_nav_menu_ppal` | mat-toolbar |
| Menú "Operación" | `#btn_operations` | Abre un mega-menú |
| Menú "Informes y Estadísticas" | `#btn_reports_and_stats` | |
| Ícono de cuenta/configuración | `#div_nav_menu_Settings` / `#iconMenuSettings` | Entrada al módulo de usuarios |
| Opción "Grupos" (dentro de Operación) | **`getByRole('button', { name: 'Grupos' })`** | ⚠️ Su `id` real es `btn_generated_alarms` (id equivocado, ver defectos). Existe además `#btn_groups` pero **no es visible** |

## Módulo Grupos — `/settingsgroup/`

| Elemento | Selector | Tipo | Notas |
|---|---|---|---|
| Contenedor del módulo | `#divGroupManager` | div | Título "Administración de grupos" |
| Botón "NUEVO GRUPO" | **`getByRole('button', { name: 'NUEVO GRUPO' })`** | button | ⚠️ Su `id` es `btn_list_user_create`, **duplicado** en todo el módulo |
| Botón "IMPORTAR VEHÍCULOS" | `getByRole('button', { name: 'IMPORTAR VEHÍCULOS' })` | button | Mismo id duplicado |
| Acciones por fila (editar/eliminar) | Sin selector único — mismo `id` duplicado | button | **Se deben ubicar por fila**, acotando con el nombre del grupo |
| Paginador | `#pag_grp_paginator` | mat-paginator | "Elementos por página 10" |
| Selector de tamaño de página | `#mat-select-0` | mat-select | Id autogenerado de Material — frágil |

## Módulo Usuarios — `/settingsuser/create/step1`

Wizard de 3 pasos: `1. Información` → `2. Asignar vehículos y/o grupos` → `3. Horarios y fechas`.

| Elemento | Selector | Tipo | Notas |
|---|---|---|---|
| Paso 1 (tab) | `#mnu_usermanager_step1` | label | "1. Información" |
| Paso 2 (tab) | `#mnu_usermanager_step2` | label | "2. Asignar vehículos y/o grupos" |
| Volver al listado | `#btn_usermanager_backtouserlist` | button | |
| Usuario | `#txt_usermanager_username` | st-field | **Web component**: el input real está en shadow DOM |
| Email | `#txt_usermanager_email` | st-field | |
| Prefijo telefónico | `#txt_usermanager_prefix` | mat-form-field | Contiene un `mat-select` con id autogenerado |
| Teléfono | `#txt_usermanager_phone` | st-field | |
| Contraseña | `#txt_usermanager_create_password` | st-field[type=password] | |
| Comentario (opcional) | `#txt_usermanager_comment` | textarea | |
| Perfil "Personalizado" | `#btn_usermanager_custom` | st-chip | |
| Botón SIGUIENTE | `#btn_usermanager_nextsteptovehicles` | st-button | Habilitado solo con el formulario válido |

**Reglas de contraseña mostradas en pantalla** (texto literal, se validan en vivo mientras se escribe):
- `De 8 a 15 caracteres`
- `Una mayúscula y una minúscula`
- `Un valor numérico`
- `Un caracter especial:($%&/*)`

## Panel lateral de vehículos (base del reto 6)

| Elemento | Selector | Notas |
|---|---|---|
| Contenedor | `#viewport_sidenav_vehicles` | |
| Contador de vehículos | `#vehicleCount` | Texto observado: **"16 Vehículos"** |
| Buscador de vehículo | `#st_search_field_text_vehicle` (input interno: `#fld_input_sfld_fld_input_st_search_field_text_vehicle`) | type=search |
| Refrescar | `#refreshVehicles` | |
| Tab "Grupos" (filtro) | `#filter-tab-group` | **Es el filtro por grupo del reto 6** |
| Tab "Vehículos" | `#filter-tab-vehicles` | |
| Lista virtualizada | `#cdk_scroll_location_vehicles_list` | virtual scroll |
| Fila de un vehículo | `#div_row_vehicle_<PLACA>` | Patrón por placa. Verificado: `#div_row_vehicle_PRUEBAING7` |
| Dirección del vehículo | `#address_text_<PLACA>` | |

El patrón `#div_row_vehicle_<PLACA>` es el selector más útil del portal: permite asertar
directamente la presencia de una placa concreta tras filtrar.

## Defectos de implementación detectados (hallazgos de calidad)

1. **Ids duplicados en el módulo de Grupos.** Todos los botones de `/settingsgroup/` comparten
   `id="btn_list_user_create"` — "NUEVO GRUPO", "IMPORTAR VEHÍCULOS" y las acciones de cada fila.
   Un `id` debe ser único en el documento (HTML living standard). Impacto: rompe accesibilidad,
   invalida el documento e impide seleccionar por id.
2. **Id semánticamente incorrecto.** La opción "Grupos" del menú Operación se renderiza con
   `id="btn_generated_alarms"`, id que pertenece a "Alarmas generadas" de otro menú.
3. **Ausencia total de `data-testid`.** Obliga a depender de ids inestables o de texto visible,
   que cambia con el idioma.
4. **Ids autogenerados de Angular Material** (`mat-select-0`, `mat-form-field-label-1`) en campos
   funcionales: cambian según el orden de renderizado.
5. **Errores de consola:** 21 errores registrados en el módulo de usuarios y 6 en el de grupos
   durante la navegación normal. No se analizó su causa.

## Endpoints observados

No capturados: la sesión no alcanzó a ejecutar una creación de grupo con el panel de red activo
antes del corte por tiempo. **Pendiente para el reto 7** — se obtienen abriendo el inspector
durante un guardado real de grupo.
