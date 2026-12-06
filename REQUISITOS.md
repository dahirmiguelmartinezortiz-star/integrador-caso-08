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

| ID | Origen | Requisito | Se cumple si... | Prioridad |
|---|---|---|---|---|
| RF-01 | P-01 | El proceso debe iniciar solo cuando se envía el formulario, sin que una persona lo active. | Se envía el formulario y, sin abrir ni ejecutar nada, la fila aparece en *Inscripciones*. | Debe |
| RF-02 | P-01 | El proceso debe registrar cada respuesta del formulario en la hoja *Inscripciones* con un estado: Inscrito, En espera o Rechazado. | Con 20 envíos de prueba, las 20 filas quedan en *Inscripciones*, cada una con uno de esos tres estados. | Debe |
| RF-03 | P-02, R-01 | El proceso debe marcar como Rechazado, con su motivo, el envío que traiga el nombre vacío, un correo con formato inválido, o un idioma o nivel que no exista. | Con un nombre vacío, un correo mal escrito y un nivel C2, los tres quedan *Rechazado* con motivo, y los demás envíos se procesan normal. | Debe |
| RF-04 | P-04, R-03 | El proceso debe inscribir al alumno en un grupo de su idioma y nivel que tenga lugar libre. | Con grupos de cupo 3, el cuarto alumno no entra al mismo grupo; ningún grupo tiene más inscritos que su cupo. | Debe |
| RF-05 | P-04 | El proceso debe elegir, entre los grupos con lugar, el que tenga el horario que pidió el alumno. | Si el alumno pide «Lun y Mié 18:00-20:00» y ese grupo tiene lugar, queda en ese grupo y no en otro con horario distinto. | Debe |
| RF-06 | P-03, R-02 | **Restricción del caso:** el proceso debe rechazar la inscripción de un correo que ya está Inscrito o En espera en el mismo idioma y nivel. | El mismo correo envía dos veces Inglés A1 (aunque con otro horario o con mayúsculas): la segunda queda *Rechazado* y el alumno aparece una sola vez en Inglés A1. Inglés A2 con ese correo sí se acepta. | Debe |
| RF-07 | P-05, R-03 | El proceso debe dejar En espera al alumno cuando todos los grupos de su idioma y nivel están llenos. | Con los grupos de Inglés A1 llenos, el siguiente alumno de Inglés A1 queda *En espera*. | Debe |
| RF-08 | P-06, R-04 | El proceso debe abrir un grupo nuevo del mismo idioma y nivel cuando los alumnos en espera lleguen al número configurado (8 por defecto). | Con 8 en espera de Inglés A1 aparece en *Grupos* una fila nueva con Origen *Automático*; con 7 no aparece. | Debe |
| RF-09 | P-06, R-04 | El proceso debe inscribir en el grupo nuevo a los alumnos en espera de ese idioma y nivel, hasta el cupo del grupo. | Los 8 alumnos pasan a *Inscrito* en el grupo nuevo y la lista de espera de ese nivel queda en 0. | Debe |
| RF-10 | P-07, R-05 | El proceso debe enviar al alumno Inscrito un correo con su grupo y su horario. | Cada alumno *Inscrito* recibe un correo cuyo grupo y horario son iguales a los de la hoja *Grupos*. | Debe |
| RF-11 | P-07, R-05 | El proceso debe enviar al alumno En espera un correo con su lugar en la lista. | Con dos alumnos en espera del mismo nivel, el primero recibe «lugar 1» y el segundo «lugar 2». | Debe |
| RF-12 | P-07, R-05 | El proceso debe enviar al alumno Rechazado, si su correo tiene formato válido, un correo con el motivo del rechazo. | Con 20 envíos de los cuales 3 se rechazan y 1 de ellos trae el correo mal escrito, se envían 2 correos de rechazo y la fila del tercero dice «Sin correo válido». | Debe |
| RF-13 | P-08, R-06 | El proceso debe enviar al responsable un reporte con totales de inscritos, en espera y rechazados, grupos nuevos y estado de los grupos. | Después de un lote, el responsable recibe un correo cuyos totales son iguales a los de la hoja *Inscripciones*; sin movimientos nuevos no llega otro. | Debería |

## Requisitos no funcionales

| ID | Tipo | Requisito | Se cumple si... | Prioridad |
|---|---|---|---|---|
| RNF-01 | Tiempo de respuesta | El proceso debe enviar el correo al alumno en menos de 2 minutos desde que se envía el formulario. | Con 5 envíos cronometrados, cada correo llega en menos de 2 minutos. | Debe |
| RNF-02 | Fiabilidad | El proceso debe procesar el 100 % de los envíos válidos de un lote aunque otros envíos del mismo lote sean inválidos o un correo no se pueda entregar. | Con un lote de 20 envíos donde 3 son inválidos, los 17 válidos quedan *Inscrito* o *En espera*, los 3 quedan *Rechazado* y el registro de *Ejecuciones* muestra 0 errores. | Debe |
| RNF-03 | Mantenibilidad | El proceso debe leer de la hoja *Config*, y no del código, el cupo del grupo nuevo, el número de alumnos en espera que abre un grupo, el horario por defecto y el correo del responsable. | Cambiar «espera_para_abrir» de 8 a 6 en *Config* hace que el grupo nuevo se abra con 6 en espera, sin editar el código. | Debe |

## Trazabilidad (P → R → requisito)

| Proceso | Regla | Requisitos |
|---|---|---|
| P-01 | | RF-01, RF-02 |
| P-02 | R-01 | RF-03 |
| P-03 | R-02 | RF-06 |
| P-04 | R-03 | RF-04, RF-05 |
| P-05 | R-03 | RF-07 |
| P-06 | R-04 | RF-08, RF-09 |
| P-07 | R-05 | RF-10, RF-11, RF-12, RNF-01 |
| P-08 | R-06 | RF-13 |
| Todos | | RNF-02, RNF-03 |

Los criterios de cada requisito se vuelven pruebas en `7-calidad.md` y los procesos se dibujan en `4-planos.md`.

## Lo que NO se hace por ahora (Won't)

Cancelaciones o cambios de grupo, cobro de colegiaturas, reasignar un lugar cuando alguien se da de baja y recibir órdenes por mensajería. No se incluyen para mantener el alcance claro.
