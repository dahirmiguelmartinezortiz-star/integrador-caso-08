# Misión 4 · Los planos

## 1. Diagrama de casos de uso

Actores: dos personas (el alumno y el responsable de la escuela) y tres sistemas externos (el formulario de Google que dispara el proceso, el temporizador de Google que sirve de respaldo y Gmail que envía los correos).

```mermaid
flowchart LR
    alumno([Alumno])
    resp([Responsable de la escuela])
    form([Formulario de Google])
    reloj([Temporizador de Google])
    gmail([Gmail])

    subgraph SISTEMA[Sistema de inscripción automática]
        cu1((CU-01 Enviar inscripción))
        cu2((CU-02 Validar datos))
        cu3((CU-03 Verificar restricción de nivel))
        cu4((CU-04 Asignar grupo con cupo))
        cu5((CU-05 Poner en lista de espera))
        cu6((CU-06 Abrir grupo nuevo))
        cu7((CU-07 Avisar al alumno))
        cu8((CU-08 Enviar reporte))
        cu9((CU-09 Configurar parámetros y grupos))
    end

    alumno --- cu1
    form --- cu1
    reloj --- cu1
    cu1 -. incluye .-> cu2
    cu1 -. incluye .-> cu3
    cu1 -. incluye .-> cu4
    cu4 -. extiende si no hay lugar .-> cu5
    cu5 -. extiende si hay 8 en espera .-> cu6
    cu1 -. incluye .-> cu7
    cu7 --- gmail
    cu8 --- gmail
    cu8 --- resp
    cu9 --- resp
    reloj --- cu8
```

Cada caso de uso es la vista del proceso del mismo número en `3-requisitos.md` (CU-01 = P-01, CU-02 = P-02, y así hasta CU-08 = P-08). CU-09 es lo que hace el responsable para cumplir RNF-03.

| CU | Qué hace el sistema |
|---|---|
| CU-01 Enviar inscripción | Recibe lo que el alumno llenó en el formulario (o filas pendientes que encuentra el temporizador) y la registra. |
| CU-02 Validar datos | Revisa nombre, correo, idioma y nivel; los deja en su forma oficial («ingles» → «Inglés»). |
| CU-03 Verificar restricción de nivel | Rechaza si el alumno ya está inscrito o en espera en ese idioma y nivel. |
| CU-04 Asignar grupo con cupo | Busca un grupo del idioma y nivel con lugar, prefiriendo el horario pedido. |
| CU-05 Poner en lista de espera | Si todos los grupos están llenos, deja al alumno en espera con su lugar. |
| CU-06 Abrir grupo nuevo | Con el número configurado de alumnos en espera de un idioma y nivel (8 por defecto), crea el grupo y los inscribe. |
| CU-07 Avisar al alumno | Envía por Gmail el correo que corresponde: bienvenida, espera o rechazo con motivo. |
| CU-08 Enviar reporte | Manda al responsable lo que cambió y el estado de los grupos. |
| CU-09 Configurar parámetros y grupos | El responsable cambia cupos, número de espera que abre un grupo y grupos en las hojas *Config* y *Grupos*. |

## 2. Diagrama de clases

Cada clase corresponde a una hoja de datos o a un grupo de funciones del código (columna «En el código» de la tabla de abajo).

```mermaid
classDiagram
    class Alumno {
        +String nombre
        +String correo
    }
    class Inscripcion {
        +Date fecha
        +String idioma
        +String nivel
        +String horarioPedido
        +String grupo
        +String estado
        +String nota
        +String correoEnviado
        +String reportado
        +inscribir(grupo)
        +ponerEnEspera()
        +rechazar(motivo)
    }
    class Grupo {
        +String id
        +String idioma
        +String nivel
        +String horario
        +int cupo
        +int inscritos
        +String estado
        +String origen
        +hayLugar() boolean
        +agregarAlumno()
    }
    class Configuracion {
        +String escuela
        +String correoResponsable
        +int cupoGrupoNuevo
        +int esperaParaAbrir
        +String horarioGrupoNuevo
        +leer()
        +validar()
    }
    class ProcesadorInscripciones {
        +procesarPendientes()
        +validarDatos(datos)
        +verificarRestriccion(inscripcion)
        +asignarGrupo(inscripcion)
        +abrirGrupoNuevo(idioma, nivel)
    }
    class ServicioCorreo {
        +armarMensaje(inscripcion)
        +enviarCorreos()
        +enviarReporte()
    }

    Alumno "1" --> "0..*" Inscripcion : hace
    Grupo "1" --> "0..*" Inscripcion : recibe
    ProcesadorInscripciones ..> Inscripcion : decide estado
    ProcesadorInscripciones ..> Grupo : asigna y crea
    ProcesadorInscripciones ..> Configuracion : lee parámetros
    ServicioCorreo ..> Inscripcion : avisa
    ServicioCorreo ..> Grupo : horario del grupo
    ServicioCorreo ..> Configuracion : responsable y escuela
```

