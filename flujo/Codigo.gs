/*
 * Caso 08 · Escuela de idiomas — inscripción automática a grupos.
 *
 * Disparador: cada envío del formulario de Google (y un temporizador de respaldo cada 5 minutos).
 * Pasos: leer lo pendiente → validar → revisar la restricción de nivel → asignar grupo o lista de espera →
 *        abrir grupo nuevo si hay suficientes en espera → avisar al alumno → reportar al responsable.
 *
 * Todos los datos (grupos, cupos, correo del responsable) viven en la hoja de cálculo, no en este código.
 * Nota: aquí no hay claves ni contraseñas; el correo sale de la cuenta Google dueña del proyecto.
 */

const HOJA = { config: 'Config', grupos: 'Grupos', insc: 'Inscripciones' };
const COL_GRUPOS = ['ID', 'Idioma', 'Nivel', 'Horario', 'Cupo', 'Inscritos', 'Estado', 'Origen', 'Creado'];
const COL_INSC = ['Fecha', 'Nombre', 'Correo', 'Idioma', 'Nivel', 'Horario pedido', 'Grupo', 'Estado', 'Nota',
  'Correo enviado', 'Reportado', 'Fila origen'];
const COL_PROCESADO = 'Procesado';
const PARAMETROS = ['escuela', 'correo_responsable', 'cupo_grupo_nuevo', 'espera_para_abrir', 'horario_grupo_nuevo'];
const INSCRITO = 'Inscrito', ESPERA = 'En espera', RECHAZADO = 'Rechazado';
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ============ Preparación (se ejecuta una sola vez) ============ */

// configurar: crea las hojas Config, Grupos e Inscripciones con sus encabezados.
function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const asegurar = (nombre, cab) => {
    const h = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    if (h.getLastRow() < 1) {
      h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
      h.setFrozenRows(1);
    }
    return h;
  };
  const config = asegurar(HOJA.config, ['Parámetro', 'Valor']);
  if (config.getLastRow() < 2) config.getRange(2, 1, PARAMETROS.length, 1).setValues(PARAMETROS.map(p => [p]));
  asegurar(HOJA.grupos, COL_GRUPOS);
  asegurar(HOJA.insc, COL_INSC);
}

// crearFormulario: arma el formulario de inscripción con las opciones que hay en la hoja Grupos
// y lo conecta con esta hoja de cálculo (las respuestas llegan en una hoja "Respuestas...").
function crearFormulario() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leerConfig_();
  const grupos = leerTabla_(ss.getSheetByName(HOJA.grupos)).filas;
  const opciones = campo => grupos.map(g => g[campo]).filter((v, i, todos) => todos.indexOf(v) === i);
  const f = FormApp.create('Inscripción · ' + cfg.escuela);
  f.setDescription('Llena el formulario para inscribirte. Te responderemos por correo.');
  f.addTextItem().setTitle('Nombre completo').setRequired(true);
  f.addTextItem().setTitle('Correo electrónico').setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  f.addListItem().setTitle('Idioma').setChoiceValues(opciones('Idioma')).setRequired(true);
  f.addListItem().setTitle('Nivel').setChoiceValues(opciones('Nivel')).setRequired(true);
  f.addListItem().setTitle('Horario preferido').setChoiceValues(opciones('Horario')).setRequired(true);
  f.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  Logger.log('Liga para los alumnos: ' + f.getPublishedUrl());
}

// activarDisparadores: el formulario dispara el proceso; el temporizador es el respaldo.
function activarDisparadores() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('procesarPendientes').forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet()).onFormSubmit().create();
  ScriptApp.newTrigger('cadaCincoMinutos').timeBased().everyMinutes(5).create();
}

/* ============ Proceso principal ============ */

function cadaCincoMinutos() {
  procesarPendientes();
  enviarReporte();
}

