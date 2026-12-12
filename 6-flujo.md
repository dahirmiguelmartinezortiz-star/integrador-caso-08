# Misión 6 · Prueba de funcionamiento

Este documento describe cómo funciona la automatización del Caso 08 (*Escuela de idiomas*) ejecutándose 100 % en la nube sobre Google Workspace (Google Forms, Google Sheets, Google Apps Script y Gmail), sin requerir una computadora encendida ni páginas web externas.

## 1. Recursos en la nube del proyecto

* **Formulario de inscripción (disparador principal):** [Abrir Google Forms](https://docs.google.com/forms/d/e/1FAIpQLSesxFCQM9mb2ZzcxLG42ZfqW6jcK12Uaozo1e0LTyQTcIatEw/viewform)
* **Hoja de cálculo de control (*Config*, *Grupos*, *Inscripciones* y *Form_Responses*):** [Abrir Google Sheets](https://docs.google.com/spreadsheets/d/1LNwNiPaJQ25XgX4Wr3G78rw8ehPl_tLulCzndbqWWnE/edit?gid=1708124148#gid=1708124148)
* **Código exportado y configuración en este repositorio:**
  * `flujo/Codigo.gs` (lógica completa en JavaScript V8)
  * `flujo/appsscript.json` (zona horaria `America/Mexico_City`, `runtimeVersion: "V8"`)

## 2. Disparadores configurados

En `activarDisparadores()` dentro de `flujo/Codigo.gs` se configuran dos disparadores nativos en la nube:

1. **Disparador principal por evento (`onFormSubmit`):** Ejecuta `procesarPendientes()` cada vez que un alumno envía el Formulario de Google, procesando el registro y enviando el correo de respuesta al alumno (el tiempo medido está en `7-calidad.md`).
2. **Temporizador de respaldo (`timeBased().everyMinutes(5)`):** Ejecuta `cadaCincoMinutos()`, que llama a `procesarPendientes()` (para rescatar cualquier fila pendiente si hubo una falla transitoria) y a `enviarReporte()` (para enviar al responsable el resumen consolidado de movimientos nuevos sin saturar su bandeja).

Para evitar condiciones de carrera cuando llegan dos o más inscripciones simultáneas, `conCandado_()` utiliza `LockService.getScriptLock()` con espera de hasta 30 segundos (`tryLock(30000)`), asegurando que solo una ejecución modifique cupos y listas de espera a la vez.

**El respaldo y las cuotas.** El temporizador de 5 minutos solo recoge filas que no pasaron por el formulario o que fallaron, y envía el reporte; si no hay nada pendiente, termina en pocos segundos (la duración de cada ejecución se ve en el menú *Ejecuciones* de Apps Script). Son 288 ejecuciones al día como máximo, muy por debajo del límite diario de tiempo de activadores de Google. El límite que sí hay que cuidar es el de correos: 100 destinatarios al día en una cuenta Gmail normal; si se agota, el código anota «No enviado» en la columna *Correo enviado* y sigue con el siguiente alumno.

## 3. Diagrama del flujo (Mermaid)

Los 9 pasos numerados coinciden directamente con la tabla de trazabilidad en `4-planos.md`:

```mermaid
flowchart TD
    A([1. Llega la inscripción<br/>Trigger onFormSubmit / Respaldo 5 min]) --> B[2. Leer lo pendiente y validar Config<br/>conCandado_ / leerConfig_ / hojaRespuestas_]
    B --> C{¿Hay filas sin<br/>sello Procesado?}
    C -- No --> Z1([Fin sin cambios])
    C -- Sí --> D[3. Validar y normalizar datos<br/>limpiar_: nombre >= 3, correo válido,<br/>idioma y nivel existen en Grupos]
    D --> E{¿Datos válidos?}
    E -- No --> E1[Marcar Rechazado con motivo<br/>rechazar_]
    E -- Sí --> F[4. Revisar restricción de nivel<br/>¿Correo ya Inscrito o En espera<br/>en mismo idioma y nivel?]
    F --> G{¿Ya está en ese<br/>idioma y nivel?}
    G -- Sí --> G1[Marcar Rechazado por duplicado<br/>rechazar_]
    G -- No --> H[5. Revisar cupo y asignar grupo<br/>Buscar grupo abierto con horario pedido<br/>o primer grupo abierto del nivel]
    H --> I{¿Hay grupo<br/>con cupo?}
    I -- Sí --> I1[Inscribir en grupo e incrementar Inscritos<br/>inscribir_]
    I -- No --> J[6. Poner en lista de espera<br/>Estado = En espera]
    J --> K{7. ¿Alumnos en espera del<br/>idioma y nivel >= espera_para_abrir<br/>8 por defecto?}
    K -- Sí --> K1[Abrir grupo nuevo automático<br/>abrirGrupo_: horario masPedido_,<br/>inscribir hasta cupo_grupo_nuevo]
    K -- No --> L
    E1 --> L
    G1 --> L
    I1 --> L
    K1 --> L[Actualizar hojas Grupos e Inscripciones<br/>y marcar filas como Procesado]
    L --> M[8. Avisar a cada alumno afectado<br/>enviarCorreos_ / mensaje_<br/>1 correo por alumno según estado final]
    M --> N[9. Reportar al responsable en ciclo cada 5 min<br/>cadaCincoMinutos -> reportar_ / textoReporte_<br/>Solo si hay filas con Reportado vacío]
    N --> Z2([Fin del ciclo en la nube])
```

## 4. Detalle de pasos, decisiones y reglas del caso

| Paso | Función en `Codigo.gs` | Qué hace y cómo cumple las reglas |
|---|---|---|
| **1. Disparador** | `activarDisparadores()`, `procesarPendientes()`, `cadaCincoMinutos()` | Arranca al enviarse el formulario (`onFormSubmit`) para atender al alumno de inmediato y cada 5 minutos como respaldo y envío de reporte. |
| **2. Lectura y candado** | `conCandado_()`, `ejecutarLote_()`, `leerConfig_()` | Bloquea ejecuciones simultáneas (`LockService`), lee parámetros desde *Config* (`escuela`, `correo_responsable`, `cupo_grupo_nuevo`, `espera_para_abrir`, `horario_grupo_nuevo`), valida que sean mayores a 0 y que `cupo_grupo_nuevo >= espera_para_abrir`, y filtra filas sin marcar en la columna `Procesado`. |
| **3. Validación** | `limpiar_()` | Verifica que el nombre tenga al menos 3 caracteres, el correo cumpla `REGEX_CORREO` y el idioma/nivel existan en *Grupos* (normalizando acentos y mayúsculas, p. ej. `"ingles"` → `"Inglés"`). Si falla, marca *Rechazado* con el motivo exacto. |
| **4. Restricción del caso** | `registrar_()` | Revisa si el mismo correo ya tiene estado *Inscrito* o *En espera* en el **mismo idioma y nivel**. Si existe, rechaza la solicitud explicando la regla; si es otro nivel u otro idioma, permite continuar. |
| **5. Asignación de cupo** | `registrar_()`, `inscribir_()` | Filtra grupos del idioma y nivel con `Inscritos < Cupo`. Prioriza el grupo que coincida con el horario pedido; si no está disponible, asigna el primer grupo abierto. Incrementa `Inscritos` y actualiza el estado del grupo a `Lleno` cuando `Inscritos >= Cupo`. |
| **6. Lista de espera** | `registrar_()` | Si ningún grupo del idioma y nivel tiene lugar libre, registra al alumno con estado `En espera`. |
| **7. Apertura automática** | `abrirGrupo_()`, `masPedido_()` | Cuenta los alumnos en espera del mismo idioma y nivel. Al alcanzar `espera_para_abrir` (8 por defecto), crea un nuevo grupo (`Origen = Automático`, ID `G-IDI-NIV-N`) con el horario más solicitado por ese lote (o `horario_grupo_nuevo` por defecto) e inscribe hasta `cupo_grupo_nuevo` alumnos que estaban esperando. |
| **8. Aviso al alumno** | `enviarCorreos_()`, `mensaje_()` | Envía un único correo por alumno afectado: bienvenida con ID de grupo y horario (*Inscrito*), lugar en fila (*En espera*), o motivo (*Rechazado*, si su correo es válido; si no, registra `Sin correo válido` y continúa sin detener el lote). |
| **9. Reporte final** | `cadaCincoMinutos()`, `reportar_()`, `textoReporte_()` | En el ciclo cada 5 minutos filtra movimientos con `Reportado` vacío. Si hay movimientos nuevos, envía un resumen al `correo_responsable` (totales, grupos nuevos abiertos, rechazados y ocupación de grupos) y marca las filas como `Reportado = Sí`. Si no hay movimientos nuevos, no envía correo. |

## 5. Control de versiones y evidencia en la nube

* **Exportación del flujo:** El código fuente y el manifiesto del proyecto de Apps Script están respaldados en la carpeta `/flujo` (`flujo/Codigo.gs` y `flujo/appsscript.json`) y se sincronizan con `clasp` (`clasp pull` / `clasp push`), excluyendo `.clasp.json` y `.clasprc.json` en `.gitignore` para evitar publicar credenciales locales.
* **Evidencia en video:** La ejecución autónoma del flujo en la nube (partiendo de 7 alumnos `En espera` en *Francés A1* con `espera_para_abrir = 8`, el envío del 8.º alumno que abre `G-FRA-A1-2` automáticamente, el rechazo por duplicidad al reenviar el mismo correo/idioma/nivel, los correos/reporte en Gmail y el cierre en *Grupos* e *Inscripciones*) está enlazada en la sección 9 y en el `README.md`.

## 6. Datos de prueba (inventados)

### Hoja *Config*

| Parámetro | Valor |
|---|---|
| escuela | Verbo Idiomas |
| correo_responsable | proyectos.equix@gmail.com |
| cupo_grupo_nuevo | 10 |
| espera_para_abrir | 8 |
| horario_grupo_nuevo | Sábados 09:00-11:00 |

### Hoja *Grupos* (cupos chicos para ver el efecto con pocos envíos)

| ID | Idioma | Nivel | Horario | Cupo | Inscritos |
|---|---|---|---|---|---|
| G-ING-A1-1 | Inglés | A1 | Lun y Mié 16:00-18:00 | 3 | 0 |
| G-ING-A1-2 | Inglés | A1 | Mar y Jue 18:00-20:00 | 3 | 0 |
| G-ING-A2-1 | Inglés | A2 | Lun y Mié 18:00-20:00 | 3 | 0 |
| G-FRA-A1-1 | Francés | A1 | Vie 16:00-19:00 | 3 | 0 |
| G-ALE-A1-1 | Alemán | A1 | Sáb 09:00-12:00 | 3 | 0 |

### Los 20 envíos (todos los correos con «+aNN» llegan a la bandeja de proyectos.equix@gmail.com)

| # | Nombre | Correo | Idioma | Nivel | Horario preferido |
|---|---|---|---|---|---|
| 1 | Alumno 01 | proyectos.equix+a01@gmail.com | Inglés | A1 | Lun y Mié 16:00-18:00 |
| 2 | Alumno 02 | proyectos.equix+a02@gmail.com | Inglés | A1 | Lun y Mié 16:00-18:00 |
| 3 | Alumno 03 | proyectos.equix+a03@gmail.com | Inglés | A1 | Lun y Mié 16:00-18:00 |
| 4 | Alumno 04 | proyectos.equix+a04@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 5 | Alumno 05 | proyectos.equix+a05@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 6 | Alumno 06 | proyectos.equix+a06@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 7 | Alumno 07 | proyectos.equix+a07@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 8 | Alumno 08 | proyectos.equix+a08@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 9 | Alumno 09 | proyectos.equix+a09@gmail.com | Inglés | A1 | Lun y Mié 16:00-18:00 |
| 10 | Alumno 10 | proyectos.equix+a10@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 11 | Alumno 11 | proyectos.equix+a11@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 12 | Alumno 12 | proyectos.equix+a12@gmail.com | Inglés | A1 | Lun y Mié 16:00-18:00 |
| 13 | Alumno 13 | proyectos.equix+a13@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 14 | Alumno 14 | proyectos.equix+a14@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 15 | Alumno 15 | correo-mal-escrito | Inglés | A1 | Lun y Mié 16:00-18:00 |
| 16 | Alumno 16 | proyectos.equix+a16@gmail.com | Inglés | C2 | Lun y Mié 16:00-18:00 |
| 17 | Alumno 01 (repetido) | proyectos.equix+a01@gmail.com | Inglés | A1 | Mar y Jue 18:00-20:00 |
| 18 | Alumno 18 | proyectos.equix+a18@gmail.com | Francés | A1 | Vie 16:00-19:00 |
| 19 | Alumno 01 otro nivel | proyectos.equix+a01@gmail.com | Inglés | A2 | Lun y Mié 18:00-20:00 |
| 20 | alumno 20 | PROYECTOS.EQUIX+A20@gmail.com | aleman | ` a1` | sab 09:00-12:00 |

### Resultado esperado

| Envíos | Resultado esperado |
|---|---|
| 1 a 3 | Inscritos en G-ING-A1-1 (su horario); queda llena (3/3). |
| 4 a 6 | Inscritos en G-ING-A1-2 (su horario); queda llena (3/3). |
| 7 a 14 | Los 8 quedan en lista de espera de Inglés A1 y, al llegar el 14, se abre **G-ING-A1-3** (Origen *Automático*, horario «Mar y Jue 18:00-20:00», el más pedido) con los 8 inscritos (8/10). |
| 15 | Rechazado: correo no válido (no se le puede mandar correo). |
| 16 | Rechazado: el nivel C2 no existe para Inglés. |
| 17 | Rechazado: ya está inscrito en Inglés A1 (restricción del caso). |
| 18 | Inscrito en G-FRA-A1-1. |
| 19 | Inscrito en G-ING-A2-1 (otro nivel sí se permite). |
| 20 | Inscrito en G-ALE-A1-1 (se normaliza «aleman», ` a1` y el horario). |

Totales: 17 inscritos, 0 en espera, 3 rechazados, 1 grupo nuevo, 19 correos a alumnos (el del envío 15 no se manda por no tener correo válido) y 1 reporte al responsable.

Resultado obtenido: el 6 de diciembre de 2026 se pegaron estos 20 envíos en la hoja de respuestas y el proceso dejó 17 *Inscrito*, 0 *En espera* y 3 *Rechazado*, abrió el grupo `G-ING-A1-3` con 8/10 inscritos y mandó 19 correos a alumnos y 1 reporte, igual que la tabla de arriba. En la validación final con umbral `espera_para_abrir = 8`, se demostró en video el paso de 7 a 8 alumnos en espera en *Francés A1* abriendo `G-FRA-A1-2` (8/10) y el rechazo del envío duplicado. La comparación de cada prueba está en `7-calidad.md`.

## 7. Cómo se hizo la prueba

La preparación se hace una sola vez: crear la hoja de cálculo, sincronizar `flujo/Codigo.gs` y `flujo/appsscript.json` mediante `clasp`, ejecutar `configurar`, llenar *Config* y *Grupos* con los datos de arriba, ejecutar `crearFormulario` y ejecutar `activarDisparadores`. Después se envían los datos de prueba por el formulario o se pegan en la hoja de respuestas y no se vuelve a tocar nada: el proceso se dispara solo y llega hasta el reporte.

## 8. Registro de cambios del flujo

Cada vez que se modifica el código en Apps Script se sincroniza localmente con `clasp pull` hacia `flujo/Codigo.gs` y se registra mediante *commits* en el repositorio.

| Fecha | Cambio | Commit |
|---|---|---|
| 6 dic 2026 | Primera versión del flujo | `270af14` |
| 11 dic 2026 | Corrección del reporte de grupos nuevos y sincronización con `clasp` | `4dba30d` |

## 9. Video

Video: https://drive.google.com/file/d/1zG3IdYD2vYGtiU-B_BIiSFqSu3AOVrxz/view?usp=sharing