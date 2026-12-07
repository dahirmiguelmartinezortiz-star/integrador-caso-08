# Misión 7 · Calidad

> **Estado:** todos los datos de esta página son de lo que se midió u observó el 6 y 7 de diciembre de 2026 en la hoja de cálculo y la bandeja del proyecto. 

## 1. Indicadores antes y después

**Cómo se midió.** Antes (a mano): una persona hizo el proceso completo con 5 inscripciones (revisar cupo, buscar si el alumno ya está inscrito, anotarlo, escribir y enviar el correo y actualizar el contador del grupo) mientras otra persona la cronometraba con el celular. Después (automatizado): se enviaron las mismas 5 inscripciones por el formulario, una por una, y se cronometró desde que se presionó *Enviar* hasta que llegó el correo al alumno. Los errores se contaron comparando cada resultado contra la respuesta correcta.

Las 5 inscripciones fueron: Alumno 01, 02 y 03 (Inglés A1, Lun y Mié 16:00-18:00), Alumno 04 (Inglés A1, mismo horario, con el primer grupo ya lleno) y Alumno 01 repetido (Inglés A1, otro horario, que debía rechazarse).

| Indicador | Antes (a mano) | Después (automatizado) | Cómo se midió |
|---|---|---|---|
| 1. Tiempo por inscripción | 4, 4.5, 4.8, 5 y 6 minutos; promedio 4.86 minutos (unos 4 min 52 s). Cronometró Dahir | 9, 6, 3, 6 y 5 segundos; promedio 5.8 segundos | Cronómetro, 5 inscripciones con los mismos datos |
| 2. Errores en las 5 inscripciones (grupo pasado de cupo, alumno en dos grupos del mismo nivel, horario equivocado en el correo) | 0 errores | 0 errores | Se comparó cada resultado contra lo esperado: Alumnos 01 a 03 en G-ING-A1-1, Alumno 04 en G-ING-A1-2 y Alumno 01 repetido *Rechazado* |
| 3. **Propio del caso:** tiempo para abrir un grupo nuevo y avisar a los 8 alumnos en espera | 58 minutos (6 correos de 7 minutos y 2 de 8 minutos, escritos uno por uno) | 8 segundos | A mano: desde que se completa el octavo alumno hasta que sale el último correo. Automático: desde el envío del octavo alumno hasta que llega su correo de bienvenida del grupo nuevo |

Lo que muestran los datos: en esta muestra de 5, el sistema y la persona no se equivocaron, así que la ventaja está en el tiempo y no en los errores. Con estos datos se corrige el ahorro estimado de `2-negocio.md`: a mano se midieron unos 4.9 minutos por inscripción (no los 10 que se habían supuesto) y con el sistema unos 6 segundos.

## 2. Tabla de pruebas (una por requisito)

Datos de entrada: los de `6-flujo.md`. «Esperado» sale de los criterios «se cumple si…» de `3-requisitos.md`.