// procesarPendientes: toma todas las respuestas que aún no se procesaron. El candado evita que dos
// ejecuciones a la vez asignen el mismo lugar.
function procesarPendientes() {
  conCandado_(ejecutarLote_);
}

// enviarReporte: manda al responsable lo que cambió desde el último reporte.
function enviarReporte() {
  conCandado_(reportar_);
}

function conCandado_(accion) {
  const candado = LockService.getScriptLock();
  if (!candado.tryLock(30000)) return;
  try { accion(); } finally { candado.releaseLock(); }
}

function ejecutarLote_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const hResp = hojaRespuestas_(ss), hGrupos = ss.getSheetByName(HOJA.grupos), hInsc = ss.getSheetByName(HOJA.insc);
  const resp = leerTabla_(hResp);
  let colProc = resp.cab.indexOf(COL_PROCESADO);
  if (colProc < 0) {
    colProc = resp.cab.length;
    hResp.getRange(1, colProc + 1).setValue(COL_PROCESADO);
  }
  const pendientes = resp.filas.filter(f => !String(f[COL_PROCESADO] || '').trim() && Object.values(datos_(f)).some(Boolean));
  if (!pendientes.length) return;

  const ctx = { cfg: leerConfig_(), grupos: leerTabla_(hGrupos).filas, insc: leerTabla_(hInsc).filas, avisar: new Set() };
  ctx.grupos.forEach(g => { g.Cupo = Number(g.Cupo); g.Inscritos = Number(g.Inscritos) || 0; });
  pendientes.forEach(f => registrar_(datos_(f), f._fila, ctx));
  ctx.grupos.forEach(g => { g.Estado = g.Inscritos >= g.Cupo ? 'Lleno' : 'Abierto'; });

  escribirTabla_(hGrupos, COL_GRUPOS, ctx.grupos);
  escribirTabla_(hInsc, COL_INSC, ctx.insc);
  const sello = 'Procesado ' + fmt_(new Date());
  pendientes.forEach(f => hResp.getRange(f._fila, colProc + 1).setValue(sello));
  enviarCorreos_(ctx);
  escribirTabla_(hInsc, COL_INSC, ctx.insc); // otra vez, ahora con el estado de cada correo
}

// registrar_: decide qué pasa con una inscripción: rechazada, inscrita o en espera.
function registrar_(d, filaOrigen, ctx) {
  const error = limpiar_(d, ctx.grupos);
  const i = { Fecha: new Date(), Nombre: d.nombre, Correo: d.correo, Idioma: d.idioma, Nivel: d.nivel,
    'Horario pedido': d.horario, Grupo: '', Estado: '', Nota: '', 'Correo enviado': '', Reportado: '', 'Fila origen': filaOrigen };
  ctx.insc.push(i);
  ctx.avisar.add(i);
  if (error) return rechazar_(i, error);

  // Restricción del caso: un alumno no puede quedar en dos grupos del mismo idioma y nivel.
  const repetido = ctx.insc.find(x => x !== i && x.Correo === i.Correo && x.Idioma === i.Idioma &&
    x.Nivel === i.Nivel && [INSCRITO, ESPERA].includes(x.Estado));
  if (repetido) {
    return rechazar_(i, 'Ya tienes lugar o estás en lista de espera en ' + i.Idioma + ' ' + i.Nivel +
      '. Un alumno no puede estar en dos grupos del mismo nivel.');
  }

  const abiertos = ctx.grupos.filter(g => g.Idioma === i.Idioma && g.Nivel === i.Nivel && g.Inscritos < g.Cupo);
  const grupo = abiertos.find(g => clave_(g.Horario) === clave_(i['Horario pedido'])) || abiertos[0];
  if (grupo) return inscribir_(i, grupo, '');
  i.Estado = ESPERA;
  abrirGrupo_(i.Idioma, i.Nivel, ctx);
}