| Clase | En el código (`flujo/Codigo.gs`) |
|---|---|
| Alumno | Campos nombre y correo de cada fila de *Inscripciones*. |
| Inscripcion | Hoja *Inscripciones*; funciones `registrar_`, `inscribir_`, `rechazar_`. |
| Grupo | Hoja *Grupos*; `abrirGrupo_` (crea grupos), el cálculo de lugares en `registrar_` y el conteo de inscritos en `inscribir_`. |
| Configuracion | Hoja *Config*; función `leerConfig_`. |
| ProcesadorInscripciones | `procesarPendientes`, `ejecutarLote_`, `limpiar_`, `registrar_`, `abrirGrupo_`. |
| ServicioCorreo | `mensaje_`, `enviarCorreos_`, `reportar_`, `textoReporte_`. |

## 3. Tabla de trazabilidad

Pasos del flujo (se dibujan en `6-flujo.md`): 1. Llega la inscripción · 2. Leer lo pendiente · 3. Validar datos · 4. Revisar restricción de nivel · 5. Revisar cupo y asignar grupo · 6. Poner en lista de espera · 7. ¿Hay 8 en espera? Abrir grupo nuevo · 8. Avisar al alumno · 9. Reportar al responsable.

El hilo completo es: proceso y regla (de `3-requisitos.md`) → requisito → caso de uso → clase → paso del flujo.

| Requisito | Proceso y regla | Caso de uso | Clase | Paso del flujo |
|---|---|---|---|---|
| RF-01 | P-01 | CU-01 Enviar inscripción | Alumno, Inscripcion, ProcesadorInscripciones | 1. Llega la inscripción · 2. Leer lo pendiente |
| RF-02 | P-02, R-01 | CU-02 Validar datos | ProcesadorInscripciones, Inscripcion | 3. Validar datos |
| RF-03 | P-03, R-02 | CU-03 Verificar restricción de nivel | ProcesadorInscripciones, Inscripcion | 4. Revisar restricción de nivel |
| RF-04 | P-04, R-03 | CU-04 Asignar grupo con cupo | Grupo, ProcesadorInscripciones | 5. Revisar cupo y asignar grupo |
| RF-05 | P-05, R-03 | CU-05 Poner en lista de espera | Inscripcion, ProcesadorInscripciones | 6. Poner en lista de espera |
| RF-06 | P-06, R-04 | CU-06 Abrir grupo nuevo | Grupo, Inscripcion, ProcesadorInscripciones | 7. ¿Hay 8 en espera? Abrir grupo nuevo |
| RF-07 | P-07, R-05 | CU-07 Avisar al alumno | ServicioCorreo, Inscripcion, Grupo | 8. Avisar al alumno |
| RF-08 | P-08, R-06 | CU-08 Enviar reporte | ServicioCorreo, Inscripcion, Grupo | 9. Reportar al responsable |
| RNF-01 | P-07 | CU-01 a CU-07 | ProcesadorInscripciones, ServicioCorreo | 1 a 8 (medido de principio a fin) |
| RNF-02 | Todos | CU-02 Validar datos, CU-07 Avisar al alumno | ProcesadorInscripciones, ServicioCorreo | 3. Validar datos · 8. Avisar al alumno |
| RNF-03 | Todos | CU-09 Configurar parámetros y grupos | Configuracion | 2. Leer lo pendiente (lee *Config*) · 7. ¿Hay 8 en espera? Abrir grupo nuevo |

Revisión de la regla «ningún requisito sin caso de uso, ninguna clase sin requisito»: los 11 requisitos (8 funcionales y 3 no funcionales) tienen al menos un caso de uso, y las 6 clases aparecen en al menos un requisito (Alumno en RF-01; Inscripcion en RF-01, RF-02, RF-03, RF-05, RF-06, RF-07 y RF-08; Grupo en RF-04, RF-06, RF-07 y RF-08; Configuracion en RNF-03; ProcesadorInscripciones en RF-01 a RF-06; ServicioCorreo en RF-07 y RF-08). Los 8 procesos (P-01 a P-08) y las 6 reglas (R-01 a R-06) aparecen en al menos un requisito.
