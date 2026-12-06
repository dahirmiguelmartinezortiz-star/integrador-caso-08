# Misión 3 · Lo que debe hacer

El cliente pidió «que las inscripciones se acomoden solas». Eso es muy general, así que el equipo lo convirtió en procesos, reglas y requisitos que se pueden probar.

## Supuestos que se confirman con el docente (cliente)

1. «Mismo nivel» se entiende como **mismo idioma y mismo nivel** (por ejemplo, Inglés A1). Estar en Inglés A1 e Inglés A2, o en Inglés A1 y Francés A1, sí se permite.
2. El «alumno» se identifica por su **correo electrónico**.
3. La lista de espera cuenta **por idioma y nivel**: con 8 esperando Inglés A1 se abre un grupo de Inglés A1.
4. El horario del grupo nuevo es el que más pidieron los alumnos que esperaban; si nadie pidió horario, se usa un horario por defecto.
5. El cupo de un grupo nuevo es un parámetro de la escuela (por defecto 10).

## Procesos (P)

| ID | Proceso | Entra | Sale |
|---|---|---|---|
| P-01 | Recibir la inscripción | Respuesta del formulario | Fila en *Inscripciones* |
| P-02 | Validar los datos | Nombre, correo, idioma y nivel | Datos válidos, o rechazo con motivo |
| P-03 | Revisar que el alumno no esté ya en ese idioma y nivel | Correo, idioma y nivel | Continúa, o rechazo |
| P-04 | Asignar grupo con lugar | Idioma, nivel y horario pedido | Alumno *Inscrito* en un grupo |
| P-05 | Poner en lista de espera | Alumno sin grupo con lugar | Alumno *En espera* con su lugar |
| P-06 | Abrir un grupo nuevo | Alumnos en espera del mismo idioma y nivel | Grupo nuevo con esos alumnos inscritos |
| P-07 | Avisar al alumno | Estado final del alumno | Un correo al alumno |
| P-08 | Reportar al responsable | Movimientos del lote | Un correo de reporte |

## Reglas (R)

| ID | Regla | Qué pasa si no se cumple |
|---|---|---|
| R-01 | El nombre no puede estar vacío, el correo debe tener formato de correo, y el idioma y el nivel deben existir en la hoja *Grupos*. | El envío queda *Rechazado* con su motivo. |
| R-02 | Un correo no puede estar *Inscrito* ni *En espera* dos veces en el mismo idioma y nivel. | La segunda inscripción queda *Rechazado*. |
| R-03 | Un grupo no puede tener más inscritos que su cupo. | El alumno pasa a otro grupo con lugar o, si no hay, a *En espera*. |
| R-04 | Cuando los alumnos en espera de un mismo idioma y nivel llegan al número configurado (8 por defecto), se abre un grupo nuevo. | Mientras no lleguen a ese número, siguen *En espera*. |
| R-05 | Cada alumno recibe un solo correo, con su estado final. | Si el correo falla, se anota el motivo y el proceso continúa. |
| R-06 | El reporte solo incluye movimientos que no se habían reportado. | Si no hay movimientos nuevos, no se envía reporte. |

## Requisitos funcionales

Se escribieron con la fórmula «El proceso debe [verbo] [qué] [condición medible]» y se priorizaron con MoSCoW (Debe = *Must*, Debería = *Should*, Podría = *Could*).