// limpiar_: revisa los datos y los deja en su forma oficial ("ingles" → "Inglés"). Devuelve el error o ''.
function limpiar_(d, grupos) {
  if (d.nombre.length < 3) return 'Falta el nombre completo.';
  if (!REGEX_CORREO.test(d.correo)) return 'El correo "' + d.correo + '" no es válido.';
  const delIdioma = grupos.filter(g => clave_(g.Idioma) === clave_(d.idioma));
  if (!delIdioma.length) return 'El idioma "' + d.idioma + '" no se imparte en la escuela.';
  const grupo = delIdioma.find(g => clave_(g.Nivel) === clave_(d.nivel));
  if (!grupo) return 'El nivel "' + d.nivel + '" no existe para ' + delIdioma[0].Idioma + '.';
  d.idioma = grupo.Idioma;
  d.nivel = grupo.Nivel;
  return '';
}

function inscribir_(i, grupo, nota) {
  grupo.Inscritos++;
  Object.assign(i, { Grupo: grupo.ID, Estado: INSCRITO, Nota: nota, Reportado: '' });
}

function rechazar_(i, motivo) {
  Object.assign(i, { Estado: RECHAZADO, Nota: motivo });
}

// abrirGrupo_: si ya hay suficientes alumnos esperando un nivel, crea un grupo nuevo y los pasa a él.
function abrirGrupo_(idioma, nivel, ctx) {
  let cola = enEspera_(ctx, idioma, nivel);
  while (cola.length >= ctx.cfg.espera) {
    const lote = cola.slice(0, ctx.cfg.cupoNuevo);
    let n = ctx.grupos.filter(g => g.Idioma === idioma && g.Nivel === nivel).length + 1;
    const idBase = 'G-' + clave_(idioma).slice(0, 3).toUpperCase() + '-' + clave_(nivel).toUpperCase() + '-';
    while (ctx.grupos.some(g => g.ID === idBase + n)) n++;
    const grupo = { ID: idBase + n, Idioma: idioma, Nivel: nivel, Horario: masPedido_(lote) || ctx.cfg.horarioNuevo,
      Cupo: ctx.cfg.cupoNuevo, Inscritos: 0, Estado: 'Abierto', Origen: 'Automático', Creado: new Date() };
    ctx.grupos.push(grupo);
    lote.forEach(x => {
      inscribir_(x, grupo, 'Pasó de la lista de espera: se abrió un grupo nuevo');
      ctx.avisar.add(x);
    });
    cola = enEspera_(ctx, idioma, nivel);
  }
}

const enEspera_ = (ctx, idioma, nivel) =>
  ctx.insc.filter(x => x.Estado === ESPERA && x.Idioma === idioma && x.Nivel === nivel);

// masPedido_: el horario que más pidieron los alumnos del lote (en empate, el que llegó primero).
function masPedido_(lote) {
  const cuenta = {};
  lote.forEach(x => {
    const k = clave_(x['Horario pedido']);
    if (!k) return;
    cuenta[k] = cuenta[k] || { n: 0, texto: x['Horario pedido'] };
    cuenta[k].n++;
  });
  const orden = Object.values(cuenta).sort((a, b) => b.n - a.n);
  return orden.length ? orden[0].texto : '';
}

/* ============ Correos ============ */

