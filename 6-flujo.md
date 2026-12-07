# Misión 6 · El flujo

Este documento describe cómo funciona la automatización del Caso 08 (*Escuela de idiomas*) ejecutándose 100 % en la nube sobre Google Workspace (Google Forms, Google Sheets, Google Apps Script y Gmail), sin requerir una computadora encendida ni páginas web externas.

## 1. Recursos en la nube del proyecto

* **Formulario de inscripción (disparador principal):** [Abrir Google Forms](https://docs.google.com/forms/d/e/1FAIpQLSesxFCQM9mb2ZzcxLG42ZfqW6jcK12Uaozo1e0LTyQTcIatEw/viewform)
* **Hoja de cálculo de control (*Config*, *Grupos*, *Inscripciones* y *Respuestas*):** [Abrir Google Sheets](https://docs.google.com/spreadsheets/d/1LNwNiPaJQ25XgX4Wr3G78rw8ehPl_tLulCzndbqWWnE/edit?gid=1708124148#gid=1708124148)
* **Código exportado y configuración en este repositorio:**
  * `flujo/Codigo.gs` (lógica completa en JavaScript V8)
  * `flujo/appsscript.json` (zona horaria `America/Mexico_City`, `runtimeVersion: "V8"`)

## 2. Disparadores configurados

En `activarDisparadores()` dentro de `flujo/Codigo.gs` se configuran dos disparadores nativos en la nube:

1. **Disparador principal por evento (`onFormSubmit`):** Ejecuta `procesarPendientes()` cada vez que un alumno envía el Formulario de Google, procesando el registro y enviando el correo de respuesta al alumno en menos de 2 minutos.
2. **Temporizador de respaldo (`timeBased().everyMinutes(5)`):** Ejecuta `cadaCincoMinutos()`, que llama a `procesarPendientes()` (para rescatar cualquier fila pendiente si hubo una falla transitoria) y a `enviarReporte()` (para enviar al responsable el resumen consolidado de movimientos nuevos sin saturar su bandeja).

Para evitar condiciones de carrera cuando llegan dos o más inscripciones simultáneas, `conCandado_()` utiliza `LockService.getScriptLock()` con espera de hasta 30 segundos (`tryLock(30000)`), asegurando que solo una ejecución modifique cupos y listas de espera a la vez.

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

* **Exportación del flujo:** El código fuente y el manifiesto del proyecto de Apps Script están respaldados en la carpeta `/flujo` (`flujo/Codigo.gs` y `flujo/appsscript.json`) y se sincronizan mediante *commits* en este repositorio cada vez que se modifica la lógica.
* **Evidencia en video:** La ejecución autónoma del flujo en la nube (envío de formulario, procesamiento automático sin intervención manual, actualización de hojas y recepción de correo) se enlaza en el `README.md` principal del repositorio.