| ID | Origen | Requisito | Se cumple si... | Prioridad |
|---|---|---|---|---|
| **RF-01** | P-01 | El proceso debe registrar en *Inscripciones*, sin intervención manual, cada envío del formulario con un estado: *Inscrito*, *En espera* o *Rechazado*. | Se envía el formulario y, sin abrir ni ejecutar nada, la fila aparece en *Inscripciones*; con 20 envíos de prueba, las 20 filas quedan con uno de los tres estados. | Debe |
| **RF-02** | P-02, R-01 | El proceso debe rechazar, con su motivo, los envíos con nombre vacío, correo inválido o idioma o nivel inexistente. | Con un nombre vacío, un correo inválido y un nivel C2, los 3 quedan *Rechazado* con su motivo y los demás envíos siguen su curso. | Debe |
| **RF-03** | P-03, R-02 | **Restricción del caso:** el proceso debe rechazar la inscripción si el correo ya figura como *Inscrito* o *En espera* en el mismo idioma y nivel, y aceptar otro nivel u otro idioma. | Si el mismo correo envía dos veces Inglés A1 (aunque cambie el horario o las mayúsculas), la segunda queda *Rechazado* y aparece una sola vez en Inglés A1; un envío de Inglés A2 con ese correo sí se acepta. | Debe |
| **RF-04** | P-04, R-03 | El proceso debe asignar al alumno un grupo del idioma y nivel pedidos que tenga cupo disponible, prefiriendo el horario que pidió. | Con grupos de cupo 3, el 4.º alumno no entra al mismo grupo y ningún grupo supera su cupo; si el alumno pide «Lun y Mié 18:00-20:00» y ese grupo tiene lugar, queda en ese horario. | Debe |
| **RF-05** | P-05, R-03 | El proceso debe dejar *En espera* al alumno cuando todos los grupos de su idioma y nivel están llenos. | Con los grupos de Inglés A1 llenos, el siguiente alumno válido de Inglés A1 queda *En espera*. | Debe |
| **RF-06** | P-06, R-04 | El proceso debe abrir un grupo nuevo del mismo idioma y nivel con los alumnos en espera, cuando estos lleguen al número configurado (8 por defecto), hasta el cupo del grupo. | Con 7 en espera de Inglés A1 no se abre grupo; con 8 aparece en *Grupos* una fila nueva con Origen *Automático*, esos 8 quedan *Inscrito* en ella y la lista de espera de ese idioma y nivel queda en 0. | Debe |
| **RF-07** | P-07, R-05 | El proceso debe avisar por correo a cada alumno su resultado final: grupo y horario si quedó *Inscrito*, lugar en la lista si quedó *En espera*, o el motivo si quedó *Rechazado* y su correo es válido. | Con un lote que incluya *Inscrito*, *En espera* (lugares 1 y 2) y *Rechazado* (con correo válido y con correo inválido), cada correo válido recibe el contenido de su estado y el inválido queda marcado «Sin correo válido» sin detener el proceso. | Debe |
| **RF-08** | P-08, R-06 | El proceso debe enviar al responsable un reporte con totales y estado de los grupos solo cuando haya movimientos nuevos sin reportar. | Después de procesar un lote, el responsable recibe un reporte cuyos totales coinciden con *Inscripciones*; si no hay movimientos nuevos, no llega otro correo. | Debería |

## Requisitos no funcionales

| ID | Tipo | Requisito | Se cumple si... | Prioridad |
|---|---|---|---|---|
| **RNF-01** | Tiempo de respuesta | El proceso debe enviar el correo al alumno en menos de 2 minutos desde que se envía el formulario. | En 5 envíos cronometrados, cada correo llega en menos de 2 minutos. | Debe |
| **RNF-02** | Fiabilidad | El proceso debe procesar el 100 % de los envíos válidos de un lote aunque haya registros inválidos o falle el envío de algún correo. | En un lote de 20 envíos con 3 inválidos, los 17 válidos quedan *Inscrito* o *En espera*, los 3 quedan *Rechazado* y el registro de *Ejecuciones* muestra 0 errores. | Debe |
| **RNF-03** | Mantenibilidad | El proceso debe leer de la hoja *Config*, y no del código, el cupo del grupo nuevo, el número de alumnos en espera que abre un grupo, el horario por defecto y el correo del responsable. | Cambiar el umbral de espera de 8 a 6 en *Config* abre el grupo nuevo al llegar a 6 sin modificar el código. | Debe |

## Trazabilidad (P → R → requisito)

| Proceso | Regla | Requisitos |
|---|---|---|
| P-01 | | RF-01 |
| P-02 | R-01 | RF-02 |
| P-03 | R-02 | RF-03 |
| P-04 | R-03 | RF-04 |
| P-05 | R-03 | RF-05 |
| P-06 | R-04 | RF-06 |
| P-07 | R-05 | RF-07, RNF-01 |
| P-08 | R-06 | RF-08 |
| Todos | | RNF-02, RNF-03 |

Los criterios de cada requisito se vuelven pruebas en `7-calidad.md` y los procesos se dibujan en `4-planos.md`.

## Lo que NO se hace por ahora (Won't)

Cancelaciones o cambios de grupo, cobro de colegiaturas, reasignar un lugar cuando alguien se da de baja y recibir órdenes por mensajería. No se incluyen para mantener el alcance claro.
