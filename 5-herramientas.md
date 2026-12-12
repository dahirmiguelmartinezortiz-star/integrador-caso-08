# Misión 5 · Las herramientas

Esta decisión se tomó antes de escribir código. El flujo debe correr en la nube, dispararse solo y guardar su código o su export en GitHub.

## 1. Comparación de 3 opciones

- **Opción A:** Google Apps Script con Google Forms, Google Sheets y Gmail (del catálogo).
- **Opción B:** Power Automate con Microsoft Forms, Excel en OneDrive y Outlook (del catálogo).
- **Opción C:** n8n Cloud, versión de prueba, con Google Sheets y Gmail (del catálogo).

Se calificó de 1 a 5 y se multiplicó por el peso. El último criterio es propio del caso 08.

| Criterio | Peso | A: Apps Script | B: Power Automate | C: n8n Cloud |
|---|---|---|---|---|
| Cumple la restricción del caso (un alumno no queda en dos grupos del mismo idioma y nivel) | 3 | 5 | 3 | 4 |
| Corre en la nube, sin mi computadora encendida | 3 | 5 | 5 | 5 |
| Tiene el disparador que necesito (formulario, hora) | 3 | 5 | 5 | 4 |
| La sabemos usar o aprender en el tiempo del proyecto | 2 | 5 | 2 | 2 |
| Es gratis o su versión de prueba alcanza | 1 | 5 | 3 | 2 |
| Se puede exportar y guardar en el repositorio | 1 | 4 | 3 | 5 |
| **Propio del caso:** evita pasarse del cupo si llegan dos inscripciones al mismo tiempo | 3 | 5 | 3 | 3 |
| **Total ponderado** | | **79** | **58** | **59** |

Cuentas: A = 15 + 15 + 15 + 10 + 5 + 4 + 15 = 79. B = 9 + 15 + 15 + 4 + 3 + 3 + 9 = 58. C = 12 + 15 + 12 + 4 + 2 + 5 + 9 = 59.

### Por qué esas calificaciones

- **Restricción del caso.** En Apps Script la lógica (revisar cupo, buscar si el alumno ya está en ese idioma y nivel, abrir el grupo cuando hay 8 en espera por defecto, número configurable en la hoja *Config*) se programa completa en JavaScript. En Power Automate se arma con condiciones y ciclos que suman muchos pasos para este caso (3). En n8n se resuelve con un nodo de código, pero igual necesita una hoja externa para guardar los datos (4).
- **Nube.** Las tres corren en servidores de Google, Microsoft o n8n; ninguna necesita nuestra computadora.
- **Disparador.** Apps Script tiene el disparador «al enviarse el formulario» y el temporizador. Power Automate tiene «cuando se envía una respuesta» de Microsoft Forms. n8n no se conecta directo a Google Forms: se apoyaría en la hoja o en su propio formulario (4).
- **La sabemos usar.** Ya usamos Apps Script y Google Sheets en proyectos anteriores del curso (5). Power Automate y n8n habría que aprenderlos en pocos días (2).
- **Gratis.** Apps Script y Gmail no cobran con cuenta personal, con límites diarios (100 destinatarios de correo al día). Power Automate solo con conectores estándar y cuenta institucional de Microsoft 365, que no tenemos confirmada (3). n8n Cloud es una prueba de 14 días con 1,000 ejecuciones y después es de paga (2).
- **Exportar.** n8n exporta el flujo en JSON (5). Apps Script se sincroniza mediante `clasp pull` como archivos `.gs` y `appsscript.json` (con `.clasp.json` y `.clasprc.json` excluidos en `.gitignore`) (4). Power Automate exporta un paquete `.zip` (3).
- **Propio: cupo con envíos simultáneos.** Apps Script tiene `LockService`, que obliga a procesar uno a la vez (5). En las otras dos habría que configurar la concurrencia a mano (3).

## 2. Ficha del stack

La versión se consulta en la herramienta, no se copia de internet. Los servicios de Google no publican un número de versión; para ellos se anota la fecha en que se consultaron.

