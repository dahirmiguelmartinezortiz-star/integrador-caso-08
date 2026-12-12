# Misión 7 · Calidad

> **Estado:** datos medidos y observados en las pruebas de validación y corrección del Caso 08 en la hoja de cálculo, Apps Script y bandeja del proyecto.

## 1. Indicadores antes y después

**Cómo se midió.** Se comparó el proceso manual frente al proceso automatizado usando el mismo punto final de medición en cada indicador para que los tiempos sean comparables.

| Indicador | Antes (a mano) | Después (automatizado) | Cómo se midió | 
| ----- | ----- | ----- | ----- | 
| 1\. Tiempo por inscripción | 4, 4.5, 4.8, 5 y 6 minutos; promedio 4.86 minutos (unos 4 min 52 s) | 9, 6, 3, 6 y 5 segundos; promedio 5.8 segundos | Cronómetro en 5 inscripciones con los mismos datos, desde el registro/envío hasta la notificación | 
| 2\. Errores en las 5 inscripciones (cupo excedido, duplicado en mismo nivel, horario incorrecto) | 0 errores | 0 errores | Comparación de cada resultado contra lo esperado en *Grupos*, *Inscripciones* y correos | 
| 3\. **Propio del caso:** tiempo para abrir un grupo nuevo y avisar a los 8 alumnos en espera | 58 minutos (hasta enviar el último de los 8 correos a mano) | ~12 segundos (medido en la prueba de apertura de `G-FRA-A1-2` hasta la recepción de los correos) | Medido con el mismo punto final: desde que se completa el 8.º alumno en espera hasta que sale/llega el último correo de los 8 | 

## 2. Tabla de pruebas (una por requisito)

Datos de entrada: los definidos en `6-flujo.md` y pruebas adicionales de validación y fallo.

| Prueba | Requisito | Datos de entrada | Esperado | Obtenido | Pasa | 
| ----- | ----- | ----- | ----- | ----- | ----- | 
| P1 | RF-01 | Envío por formulario y lote de 20 envíos de `6-flujo.md` | Cada envío se registra en *Inscripciones* con estado final sin intervención manual | Las filas aparecen con su estado (*Inscrito*, *En espera* o *Rechazado*) y sello de procesado | Sí | 
| P2 | RF-02 | Nombre vacío, correo inválido, nivel inexistente (C2) e idioma inexistente | Quedan *Rechazado* con motivo claro y los registros válidos continúan | Cada caso inválido queda *Rechazado* con su motivo específico sin detener el lote | Sí | 
| P3 | RF-03 | Mismo correo repetido en mismo idioma/nivel (distinto horario/mayúsculas) y mismo correo en otro nivel/idioma | Rechaza duplicado en mismo idioma y nivel; permite otro nivel o idioma | Duplicado en mismo idioma/nivel rechazado; inscripción en otro nivel/idioma aceptada | Sí | 
| P4 | RF-04 | Grupos con cupo limitado (ej. 3) y envíos con distintos horarios preferidos | Asigna grupo con cupo sin excederlo, priorizando horario pedido cuando hay lugar | Ningún grupo supera su cupo y se respeta el horario pedido cuando tiene cupo disponible | Sí | 
| P5 | RF-05 | Envíos válidos cuando todos los grupos de ese idioma y nivel están llenos | Quedan *En espera* con su número de turno/lugar en la cola | Quedan *En espera* con el lugar correspondiente en el correo y en el conteo | Sí | 
| P6 | RF-06 | Cola de espera hasta llegar al umbral configurado (`espera_para_abrir = 8`) | No abre antes de 8; al llegar a 8 abre grupo nuevo (*Origen = Automático*) e inscribe hasta el cupo configurado | Con umbral en 8, se abre grupo nuevo al alcanzar los 8 en espera y la cola baja según los inscritos | Sí | 
| P7 | RF-07 | Lote con *Inscrito*, *En espera* y *Rechazado* (correo válido y correo inválido) | Envía correo correspondiente a cada caso válido y marca `Sin correo válido` si no aplica | Correos enviados según estado y caso sin correo válido anotado sin detener el proceso | Sí | 
| P8 | RF-08 | Ejecución con movimientos nuevos sin reportar y ejecución posterior sin cambios | Envía reporte con totales coincidentes cuando hay cambios; no envía nada si no hay cambios | Reporte enviado con movimientos nuevos y sin envío duplicado cuando no hay pendientes | Sí | 
| P9 | RNF-01 | 5 envíos cronometrados por formulario | Cada correo llega en menos de 120 segundos | Todos los correos llegaron por debajo del límite de 120 segundos | Sí | 
| P10 | RNF-02 | Lote con registros inválidos y prueba controlada de fallo en envío de correo | Procesa los registros válidos, registra el fallo de correo sin tumbar el lote y muestra 0 errores no controlados | Validación y captura de fallo de correo comprobadas sin interrumpir el procesamiento | Sí | 
| P11 | RNF-03 | Modificación temporal de `espera_para_abrir` en *Config* (ej. a 6) y restauración final a 8 | Aplica el parámetro desde *Config* sin editar código y queda en 8 al cierre | Comportamiento ajustado por *Config* sin tocar el script y restaurado a `espera_para_abrir = 8` | Sí | 

## 3. Revisión de código

Revisión realizada entre integrantes del equipo sobre el código sincronizado en `flujo/Codigo.gs`, `flujo/appsscript.json` y la configuración del repositorio.

| Revisión | Sí / No | Dónde (archivo y línea) | Quién revisó | Commit de la corrección | 
| ----- | ----- | ----- | ----- | ----- | 
| Reporte anuncia como nuevo un grupo automático ya existente | Sí | `flujo/Codigo.gs` (funciones `abrirGrupo_`, `reportar_` y `textoReporte_`) | Dahir / Andrea | `4dba30d` | 
| Falta `.gitignore` para archivos locales/credenciales de `clasp` y sincronización documentada con `clasp` | Sí | `.gitignore` y `5-herramientas.md` / `6-flujo.md` | Dahir / Andrea | `dafc8e4` / `b6eeb05` | 
| Lógica repetida o funciones sin uso | No | `flujo/Codigo.gs` (`limpiar_`, `enEspera_`, `mensaje_`, `leerTabla_`, `escribirTabla_`) | Dahir / Andrea | Sin corrección necesaria | 
| Claves o credenciales fijas en el repositorio | No | `flujo/Codigo.gs` y `.gitignore` | Dahir / Andrea | Sin corrección necesaria | 