// mensaje_: el texto del correo según cómo terminó la inscripción.
function mensaje_(i, ctx) {
  const firma = '\n\nAtentamente,\n' + ctx.cfg.escuela;
  if (i.Estado === INSCRITO) {
    const g = ctx.grupos.find(x => x.ID === i.Grupo);
    return { asunto: 'Bienvenido(a) a ' + i.Idioma + ' ' + i.Nivel,
      cuerpo: 'Hola ' + i.Nombre + ',\n\nTu inscripción quedó confirmada.\nGrupo: ' + g.ID + '\nIdioma y nivel: ' +
        i.Idioma + ' ' + i.Nivel + '\nHorario: ' + g.Horario + firma };
  }
  if (i.Estado === ESPERA) {
    const lugar = enEspera_(ctx, i.Idioma, i.Nivel).indexOf(i) + 1;
    return { asunto: 'Estás en lista de espera de ' + i.Idioma + ' ' + i.Nivel,
      cuerpo: 'Hola ' + i.Nombre + ',\n\nLos grupos de ' + i.Idioma + ' ' + i.Nivel + ' están llenos. Tu lugar en la lista de espera es el ' +
        lugar + '.\nCuando haya ' + ctx.cfg.espera + ' alumnos esperando este nivel abriremos un grupo nuevo y te avisaremos con tu horario.' + firma };
  }
  return { asunto: 'No pudimos procesar tu inscripción',
    cuerpo: 'Hola ' + (i.Nombre || '') + ',\n\nNo pudimos procesar tu inscripción: ' + i.Nota + '\nPuedes volver a enviar el formulario con los datos corregidos.' + firma };
}

// enviarCorreos_: manda un solo correo a cada alumno que cambió en este lote y anota el resultado.
function enviarCorreos_(ctx) {
  let cuota = MailApp.getRemainingDailyQuota();
  ctx.avisar.forEach(i => {
    if (!REGEX_CORREO.test(i.Correo)) { i['Correo enviado'] = 'Sin correo válido'; return; }
    if (cuota < 1) { i['Correo enviado'] = 'No enviado: se agotó la cuota diaria'; return; }
    const m = mensaje_(i, ctx);
    try {
      MailApp.sendEmail({ to: i.Correo, subject: m.asunto, body: m.cuerpo, name: ctx.cfg.escuela });
      i['Correo enviado'] = 'Enviado';
      cuota--;
    } catch (e) {
      i['Correo enviado'] = 'No enviado: ' + e.message;
    }
  });
}

/* ============ Reporte al responsable ============ */

function reportar_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cfg = leerConfig_();
  const hInsc = ss.getSheetByName(HOJA.insc);
  const insc = leerTabla_(hInsc).filas;
  const nuevos = insc.filter(x => !x.Reportado);
  if (!nuevos.length) return;
  const grupos = leerTabla_(ss.getSheetByName(HOJA.grupos)).filas;
  try {
    MailApp.sendEmail({ to: cfg.responsable, subject: 'Reporte de inscripciones: ' + nuevos.length + ' movimiento(s)',
      body: textoReporte_(nuevos, grupos, insc), name: cfg.escuela });
  } catch (e) {
    Logger.log('No se pudo enviar el reporte: ' + e.message);
    return;
  }
  nuevos.forEach(x => { x.Reportado = 'Sí'; });
  escribirTabla_(hInsc, COL_INSC, insc);
}

function textoReporte_(nuevos, grupos, insc) {
  const cuenta = estado => nuevos.filter(x => x.Estado === estado).length;
  const lineas = ['Reporte de inscripciones (' + fmt_(new Date()) + ')', '',
    'Movimientos: ' + nuevos.length + ' · Inscritos: ' + cuenta(INSCRITO) + ' · En espera: ' + cuenta(ESPERA) +
    ' · Rechazados: ' + cuenta(RECHAZADO), ''];
  const creados = grupos.filter(g => g.Origen === 'Automático' &&
    nuevos.some(x => x.Grupo === g.ID && x.Nota === 'Pasó de la lista de espera: se abrió un grupo nuevo'));
  lineas.push('Grupos nuevos abiertos: ' + (creados.length ? '' : 'ninguno'));
  creados.forEach(g => lineas.push('  - ' + g.ID + ' · ' + g.Idioma + ' ' + g.Nivel + ' · ' + g.Horario));
  lineas.push('', 'Rechazados: ' + (cuenta(RECHAZADO) ? '' : 'ninguno'));
  nuevos.filter(x => x.Estado === RECHAZADO).forEach(x => lineas.push('  - ' + (x.Nombre || '(sin nombre)') + ' (' + (x.Correo || 'sin correo') + '): ' + x.Nota));
  lineas.push('', 'Estado de los grupos:');
  grupos.forEach(g => lineas.push('  - ' + g.ID + ' · ' + g.Idioma + ' ' + g.Nivel + ' · ' + g.Horario + ' · ' + g.Inscritos + '/' + g.Cupo + ' (' + g.Estado + ')'));
  const espera = insc.filter(x => x.Estado === ESPERA);
  lineas.push('', 'En lista de espera ahora: ' + espera.length);
  return lineas.join('\n');
}