| Pieza | Tipo | Versión exacta | Qué hace en mi proyecto | Qué otra opción descarté y por qué |
|---|---|---|---|---|
| JavaScript (motor V8 de Apps Script) | Lenguaje de programación | V8 (`runtimeVersion` en `flujo/appsscript.json`) | Escribe toda la lógica: validar, revisar cupo, lista de espera, grupo nuevo, correos y reporte | Python con GitHub Actions: necesitaría otro disparador para el formulario y otra hoja de datos; JavaScript ya viene dentro de Apps Script |
| Google Apps Script | Servicio o API | Ver Configuración del proyecto: «Chrome V8»; consultado el 6 dic 2026 | Es el lugar en la nube donde corre el código, con sus disparadores y su candado (`LockService`) | Power Automate: la lógica del caso necesita muchas condiciones y ciclos, y no la sabemos usar |
| `clasp` (CLI de Apps Script) | Herramienta CLI | `3.4.1` (verificado con `clasp -v`) | Sincroniza el código y manifiesto del proyecto en `flujo/` mediante `clasp pull` y `clasp push` | Copiar y pegar archivos a mano sin CLI: no deja trazabilidad de sincronización con el proyecto en la nube |
| Google Forms | Herramienta sin código | Sin número de versión; consultado el 6 dic 2026 | Es el formulario de inscripción y el disparador del proceso | Microsoft Forms: nos obligaría a usar Power Automate |
| Google Sheets | Herramienta sin código | Sin número de versión; consultado el 6 dic 2026 | Guarda los grupos, las inscripciones y los parámetros; el responsable la consulta sin instalar nada | CSV o SQLite: se borran en la nube y no los puede ver el responsable |
| Gmail (servicio MailApp) | Servicio o API | Sin número de versión; consultado el 6 dic 2026 | Envía los correos de bienvenida, espera, rechazo y el reporte al responsable | Outlook: pide cuenta de Microsoft 365 |
| `appsscript.json` | Formato de datos | JSON; `runtimeVersion` V8 | Fija la zona horaria y la versión del motor del proyecto | Dejar la configuración por defecto: no quedaría fijada en el repositorio |
| GitHub | Servicio o API | Consultado el 6 dic 2026 | Guarda el código exportado, el tablero y los commits | GitLab: el docente pidió GitHub |
| Markdown | Formato de texto | Estándar Markdown renderizado en GitHub | Documenta cada misión, reglas, decisiones y resultados del proyecto | Documentos externos sin control de versiones: no quedan integrados al repositorio |
| Mermaid | Lenguaje de diagramas | Soporte nativo de Mermaid en GitHub Markdown | Dibuja diagramas de casos de uso, clases y flujo dentro de los `.md` | Imágenes dibujadas a mano: no se pueden revisar ni editar como texto en el repositorio |

## 3. Tres decisiones de diseño

| Decisión | Opciones | Elegimos | Consecuencia |
|---|---|---|---|
| Dónde guardar los datos | Google Sheets, CSV, SQLite | Google Sheets | El responsable consulta grupos e inscripciones sin instalar nada; no serviría si crecieran a miles de filas. |
| Cómo disparar el proceso | Solo temporizador, solo formulario, formulario más temporizador | Formulario más temporizador de respaldo cada 5 minutos | El alumno recibe respuesta en menos de 2 minutos y, si una fila se pega a mano o falla, el respaldo la procesa; a cambio se gastan más ejecuciones del límite diario de Apps Script. |
| Dónde guardar los parámetros (cupo del grupo nuevo, número de alumnos en espera que abre un grupo (8 por defecto), horario por defecto, correo del responsable) | Dentro del código, en la hoja *Config* | En la hoja *Config* | El cliente puede cambiarlos sin tocar el código (por ejemplo, de 8 a 6); si alguien deja un valor vacío, el proceso se detiene con un mensaje claro en vez de adivinar. |

## 4. Reglas de construcción 

- **Un lenguaje por necesidad:** solo JavaScript.
- **Versiones fijas:** la versión del motor está fijada en `flujo/appsscript.json` y coincide con la ficha.
- **Sin lógica repetida:** una sola función para validar, una para asignar, una para armar mensajes y una para enviar.
- **Sin páginas web:** el disparador es un Formulario de Google; el resultado llega por correo y hoja de cálculo.
- **Flujo en la nube y su código en GitHub:** el código corre en Apps Script y su copia se sincroniza en `flujo/` mediante `clasp pull` con su commit correspondiente.
- **Sin claves en el repositorio:** el proyecto no usa contraseñas ni claves de API; el correo del responsable vive en la hoja *Config*, y `.gitignore` excluye `.clasp.json` y `.clasprc.json`.
- **Nada que no se sepa explicar:** cada archivo del repositorio está en esta ficha o en las misiones.