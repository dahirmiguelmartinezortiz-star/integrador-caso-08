# Misión 3 · Lo que debe hacer

El cliente pidió «que las inscripciones se acomoden solas». Eso es muy general, así que el equipo lo convirtió en requisitos que se pueden probar. Se escribieron con el formato visto en la Unidad 3: «El sistema debe [acción] [condición medible]» y se priorizaron con MoSCoW (Debe = *Must*, Debería = *Should*, Podría = *Could*).

## Supuestos que se confirman con el docente (cliente)

1. «Mismo nivel» se entiende como **mismo idioma y mismo nivel** (por ejemplo, Inglés A1). Estar en Inglés A1 e Inglés A2, o en Inglés A1 y Francés A1, sí se permite.
2. El «alumno» se identifica por su **correo electrónico**.
3. La lista de espera cuenta **por idioma y nivel**: con 8 esperando Inglés A1 se abre un grupo de Inglés A1.
4. El horario del grupo nuevo es el que más pidieron los alumnos que esperaban; si nadie pidió horario, se usa un horario por defecto.
5. El cupo de un grupo nuevo es un parámetro de la escuela (por defecto 10).

## Requisitos funcionales

| ID | Requisito | Se cumple si... | Prioridad |
|---|---|---|---|
| RF-01 | El sistema debe recibir cada inscripción que llega por el formulario y registrarla, sin que una persona intervenga. | Con 20 envíos de prueba, los 20 quedan en la hoja *Inscripciones* con un estado (Inscrito, En espera o Rechazado). | Debe |
| RF-02 | El sistema debe validar nombre, correo, idioma y nivel, y rechazar los datos inválidos explicando el motivo. | Con un correo mal escrito, un nivel que no existe (C2) y un nombre vacío, los tres quedan *Rechazado* con su motivo y los demás envíos se procesan normal. | Debe |
| RF-03 | El sistema debe revisar el cupo del grupo y, si hay lugar, inscribir al alumno en un grupo de su idioma y nivel, prefiriendo el horario que pidió. | Con grupos de cupo 3, el cuarto alumno no entra al mismo grupo; ningún grupo tiene más inscritos que su cupo. | Debe |
| RF-04 | **Restricción del caso:** el sistema no debe permitir que un alumno quede en dos grupos del mismo idioma y nivel (ni inscrito ni en espera). | El mismo correo envía dos veces Inglés A1 (aunque con otro horario o con mayúsculas): la segunda queda *Rechazado*, y ese alumno aparece una sola vez inscrito en Inglés A1. Inglés A2 con ese mismo correo sí se acepta. | Debe |
| RF-05 | El sistema debe enviar al alumno inscrito un correo de bienvenida con su grupo y su horario. | Cada alumno *Inscrito* recibe un correo cuyo grupo y horario coinciden con la hoja *Grupos*. | Debe |
| RF-06 | Si no hay lugar, el sistema debe poner al alumno en lista de espera y avisarle qué lugar ocupa. | Con los grupos llenos, el siguiente alumno queda *En espera* y su correo dice «lugar 1»; el siguiente, «lugar 2». | Debe |
| RF-07 | Cuando haya 8 alumnos en espera del mismo idioma y nivel, el sistema debe abrir un grupo nuevo, inscribirlos en él y avisarles su horario. | Con 8 en espera de Inglés A1: aparece un grupo nuevo (Origen *Automático*) en *Grupos*, los 8 pasan a *Inscrito* en él y cada uno recibe un correo de bienvenida; la lista de espera de ese nivel queda en 0. | Debe |
| RF-08 | El sistema debe enviar al responsable de la escuela un reporte de lo que procesó: inscritos, en espera, rechazados, grupos nuevos y estado de los grupos. | Después de procesar un lote, el responsable recibe un correo cuyos totales coinciden con la hoja *Inscripciones*; si no hubo cambios, no se envía otro. | Debería |

## Requisitos no funcionales

| ID | Requisito | Se cumple si... | Prioridad |
|---|---|---|---|
| RNF-01 | **Eficiencia.** El sistema debe procesar una inscripción y avisar al alumno en menos de 2 minutos desde que se envía el formulario. | Con 5 envíos cronometrados, cada correo al alumno llega en menos de 2 minutos. | Debe |
| RNF-02 | **Fiabilidad.** El proceso debe seguir funcionando aunque algún envío traiga datos erróneos o un correo no se pueda entregar. | Con un lote de 20 envíos donde 3 traen errores, los 17 válidos se procesan, los 3 quedan *Rechazado* y el registro de *Ejecuciones* no muestra errores. | Debe |
| RNF-03 | **Mantenibilidad.** Los parámetros del negocio (cupo del grupo nuevo, cuántos en espera abren un grupo, horario por defecto y correo del responsable) deben poder cambiarse en la hoja *Config* sin editar el código. | Cambiar «espera_para_abrir» de 8 a 6 en *Config* hace que el grupo nuevo se abra con 6 en espera, sin tocar el código. | Debe |

## Lo que NO se hace por ahora (Won't)

Cancelaciones o cambios de grupo, cobro de colegiaturas, reasignar un lugar cuando alguien se da de baja y recibir órdenes por mensajería. No se incluyen para mantener el alcance claro.