| Prueba | Requisito | Datos de entrada | Esperado | Obtenido | Pasa |
|---|---|---|---|---|---|
| P1 | RF-01 | Un envío por el formulario y los 20 envíos de `6-flujo.md` | La fila aparece en *Inscripciones* sin ejecutar nada; las 20 filas quedan con un estado | 6 dic 2026: un envío por el formulario apareció solo en segundos con su correo; los 20 envíos quedaron en *Inscripciones* con estado (17 *Inscrito* y 3 *Rechazado*) | Sí |
| P2 | RF-02 | Envíos 15 (correo inválido) y 16 (nivel C2) y una fila con el nombre vacío | Los 3 quedan *Rechazado* con su motivo y los demás se procesan | 15 y 16 quedaron *Rechazado* con su motivo («El correo "correo-mal-escrito" no es válido.» y «El nivel "C2" no existe para Inglés.»). La fila con el nombre vacío quedó *Rechazado* con la nota «Falta el nombre completo.» | Sí |
| P3 | RF-03 | Envíos 1, 17 (mismo correo, otro horario) y 19 (mismo correo, Inglés A2) | El 17 queda *Rechazado*, Alumno 01 aparece una vez en Inglés A1 y el 19 se acepta | El 17 quedó *Rechazado* con la nota «Ya tienes lugar o estás en lista de espera en Inglés A1»; el 19 quedó *Inscrito* en G-ING-A2-1. También se rechazó el Alumno 01 repetido en la corrida de 5 | Sí |
| P4 | RF-04 | Envíos 1 a 6, con grupos de cupo 3 | 1 a 3 en G-ING-A1-1 y 4 a 6 en G-ING-A1-2; ningún grupo con más de 3; cada uno en el horario que pidió | G-ING-A1-1 y G-ING-A1-2 quedaron en 3/3 «Lleno»; cada alumno quedó en el grupo de su horario. En la corrida de 5, el Alumno 04 entró a G-ING-A1-2 porque G-ING-A1-1 estaba llena | Sí |
| P5 | RF-05 | Con los dos grupos llenos, enviar 7 alumnos más de Inglés A1 uno por uno | Los 7 quedan *En espera*, cada uno con su lugar en el correo | Los 7 (Alumno 07 a 13) quedaron *En espera*; el correo de Alumno 07 dijo «lugar 1» y el de Alumno 13 «lugar 7» | Sí |
| P6 | RF-06 | Con 7 en espera y luego con 8 de Inglés A1 | Con 7 no se abre grupo; con 8 aparece una fila nueva con Origen *Automático*, los 8 quedan *Inscrito* y la espera queda en 0 | Con 7 en espera no apareció ningún grupo nuevo; al enviar el octavo se abrió G-ING-A1-3, Origen *Automático*, 8/10, y los 8 quedaron *Inscrito* | Sí |
| P7 | RF-07 | Lote con *Inscrito*, *En espera*, *Rechazado* con correo válido y con correo inválido | Cada correo válido trae el contenido de su estado y el inválido queda «Sin correo válido» | Se recibieron 19 correos a alumnos y 1 reporte. El de bienvenida de Alumno 01 trajo G-ING-A1-1 y «Lun y Mié 16:00-18:00»; el de rechazo trajo su motivo; el de espera trajo su lugar; el envío con el correo mal escrito quedó «Sin correo válido» y no detuvo el proceso | Sí |
| P8 | RF-08 | Después de un lote, y luego una ejecución sin movimientos nuevos | El reporte trae totales iguales a *Inscripciones*; sin movimientos no llega otro | Después del envío con el nombre vacío llegó un reporte que dice «Movimientos: 1 · Inscritos: 0 · En espera: 0 · Rechazados: 1», igual a la hoja. Al ejecutar `cadaCincoMinutos` otra vez sin movimientos nuevos no llegó otro reporte | Sí |
| P9 | RNF-01 | 5 envíos cronometrados | Cada correo llega en menos de 120 segundos | 9, 6, 3, 6 y 5 segundos: todos menores a 120 | Sí |
| P10 | RNF-02 | Lote de 20 con 3 errores | 17 procesados, 3 *Rechazado* y 0 errores en *Ejecuciones* | 17 *Inscrito* y 3 *Rechazado*. En el menú *Ejecuciones* todas las ejecuciones de ese lote dicen «Completada». Más tarde, con la celda `espera_para_abrir` mal escrita («8 a 6»), 3 ejecuciones fallaron con un mensaje claro; desde que se corrigió, todas completan | Sí |
| P11 | RNF-03 | Cambiar `espera_para_abrir` de 8 a 6 en *Config* y enviar 6 alumnos de un nivel lleno | El grupo nuevo se abre con 6 en espera, sin editar el código | Con el valor 6, los Alumnos 17 a 22 quedaron *Inscrito* en G-ING-A1-4, Origen *Automático*, 6/10. No se tocó el código | Sí |

## 3. Revisión de código

La lista de archivos del repositorio en GitHub, la búsqueda de las palabras `equix`, `@gmail` y `contraseña` dentro del código, y un conteo de cuántas veces se usa cada función y cada constante del archivo.

| Revisión | Sí / No | Dónde (archivo y línea) | Commit de la corrección |
|---|---|---|---|
| Hay lógica repetida en dos o más lugares | No | La validación de datos está solo en `limpiar_`, el cálculo de «en espera» solo en `enEspera_`, los mensajes solo en `mensaje_` y la lectura y escritura de hojas solo en `leerTabla_` y `escribirTabla_`. El formato de correo se define una vez (`REGEX_CORREO`); `limpiar_` lo usa para validar y `enviarCorreos_` para saber si se puede enviar | No hizo falta corregir |
| Hay archivos o código que no se usan | No | Las 23 funciones de `flujo/Codigo.gs` se usan: `configurar`, `crearFormulario` y `activarDisparadores` se ejecutan una vez al preparar; `procesarPendientes` y `cadaCincoMinutos` las ejecutan los activadores; las demás las llama otra función. Todas las constantes se usan | No hizo falta corregir |
| Las versiones del archivo coinciden con la ficha del stack | Sí | `flujo/appsscript.json` dice `"runtimeVersion":"V8"` y la ficha de `5-herramientas.md` dice V8; la pantalla *Configuración del proyecto* de Apps Script muestra «Chrome V8» habilitado | No hizo falta corregir |
| Hay páginas web, HTML o archivos de interfaz que el proyecto no pide | No | El repositorio solo tiene archivos `.md`, `.gs` y `.json`; el formulario es de Google Forms | No hizo falta corregir |
| Hay contraseñas o datos fijos escritos dentro del código | No | La búsqueda de `equix`, `@gmail` y `contraseña` en `flujo/Codigo.gs` no encontró correos ni claves; solo aparece la palabra en un comentario que dice que no hay claves. El correo del responsable, el cupo y el horario viven en la hoja *Config* | No hizo falta corregir |

Resultado: no se encontraron hallazgos, así que no hubo correcciones ni commits de corrección.