/* ============ Utilidades ============ */

// clave_: texto sin acentos, minúsculas y sin espacios, para comparar "Inglés" con "ingles ".
const clave_ = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '');

const fmt_ = d => d instanceof Date ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm') : String(d);

// campo_: busca en una fila la columna cuyo encabezado contiene alguna de las palabras dadas.
function campo_(fila, palabras) {
  const k = Object.keys(fila).find(c => palabras.some(p => clave_(c).includes(p)));
  return k === undefined ? '' : String(fila[k]).trim();
}

const datos_ = f => ({ nombre: campo_(f, ['nombre']), correo: campo_(f, ['correo', 'email']).toLowerCase(),
  idioma: campo_(f, ['idioma']), nivel: campo_(f, ['nivel']), horario: campo_(f, ['horario']) });

// hojaRespuestas_: la hoja del formulario cambia de nombre según el idioma de la cuenta, así que se
// reconoce por su contenido: no es una de nuestras hojas y tiene una columna de correo.
function hojaRespuestas_(ss) {
  const h = ss.getSheets().find(x => !Object.values(HOJA).includes(x.getName()) && x.getLastRow() >= 1 &&
    x.getRange(1, 1, 1, x.getLastColumn()).getValues()[0].some(c => ['correo', 'email'].some(p => clave_(c).includes(p))));
  if (!h) throw new Error('No encuentro la hoja de respuestas del formulario. Ejecuta crearFormulario.');
  return h;
}

function leerConfig_() {
  const valores = {};
  leerTabla_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA.config)).filas
    .forEach(f => { valores[f['Parámetro']] = String(f['Valor']).trim(); });
  PARAMETROS.forEach(p => { if (!valores[p]) throw new Error('Falta llenar "' + p + '" en la hoja Config.'); });
  const cfg = { escuela: valores.escuela, responsable: valores.correo_responsable,
    cupoNuevo: Number(valores.cupo_grupo_nuevo), espera: Number(valores.espera_para_abrir), horarioNuevo: valores.horario_grupo_nuevo };
  if (!(cfg.cupoNuevo >= 1 && cfg.espera >= 1)) throw new Error('cupo_grupo_nuevo y espera_para_abrir deben ser números mayores a 0.');
  if (cfg.cupoNuevo < cfg.espera) throw new Error('cupo_grupo_nuevo no puede ser menor que espera_para_abrir.');
  return cfg;
}

// leerTabla_: convierte una hoja en filas con el encabezado como nombre de cada campo.
function leerTabla_(hoja) {
  const n = hoja.getLastRow();
  if (n < 1) return { cab: [], filas: [] };
  const v = hoja.getRange(1, 1, n, hoja.getLastColumn()).getValues();
  const cab = v[0].map(String);
  const filas = v.slice(1).map((r, i) => {
    const fila = { _fila: i + 2 };
    cab.forEach((c, j) => { fila[c] = r[j]; });
    return fila;
  });
  return { cab: cab, filas: filas };
}

function escribirTabla_(hoja, cab, filas) {
  const previas = hoja.getLastRow() - 1;
  if (previas > 0) hoja.getRange(2, 1, previas, cab.length).clearContent();
  if (filas.length) hoja.getRange(2, 1, filas.length, cab.length).setValues(filas.map(f => cab.map(c => f[c] === undefined ? '' : f[c])));
}