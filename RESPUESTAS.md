# Respuestas – Prueba Técnica Analista de Calidad

Este documento contiene las respuestas a los puntos teóricos de la prueba:

- [Punto 8 – Análisis del informe de recorrido (PRUEBAING7)](#punto-8--análisis-del-informe-de-recorrido-pruebaing7)
- [Punto 9 – Reto de seguridad XSS (Level 1)](#punto-9--reto-de-seguridad-xss-level-1)
- [Punto 10 – Consultas SQL](#punto-10--consultas-sql)

---

## Punto 8 – Análisis del informe de recorrido (PRUEBAING7)

### Fuente de datos

- **Ruta en la plataforma:** Informes → Detalle de recorrido
- **Vehículo:** PRUEBAING7
- **Periodo analizado:** 31/10/2026 – 30/11/2026 (últimos 30 días, 31 días con datos)
- **Volumen:** 3.317 registros exportados a Excel (107 registros por día)
- **Patrón general:** el vehículo realiza el mismo recorrido diario, de Don Matías (origen) a Barbosa (destino), en sentido Occidente.

### Resumen de respuestas

| # | Afirmación (resumen) | Respuesta |
|---|---|---|
| 1 | Registra actividad todos los días de la semana | **VERDADERO** |
| 2 | Origen más frecuente en 6.49504, -75.39194 (Don Matías) | **VERDADERO** |
| 3 | Hora promedio de arranque entre 21:05 y 21:20 | **VERDADERO** \* |
| 4 | Hay eventos de pánico, apertura de puertas o velocidad > 120 km/h | **FALSO** |
| 5 | Velocidad máxima de 100 km/h constituye una infracción confirmada | **FALSO** |
| 6 | Destino recurrente de apagado en 6.40015, -75.41792 (Barbosa) | **VERDADERO** |

\* Ver observación sobre zona horaria en la pregunta 3.

### Justificación

#### Pregunta 1 – VERDADERO
Se registra actividad en los 31 días consecutivos del periodo (sin días vacíos) y en los 7 días de la semana (lunes a domingo).

#### Pregunta 2 – VERDADERO
En los 31 días el primer registro del recorrido (vehículo apagado, antes del encendido) se ubica en **6.49504, -75.39194**, correspondiente a Vía Medellín–Montería, Km 1.67, Don Matías.

#### Pregunta 3 – VERDADERO (con observación)
Se identificaron 31 eventos de tipo **"Vehículo encendido"** (uno por día):

| Métrica | Hora GPS (exportada) | Hora Colombia (UTC−5) |
|---|---|---|
| Promedio | 02:14:50 | **21:14:50** |
| Mínimo | 02:05:51 | 21:05:51 |
| Máximo | 02:23:46 | 21:23:46 |

> **Observación de calidad (zona horaria):** la columna "Hora GPS" del informe muestra las horas en UTC. Leída literalmente, el promedio (02:14) está fuera del rango y la respuesta sería FALSO. Convertida a hora de Colombia (UTC−5), el promedio es 21:14:50, dentro del rango 21:05–21:20, y el arranque más temprano (21:05:51) coincide con el límite inferior de la afirmación, lo que indica que la pregunta fue construida en hora local. Se recomienda revisar que el informe muestre explícitamente la zona horaria para evitar interpretaciones ambiguas.

#### Pregunta 4 – FALSO
- No existe ningún evento de pánico. Los tipos de evento presentes son: Tiempo Vehículo encendido, Tiempo Vehículo apagado, Reporte por tiempo, Vehículo apagado y Vehículo encendido.
- La columna **"Estado de la puerta"** tiene el valor "-" en los 3.317 registros (sin aperturas).
- La velocidad máxima del periodo es **100 km/h**, nunca superior a 120 km/h.

#### Pregunta 5 – FALSO
La velocidad máxima de 100 km/h sí existe: se registra todos los días en las coordenadas 6.44955, -75.37140. Sin embargo, el informe **no contiene información de límites de velocidad** por zona (incluso la columna "Ubicación" viene vacía en la exportación), por lo que **no es posible confirmar una infracción** con los datos del archivo.

#### Pregunta 6 – VERDADERO
En los 31 días el evento **"Vehículo apagado"** final y el último registro del día se ubican en **6.40015, -75.41792**, correspondiente a Vía Otek, Platanito Parte Baja, Barbosa.

---

## Punto 9 – Reto de seguridad XSS (Level 1)

- **URL:** <https://xss-game.appspot.com/level1>
- **Definition of Done:** hacer que el sitio muestre un `alert`.
- **Resultado:** ✅ Reto superado.

### Pasos para reproducir

1. Ingresar a <https://xss-game.appspot.com/level1>.
2. En el campo de búsqueda de la aplicación, escribir el siguiente payload:

   ```html
   <script>alert(1)</script>
   ```

3. Presionar **Search**.
4. El navegador muestra el cuadro de diálogo `alert` y el juego confirma que el nivel fue superado.

### Análisis de la vulnerabilidad

| Aspecto | Detalle |
|---|---|
| **Tipo** | Cross-Site Scripting (XSS) **reflejado** |
| **Punto de entrada** | Parámetro de búsqueda (`query`) |
| **Causa raíz** | La aplicación inserta el término buscado directamente en el HTML de la respuesta ("Sorry, no results were found for ...") sin escapar ni codificar la salida. El navegador interpreta la etiqueta `<script>` como código y lo ejecuta. |
| **Impacto** | Un atacante podría enviar un enlace con el payload en la URL y ejecutar JavaScript en el navegador de la víctima: robo de cookies o sesión, redirecciones maliciosas, modificación del contenido de la página, etc. |

### Recomendaciones de corrección

1. **Codificar la salida (output encoding):** convertir caracteres especiales a entidades HTML antes de renderizarlos (`<` → `&lt;`, `>` → `&gt;`, `"` → `&quot;`). Usar el auto-escape del motor de plantillas.
2. **Validar la entrada:** restringir los caracteres permitidos en el campo de búsqueda.
3. **Content-Security-Policy (CSP):** agregar la cabecera para bloquear la ejecución de scripts en línea (`script-src 'self'`).
4. **Cookies `HttpOnly`:** evitar que las cookies de sesión sean accesibles desde JavaScript.

### Evidencias

- `docs/evidencias/xss-level1-alert.png` – alert mostrado en pantalla.
- `docs/evidencias/xss-level1-superado.png` – mensaje de nivel superado.

---

## Punto 10 – Consultas SQL

### Supuestos

- **Motor:** SQL Server (T-SQL).
- **Esquema asumido** (el enunciado solo muestra algunas columnas):

```text
Marcas    (id_marca, Descripcion)
Vehiculos (idvehiculo, placa, idmarca, FechaActivacion, NumeroSerie)
```

> Si los nombres reales de las columnas difieren, ajustar los identificadores.

### 1. Información de todos los vehículos con el nombre de la marca

Se usa `LEFT JOIN` para incluir todos los vehículos, incluso aquellos cuya marca no exista en la tabla `Marcas`.

```sql
SELECT
    v.FechaActivacion,
    m.Descripcion      AS Marca,
    v.placa            AS Placa,
    v.idvehiculo       AS IdVehiculo
FROM Vehiculos v
LEFT JOIN Marcas m
       ON m.id_marca = v.idmarca;
```

### 2. Cantidad de vehículos por marca

`INNER JOIN` garantiza que solo se muestren marcas con vehículos registrados.

```sql
SELECT
    m.Descripcion        AS Marca,
    COUNT(v.idvehiculo)  AS CantidadVehiculos
FROM Marcas m
INNER JOIN Vehiculos v
        ON v.idmarca = m.id_marca
GROUP BY m.id_marca, m.Descripcion
ORDER BY CantidadVehiculos DESC;
```

### 3. Vehículos activados en julio de 2018

Se usa un rango semiabierto `[2018-07-01, 2018-08-01)`. Así se incluye cualquier hora, minuto, segundo o milisegundo del 31 de julio y se puede aprovechar un índice sobre `FechaActivacion`. (Un `BETWEEN '2018-07-01' AND '2018-07-31'` excluiría todo lo posterior a las 00:00:00 del día 31.)

```sql
SELECT
    v.idvehiculo,
    v.placa,
    v.FechaActivacion
FROM Vehiculos v
WHERE v.FechaActivacion >= '2018-07-01'
  AND v.FechaActivacion <  '2018-08-01';
```

### 4. Vehículos cuya placa comienza por 300

```sql
SELECT
    v.placa          AS Placa,
    v.NumeroSerie    AS NumeroSerie,
    m.Descripcion    AS Marca
FROM Vehiculos v
LEFT JOIN Marcas m
       ON m.id_marca = v.idmarca
WHERE v.placa LIKE '300%';
```

### 5. Vehículos de marcas con más de un vehículo registrado

**Opción con `IN`:**

```sql
SELECT
    v.idvehiculo,
    v.placa,
    v.idmarca
FROM Vehiculos v
WHERE v.idmarca IN (
    SELECT idmarca
    FROM Vehiculos
    WHERE idmarca IS NOT NULL
    GROUP BY idmarca
    HAVING COUNT(*) > 1
);
```

**Opción equivalente con `EXISTS`:**

```sql
SELECT
    v.idvehiculo,
    v.placa,
    v.idmarca
FROM Vehiculos v
WHERE EXISTS (
    SELECT 1
    FROM Vehiculos v2
    WHERE v2.idmarca = v.idmarca
      AND v2.idvehiculo <> v.idvehiculo
);
```

### 6. Vehículos cuyo `idmarca` no tiene correspondencia en `Marcas`

Se prefiere `NOT EXISTS` sobre `NOT IN`, ya que `NOT IN` devuelve un resultado vacío si la subconsulta contiene algún `NULL`. Esta consulta también incluye los vehículos con `idmarca` nulo.

```sql
SELECT
    v.idvehiculo,
    v.placa,
    v.idmarca
FROM Vehiculos v
WHERE NOT EXISTS (
    SELECT 1
    FROM Marcas m
    WHERE m.id_marca = v.idmarca
);
```

### 7. Números de serie registrados más de una vez (sin nulos)

```sql
SELECT
    v.NumeroSerie,
    COUNT(*) AS Repeticiones
FROM Vehiculos v
WHERE v.NumeroSerie IS NOT NULL
GROUP BY v.NumeroSerie
HAVING COUNT(*) > 1
ORDER BY Repeticiones DESC;
```
