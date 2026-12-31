/* =====================================================================
   Puente entre la app de Expedientes CEMEPI y Supabase.
   - Inicio de sesión, solicitud de cuenta (registro propio) y cuentas pendientes.
   - Traduce las colecciones de la app (pacientes, notas, documentos,
     terapeutas, cuentas, perfil) a tablas de Supabase.
   - Registra el tiempo activo de uso de la app.
   Las reglas de seguridad (RLS) las aplica la base de datos, no este archivo.
   ===================================================================== */
const { createClient } = window.supabase;   /* versión fija con huella verificada (SRI), cargada en index.html */

const cfg = window.CEMEPI_CONFIG || {};
const $ = s => document.querySelector(s);
const login = $("#login");
const vistas = ["#lgForm", "#lgRegistro", "#lgPendiente", "#lgNueva", "#lgMfa", "#lgMfaAlta"];
const sinPrevia = () => { delete document.documentElement.dataset.entrada; };   /* INC-004: el puente ya decide qué se ve */
const mostrar = sel => { sinPrevia(); login.hidden = false; vistas.forEach(v => { const el = $(v); if (el) el.hidden = v !== sel; }); };
function aviso(msg, ok){ const m = $("#lgMsg"); m.textContent = msg || ""; m.classList.toggle("ok", !!ok); }

if (!cfg.supabaseUrl || !cfg.supabaseAnonKey){
  mostrar(null);
  aviso("Falta configurar la clave pública de Supabase en el archivo web/config.js.");
  throw new Error("Sin configuración de Supabase");
}

/* ---------- P52 · A: caché en memoria por sesión y unión de peticiones idénticas ----------
   Medido el 01/12/2026: el Inicio hacía 170 peticiones (sedes ×7, perfiles ×6, entidades ×6, colaboradores ×5…).
   · Peticiones de lectura idénticas y simultáneas se hacen UNA vez y se comparte la respuesta.
   · Catálogos que casi no cambian se reutilizan 30 s. La llave incluye el token de la persona: nunca se mezclan usuarios.
   · Cualquier escritura (o RPC que no sea de lectura) vacía la caché: no se muestra nada viejo después de guardar.
   · Solo en memoria: se pierde al recargar o cerrar sesión. Se apaga con CACHE_ON = false. */
const CACHE_ON = true, CACHE_TTL = 30000;
const CACHE_TABLAS = new Set(["sedes","entidades_fiscales","sede_entidad","colaboradores","perfiles","asignaciones","areas","puestos","posiciones",
  "sol_tipos","acu_plantillas","acu_plantilla_versiones","acu_anexos","config_seguridad","doc_tipos","doc_categorias","inc_rutas","inc_criterios","inc_escala","terapeutas"]);
const RPC_LECTURA = new Set(["mi_colaborador","nivel_maximo"]);
/* INC-016: consultas que el servidor declara de solo lectura (STABLE). No se guardan, pero no vacían los catálogos y dos iguales al mismo tiempo se piden una vez.
   Agregar aquí solo funciones STABLE: una que escriba debe seguir vaciando la caché. */
const RPC_SIN_CAMBIOS = new Set(["huella_tabla","asis_aplica","asis_visibles","resumen_asistencia","avisos_jornada","jornada_hoy","avisos_inicio","can_resumen","ci_tablero",
  "des_pendientes","des_ciclos_lista","obj_lista","mis_firmas_pendientes","rend_casos_resumen","rend_sede_pendientes","rend_mis_sedes","mis_comunicados","solicitudes_por_resolver",
  "privacidad_estado_personal","mfa_activo","edi_puede_leer","sol_personas","acu_configuro","acu_apruebo","cat_edito","cat_valido","catalogo_resumen"]);
const _cache = new Map(), _vuelo = new Map();
const _resp = o => new Response([101,204,205,304].includes(o.status) ? null : o.body, { status: o.status, headers: o.headers });
async function fetchCache(input, init = {}){
  const url = typeof input === "string" ? input : input.url, met = String(init.method || (typeof input === "string" ? "GET" : input.method) || "GET").toUpperCase();
  let p = ""; try{ p = new URL(url).pathname; }catch{}
  const rest = p.startsWith("/rest/v1/"), rpc = p.startsWith("/rest/v1/rpc/") ? p.slice(13) : null, tabla = rest && !rpc ? p.slice(9) : null;
  const lectura = (met === "GET" || met === "HEAD") || (met === "POST" && rpc && RPC_LECTURA.has(rpc));
  if (!CACHE_ON || !rest) return fetch(input, init);
  if (!lectura && !(met === "POST" && rpc && RPC_SIN_CAMBIOS.has(rpc))){ _cache.clear(); catVaciar(); return fetch(input, init); }
  const h = new Headers(init.headers || {});
  const k = [met, url, h.get("Authorization") || "", h.get("Accept") || "", h.get("Prefer") || "", h.get("Range") || "", typeof init.body === "string" ? init.body : ""].join("\u0001");
  const guardable = (tabla && CACHE_TABLAS.has(tabla)) || (rpc && RPC_LECTURA.has(rpc));
  const c = guardable && _cache.get(k); if (c && Date.now() - c.t < CACHE_TTL) return _resp(c);
  if (!_vuelo.has(k)) _vuelo.set(k, (async () => { try{ const r = await fetch(input, init); const o = { body: await r.text(), status: r.status, headers: [...r.headers.entries()], t: Date.now() };
      if (guardable && r.ok) _cache.set(k, o); return o; } finally { _vuelo.delete(k); } })());
  return _resp(await _vuelo.get(k));
}
/* P52 · Catálogos compartidos: sedes, entidades fiscales y su relación vigente se piden UNA vez (60 s) y cada pantalla
   toma lo que necesita. Antes se pedían hasta 7 veces con columnas distintas. Cualquier escritura los vuelve a pedir. */
var _cat = {};
function catVaciar(){ _cat = {}; }
function catalogo(t){ const c = _cat[t]; if (c && Date.now() - c.t < 60000) return c.p;
  const p = (async () => { let q = sb.from(t).select(t === "perfiles" ? PERFILES_COLS : "*"); if (t === "sede_entidad") q = q.is("hasta", null); const r = await q; if (r.error) delete _cat[t]; return r; })();
  _cat[t] = { p, t: Date.now() }; return p; }
const PERFILES_COLS = "id,email,nombre,cedula,cedula2,cedula2_grado,telefono,sede,rol,rol_solicitado,modalidad,estado,created_at,autorizado_en,desactivado_en,invitado_en";
async function catQ(t, f = {}){ const r = await catalogo(t); if (r.error) return r; let d = (r.data || []).slice();
  if (f.activa) d = d.filter(x => x.activa);
  if (f.roles) d = d.filter(x => f.roles.includes(x.rol));
  if (f.orden) d.sort((a, b) => String(a[f.orden] ?? "").localeCompare(String(b[f.orden] ?? ""), "es"));
  if (f.desc) d.reverse();
  if (f.principalPrimero) d.sort((a, b) => (b.principal ? 1 : 0) - (a.principal ? 1 : 0));
  return { data: d, error: null }; }
const SES = window.cemepiSesion;   /* P90 · sesión en este dispositivo (lógica en app.js) */
/* Enlace de «Olvidé mi contraseña»: se detecta antes de que el cliente limpie la dirección (flujo implícito, #…type=recovery) */
let RECUPERA = /(^|[#&?])type=recovery(&|$)/.test(location.hash || "");
const sb = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: fetchCache } });

/* ---------- Avisos de cambio: cada vista se vuelve a consultar al guardar ---------- */
const subs = new Map();
const avisar = tabla => (subs.get(tabla) || new Set()).forEach(f => f(true));   /* tras guardar: consulta completa, sin esperar la huella */
/* INC-016: el expediente abierto (notas y documentos) se revisa cada minuto; las listas generales, cada 3. Al volver a la ventana se
   revisa todo, con 30 s de separación como mínimo. Lo que guarda la propia persona se actualiza al momento (avisar). */
let subsUlt = Date.now(), subsVuelta = 0;
const revisarSubs = todo => { if (todo) subsUlt = Date.now(); subs.forEach(s => s.forEach(f => { if (todo || f.detalle) f(); })); };
window.addEventListener("focus", () => { if (Date.now() - subsUlt >= 30000) revisarSubs(true); });
setInterval(() => { if (!document.hidden) revisarSubs(++subsVuelta % 3 === 0); }, 60000);

/* P28 · Fase 3: mensajes técnicos → mensajes claros que dicen qué hacer. Los mensajes en español de las funciones
   de la base (raise exception) se conservan tal cual. El texto técnico original queda en la consola para soporte. */
const amable = (c, m) => {
  m = String(m || ""); const tx = (t) => { if (t !== m) console.warn("[CEMEPI] detalle técnico:", c, m); return t; };
  if (/Failed to fetch|NetworkError|Load failed|network request failed|ERR_INTERNET/i.test(m)) return tx("No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo; lo que escribiste sigue en pantalla.");
  if (/JWT expired|invalid JWT|refresh token|Auth session missing|not authenticated/i.test(m)) return tx("Tu sesión terminó. Vuelve a entrar para continuar.");
  if (c === "42501" || /row-level security|permission denied|violates row/i.test(m)) return tx("No tienes permiso para hacer esto. Si crees que lo necesitas, pide apoyo en Mis solicitudes.");
  if (c === "23505" || /duplicate key|unique constraint/i.test(m)) return tx("Ya existe un registro con esos datos.");
  if (c === "23503" || /foreign key constraint/i.test(m)) return tx("Este registro está relacionado con otros y no se puede cambiar de esta forma.");
  if (c === "23514" || /violates check constraint/i.test(m)) return tx("Algún dato no tiene el formato esperado. Revísalo e inténtalo de nuevo.");
  if (c === "23502" || /null value in column/i.test(m)) return tx("Falta un dato obligatorio.");
  if (c === "57014" || /statement timeout|timed out|timeout/i.test(m)) return tx("El servidor tardó demasiado en responder. Inténtalo de nuevo en un momento.");
  if (/\b(does not exist|invalid input syntax|syntax error|could not|unexpected|undefined|is not a function|Cannot read)\b/i.test(m)) return tx("No se pudo completar. Inténtalo de nuevo; si sigue pasando, avisa a soporte.");
  return m;
};
const err = e => {
  const c = String(e?.code || ""), m = e?.message || String(e);
  const permiso = c === "42501" || /row-level security|permission/i.test(m);
  return { code: (permiso || c.startsWith("23")) ? "invalid_argument" : "unavailable", message: amable(c, m) };
};
/* ---------- Edición simultánea (migración 038): número de versión de edición por registro ----------
   Se recuerda la versión con la que se abrió cada registro. Mientras la persona edita, no se actualiza
   con las consultas periódicas, para que al guardar la base detecte si otra persona guardó antes. */
const VER = new Map(), VER_TABLAS = new Set(["expedientes","documentos","terapeutas","contratos","colaboradores","sedes","entidades_fiscales","areas","puestos","posiciones"]);
const verAnotar = (tabla, rows) => { if (!VER_TABLAS.has(tabla)) return rows;
  const congelado = !!window.cemepiCongelarVersiones?.();
  for (const r of rows || []) if (r?.id && r.version_edicion != null){ const k = tabla + ":" + r.id; if (!(congelado && VER.has(k))) VER.set(k, r.version_edicion); }
  return rows; };
const CONFLICTO_MSG = "Otra persona guardó cambios en este registro mientras lo editabas. Para no borrar su trabajo, tus cambios NO se guardaron.";
const esConflicto = e => /CONFLICTO_EDICION/.test(e?.message || "");
function conflicto(){ window.dispatchEvent(new CustomEvent("cemepi:conflicto")); throw { code: "conflicto", message: CONFLICTO_MSG }; }
async function actualizarV(tabla, id, row, crudo){
  const v = VER.get(tabla + ":" + id), r = v != null ? { ...row, version_edicion: v } : row;
  const { data, error } = await sb.from(tabla).update(r).eq("id", id).select("*");
  if (error){ if (esConflicto(error)) conflicto(); if (crudo) throw error; fallo(error); }
  if (data?.[0]?.version_edicion != null) VER.set(tabla + ":" + id, data[0].version_edicion);
  return data || []; }
const fecha = v => v ? v : null;
const ms = t => t ? Date.parse(t) : 0;

/* ---------- Correspondencia colección de la app ↔ tabla de Supabase ---------- */
const MAP = {
  pacientes: { tabla: "expedientes", campo: {},
    from: r => ({ folio: r.folio, foliosAnteriores: r.folios_anteriores || [],
      ficha: { nombre: r.iniciales || "", fechaNac: r.fecha_nac || "", primeraSesion: r.primera_sesion || "", sede: r.sede || "", terapeutaId: r.terapeuta_id || "" },
      creado: ms(r.created_at), actualizado: ms(r.updated_at), creadoPor: r.creado_por || "" }),
    to: d => { const o = {};
      if (d.folio !== undefined) o.folio = d.folio;
      if (d.foliosAnteriores) o.folios_anteriores = d.foliosAnteriores;
      if (d.ficha){ const f = d.ficha; o.iniciales = f.nombre || ""; o.fecha_nac = fecha(f.fechaNac); o.primera_sesion = fecha(f.primeraSesion); o.sede = f.sede || ""; o.terapeuta_id = f.terapeutaId || null; }
      if (d.actualizado) o.updated_at = new Date().toISOString();
      return o; } },
  notas: { tabla: "notas", campo: { pacienteId: "expediente_id" },
    from: r => ({ pacienteId: r.expediente_id, fecha: r.fecha || "", texto: r.texto || "", creado: ms(r.created_at), autor: r.autor || "", formato: r.formato || "libre", campos: r.campos || null, adendaDe: r.adenda_de || "", autorNombre: r.autor_nombre || "", sesionEstado: r.sesion_estado || "" }),
    to: d => { const o = {}; if (d.pacienteId) o.expediente_id = d.pacienteId; if (d.fecha !== undefined) o.fecha = d.fecha; if (d.texto !== undefined) o.texto = d.texto;
      if (d.formato !== undefined) o.formato = d.formato; if (d.campos !== undefined) o.campos = d.campos;
      if (d.adendaDe) o.adenda_de = d.adendaDe; if (d.sesionEstado) o.sesion_estado = d.sesionEstado; return o; } },
  documentos: { tabla: "documentos", campo: { pacienteId: "expediente_id" },
    from: r => ({ pacienteId: r.expediente_id, tipo: r.tipo, fecha: r.fecha || "", lugar: r.lugar || "", indicaciones: r.indicaciones || "", contenido: r.contenido, creado: ms(r.created_at), autor: r.autor || "", notaId: r.nota_id || "", revision: r.revision || null,
      estado: r.estado || "borrador", folioEmision: r.folio_emision || "", version: r.version || 1, versionDe: r.version_de || "", reemplazadoPor: r.reemplazado_por || "",
      emitidoEn: r.emitido_en || "", emision: r.emision || null, anuladoEn: r.anulado_en || "", motivoAnulacion: r.motivo_anulacion || "" }),
    to: d => { const o = {}; if (d.pacienteId) o.expediente_id = d.pacienteId;
      for (const k of ["tipo", "lugar", "indicaciones", "contenido"]) if (d[k] !== undefined) o[k] = d[k];
      if (d.notaId !== undefined) o.nota_id = d.notaId || null;
      if (d.revision !== undefined) o.revision = d.revision || null;
      if (d.fecha !== undefined) o.fecha = fecha(d.fecha); return o; } },
  terapeutas: { tabla: "terapeutas", campo: {},
    from: r => ({ nombre: r.nombre, cedula: r.cedula || "", cedula2: r.cedula2 || "", cedula2Grado: r.cedula2_grado || "", sede: r.sede || "", uid: r.user_id || "", activo: r.activo, creado: ms(r.created_at) }),
    to: d => { const o = {}; for (const k of ["nombre", "cedula", "sede", "cedula2"]) if (d[k] !== undefined) o[k] = d[k];
      if (d.cedula2Grado !== undefined) o.cedula2_grado = d.cedula2Grado;
      if ("uid" in d) o.user_id = d.uid || null; return o; } },
  cuentas: { tabla: "perfiles", campo: {}, soloLectura: true,
    from: r => ({ email: r.email || "", nombre: r.nombre || "", rol: r.rol, estado: r.estado, sede: r.sede || "" }), to: () => ({}) },
};

const snap = (rows, m) => { const docs = rows.map(r => ({ id: r.id, exists: true, data: () => m.from(r), metadata: { fromCache: false } }));
  return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }; };

function refDoc(col, id){
  const m = MAP[col];
  return { id, path: `${col}/${id}`,
    async set(d){ const { error } = await sb.from(m.tabla).upsert({ id, ...m.to(d) }); if (error) throw err(error); avisar(m.tabla); },
    async update(d){ const row = m.to(d);
      if (Object.keys(row).length){ let data;
        try{ data = await actualizarV(m.tabla, id, row, true); }catch(e){ if (e?.code === "conflicto") throw e; throw err(e); }
        if (!data?.length) throw { code: "invalid_argument", message: "Sin permiso para modificar este registro." }; }
      avisar(m.tabla); },
    async delete(){ const { data, error } = await sb.from(m.tabla).delete().eq("id", id).select("id");
      if (error) throw err(error); if (!data?.length) throw { code: "invalid_argument", message: "Sin permiso para eliminar este registro." }; avisar(m.tabla); },
    async get(){ const { data, error } = await sb.from(m.tabla).select("*").eq("id", id).maybeSingle(); if (error) throw err(error); if (data) verAnotar(m.tabla, [data]);
      return { id, exists: !!data, data: () => data ? m.from(data) : undefined, metadata: { fromCache: false } }; } };
}
function consulta(col, filtro){
  const m = MAP[col]; if (!m) throw new TypeError(`Colección desconocida: ${col}`);
  const ejecutar = async () => { let q = sb.from(m.tabla).select("*");
    if (filtro) q = q.eq(m.campo[filtro.campo] || filtro.campo, filtro.valor);
    const { data, error } = await q.limit(5000); if (error) throw err(error); return snap(verAnotar(m.tabla, data || []), m); };
  return {
    where: (campo, _op, valor) => consulta(col, { campo, valor }),
    get: ejecutar,
    onSnapshot(next, onErr){ let vivo = true, previo = null, huellaPrev = null;
      /* Actualización ligera (migración 041): antes de descargar todo, pide una huella corta de la tabla
         (md5 + conteo de lo que la persona puede ver). Si no cambió, no descarga nada. Si la función
         no existe o falla, descarga como antes. */
      const huella = async () => { const { data, error } = await sb.rpc("huella_tabla", { p_tabla: m.tabla,
          p_campo: filtro ? (m.campo[filtro.campo] || filtro.campo) : null, p_valor: filtro ? filtro.valor : null });
        return error ? null : data; };
      /* Solo avisa a la pantalla si los datos cambiaron: la consulta periódica (cada minuto y al volver a la
         ventana) no debe redibujar la vista ni borrar lo que la persona está escribiendo. */
      const f = async (forzar) => { let h = null;
        if (huellaPrev !== null || !forzar) h = await huella().catch(() => null);
        if (!forzar && h && h === huellaPrev) return;
        if (h) huellaPrev = h;
        return ejecutar().then(s => { if (!vivo) return;
        const firma = JSON.stringify(s.docs.map(d => [d.id, d.data()]));
        if (firma === previo) return; previo = firma; next(s); }).catch(e => vivo && onErr && onErr(e)); };
      f.detalle = !!filtro;
      if (!subs.has(m.tabla)) subs.set(m.tabla, new Set()); subs.get(m.tabla).add(f); f();
      return () => { vivo = false; subs.get(m.tabla).delete(f); }; },
    doc: id => refDoc(col, id || crypto.randomUUID()),
    /* Alta nueva: INSERT, no upsert. Un upsert pide además permiso de UPDATE, y las notas ya no lo tienen (143):
       guardar una nota respondía «sin permiso» a todos (INC, 03/12/2026). */
    async add(d){ const m = MAP[col], id = crypto.randomUUID(); const { error } = await sb.from(m.tabla).insert({ id, ...m.to(d) }); if (error) throw err(error); avisar(m.tabla); return refDoc(col, id); },
  };
}

/* ---------- Sedes para el formulario de solicitud (visibles sin sesión) ---------- */
async function cargarSedesRegistro(){
  const { data } = await sb.from("sedes").select("nombre,clave").eq("activa", true).order("nombre");
  $("#rgSede").innerHTML = `<option value="">Selecciona tu sede</option>` +
    (data || []).map(s => `<option value="${s.nombre.replace(/"/g, "&quot;")}">${s.nombre}</option>`).join("");
}
$("#rgTipo").addEventListener("change", () => { $("#rgCedulaFld").hidden = $("#rgCedula2Fld").hidden = !$("#rgTipo").value.startsWith("psicologo");
  $("#rgDirNota").hidden = $("#rgTipo").value !== "direccion";
  $("#rgSedeNota").hidden = $("#rgTipo").value !== "admin_sede";
  $("#rgEmpNota").hidden = $("#rgTipo").value !== "administrativo";
  $("#rgModNota").hidden = !$("#rgTipo").value.endsWith("comision"); });

/* ---------- Inicio de sesión, solicitud de cuenta y cuenta pendiente ---------- */
async function leerPerfil(uid){
  const { data } = await sb.from("perfiles").select("*").eq("id", uid).maybeSingle();
  return data;
}
function pantallaPendiente(p){
  const textos = {
    pendiente: ["Cuenta pendiente de autorización", "Tu solicitud ya está registrada. Cuando un administrativo de tu sede, la Dirección o el superusuario la autorice, podrás entrar."],
    rechazado: ["Solicitud no autorizada", "Tu solicitud no fue autorizada. Si crees que es un error, comunícate con la Dirección de CEMEPI."],
    suspendido: ["Cuenta suspendida", "Tu acceso está suspendido. Comunícate con la Dirección de CEMEPI."],
    desactivado: ["Cuenta desactivada", "Esta cuenta ya no tiene acceso. Si crees que es un error, comunícate con la Dirección de CEMEPI."],
  };
  const [t, x] = textos[p?.estado] || textos.pendiente;
  $("#pdTitulo").textContent = t; $("#pdTexto").textContent = x; aviso(""); mostrar("#lgPendiente");
}

/* ---------- P84 · Aviso de Privacidad en el acceso del equipo ----------
   La casilla aparece solo si el servidor exige el aviso y tiene una versión aprobada (184). Sin esa configuración
   (o si la función aún no existe) el acceso queda como antes. El servidor decide: mi_rol() no pasa sin la aceptación
   de la versión aplicable; aquí solo se presenta el texto y se confirma la versión que se mostró. */
let privAviso = null, privMostrado = null, privHay = false;
function privDialogo(a){
  const d = $("#dlgPriv"); if (!d || !a) return;
  $("#dpTit").textContent = a.titulo || "Aviso de Privacidad"; $("#dpVer").textContent = "Versión " + (a.version || "");
  $("#dpTexto").textContent = a.texto || ""; $("#dpCerrar").onclick = () => d.close();
  const volver = document.activeElement; d.addEventListener("close", () => volver?.focus?.(), { once: true });
  d.showModal(); $("#dpTexto").scrollTop = 0; $("#dpTexto").focus();
}
function privCasilla(a){
  privAviso = a; const f = $("#lgPrivFld"), c = $("#lgPriv"); if (!f) return;
  f.hidden = !a; c.checked = false;
  /* P91 · el texto completo se muestra en la misma pantalla cuando falta confirmar (modo «solo confirmar») */
  const d = $("#lgPrivDoc"); if (d){ d.hidden = !a || !$("#lgForm").classList.contains("priv-solo");
    if (a){ $("#lgPrivDocTit").textContent = a.titulo || "Aviso de Privacidad"; $("#lgPrivDocVer").textContent = "Versión " + (a.version || ""); $("#lgPrivDocTxt").textContent = a.texto || ""; $("#lgPrivDocTxt").scrollTop = 0; } }
  $("#lgPrivVer").onclick = () => privDialogo(privAviso);
  c.onchange = () => { $("#lgBtn").disabled = !!privAviso && !c.checked; };
  $("#lgBtn").disabled = !!a;
}
/* Después de identidad y MFA: true = puede entrar; false = salió. Si la cuenta ya confirmó la versión aplicable (constancia de 184,
   una por cuenta y versión), no pregunta; si falta, muestra el texto completo y la casilla en la misma pantalla (P91). */
async function verificarPrivacidad(){
  for (;;){
    let e; try{ const r = await sb.rpc("privacidad_estado_personal"); if (r.error) return true; e = r.data; }catch{ return true; }
    privHay = !!e?.aviso;   /* hay una versión aprobada: la app ofrece leerla en Mi información */
    if (!e || e.error || !e.exigir || e.aceptado) { privMostrado = null; return true; }
    if (privMostrado && privMostrado === e.aviso?.id){
      const ok = await privAceptar(privMostrado); privMostrado = null; if (ok === true) return true; if (ok === "salir") return false; continue;
    }
    /* Otra versión (cambió entre la presentación y el envío, o corresponde a la entidad de su sede): se pide en el mismo formulario */
    mostrar("#lgForm"); privSolo(); privCasilla(e.aviso);
    aviso(`Antes de entrar, lee el Aviso de Privacidad que corresponde a tu cuenta (versión ${e.aviso.version}) y confirma que lo leíste. Solo se pide una vez por versión.`);
    const r = await new Promise(res => {
      $("#lgForm").onsubmit = ev => { ev.preventDefault(); if (!$("#lgPriv").checked) return; res(e.aviso.id); };
      $("#lgPrivSalir").onclick = () => res("salir");
    });
    if (r === "salir"){ privFin(); await sb.auth.signOut().catch(() => {}); return false; }
    const ok = await privAceptar(r); if (ok === true){ privFin(); return true; }
  }
}
/* Modo «solo confirmar el aviso»: la sesión ya está verificada; correo y contraseña se ocultan y no se validan ni se vuelven a enviar */
function privSolo(){ const f = $("#lgForm"); f.classList.add("priv-solo"); f.noValidate = true; $("#lgPrivSalir").hidden = false; }
function privFin(){ const f = $("#lgForm"); f.classList.remove("priv-solo"); f.noValidate = false; $("#lgPrivSalir").hidden = true; privCasilla(null); }
/* Registra la aceptación; si falla la escritura, no entra y se puede reintentar desde el mismo formulario. */
async function privAceptar(id){
  $("#lgBtn").disabled = true;
  try{
    const { data, error } = await sb.rpc("privacidad_aceptar_personal", { p_aviso: id });
    if (error || data?.error) throw new Error("escritura");
    if (data?.ok) { aviso(""); return true; }
    return "cambio";   /* la versión aplicable es otra: verificarPrivacidad la muestra */
  }catch{
    mostrar("#lgForm"); privSolo();
    privCasilla(privAviso || { id }); $("#lgPriv").checked = true; $("#lgBtn").disabled = false;
    aviso("No se pudo registrar tu aceptación del Aviso de Privacidad. Revisa tu conexión y pulsa «Entrar» para intentarlo de nuevo.");
    return await new Promise(res => {
      $("#lgForm").onsubmit = async ev => { ev.preventDefault(); if (!$("#lgPriv").checked) return; res(await privAceptar(id)); };
      $("#lgPrivSalir").onclick = async () => { privFin(); await sb.auth.signOut().catch(() => {}); res("salir"); };
    });
  }
}

async function esperarAcceso(){
  for (;;){
    const { data: { session } } = await sb.auth.getSession();
    if (session){
      /* P90 · si la sesión venció mientras el navegador estaba cerrado, se cierra solo en este dispositivo */
      if (SES.vencidaAlAbrir(session.user.id)){ window.cemepiSaliendo = true; await sb.auth.signOut({ scope: "local" }).catch(() => {}); window.cemepiSaliendo = false; continue; }
      let p = await leerPerfil(session.user.id);
      if (p?.estado === "invitado"){ await sb.rpc("activar_invitacion"); p = await leerPerfil(session.user.id); }   /* invitación del Superusuario: se activa al primer acceso */
      if (p?.estado === "activo"){ if (await verificarMfa(p) && await pedirNuevaContrasena() && await verificarPrivacidad()) return { usuario: session.user, perfil: p }; continue; }
      pantallaPendiente(p);
      await new Promise(res => {
        $("#pdRevisar").onclick = () => res();
        $("#pdSalir").onclick = async () => { await sb.auth.signOut(); res(); };
      });
      continue;
    }
    mostrar("#lgForm"); privFin(); $("#lgBtn").disabled = false; SES.loginPreparar();   /* P90 */
    { const m = SES.motivoTomar(); if (m) aviso(m); }
    privCasilla(null);   /* P91 · antes de validar las credenciales no hay casilla: «Entrar» verifica primero si la cuenta ya confirmó la versión vigente */
    await new Promise(resolve => {
      $("#lgForm").onsubmit = async ev => {
        ev.preventDefault(); aviso("");
        if (privAviso && !$("#lgPriv").checked){ aviso("Para entrar, marca la casilla del Aviso de Privacidad."); $("#lgPriv").focus(); return; }
        $("#lgBtn").disabled = true;
        const { data: ent, error } = await sb.auth.signInWithPassword({ email: $("#lgEmail").value.trim(), password: $("#lgPass").value });
        $("#lgBtn").disabled = false;
        if (error){ aviso(/confirm/i.test(error.message) ? "Tu correo aún no está confirmado. Revisa tu bandeja de entrada." : "Correo o contraseña incorrectos."); return; }
        $("#lgPass").value = ""; SES.loginElegido(ent?.user?.id); privMostrado = privAviso?.id || null; resolve();   /* P90: la casilla solo cuenta en este dispositivo */
      };
      $("#lgOlvide").onclick = async () => {
        const email = $("#lgEmail").value.trim(); if (!email){ aviso("Escribe tu correo y vuelve a pulsar «Olvidé mi contraseña»."); return; }
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        aviso(error ? "No se pudo enviar el correo. Intenta más tarde." : "Si el correo está registrado, te llegará un enlace para crear una nueva contraseña.", !error);
      };
      $("#lgIrRegistro").onclick = () => { aviso(""); mostrar("#lgRegistro"); cargarSedesRegistro(); };
      $("#lgIrEntrar").onclick = () => { aviso(""); mostrar("#lgForm"); };
      $("#lgRegistro").onsubmit = async ev => {
        ev.preventDefault(); aviso("");
        const [tipo, modalidad] = $("#rgTipo").value.split("|"), nombre = $("#rgNombre").value.trim(), cedula = $("#rgCedula").value.trim();
        const cedula2 = tipo === "psicologo" ? $("#rgCedula2").value.trim() : "", grado2 = tipo === "psicologo" ? $("#rgGrado2").value : "";
        const tel = $("#rgTel").value.trim(), sede = $("#rgSede").value, pass = $("#rgPass").value;
        if (nombre.split(/\s+/).length < 2){ aviso("Escribe tu nombre completo."); return; }
        if (tipo === "psicologo" && cedula.length < 5){ aviso("Escribe tu cédula profesional de licenciatura."); return; }
        if (cedula2 && !/^[0-9A-Za-z-]{4,20}$/.test(cedula2)){ aviso("Revisa tu segunda cédula: solo números o letras, sin espacios."); return; }
        if (cedula2 && cedula2 === cedula){ aviso("La segunda cédula es igual a la de licenciatura."); return; }
        if (!!cedula2 !== !!grado2){ aviso(cedula2 ? "Elige el grado de tu segunda cédula." : "Escribe el número de tu segunda cédula o quita el grado."); return; }
        if (!sede && tipo !== "direccion"){ aviso("Selecciona tu sede."); return; }
        if (tel.replace(/\D/g, "").length < 10){ aviso("Escribe un teléfono de 10 dígitos."); return; }
        if (pass.length < 10){ aviso("La contraseña debe tener al menos 10 caracteres."); return; }
        $("#rgBtn").disabled = true;
        const { data, error } = await sb.auth.signUp({ email: $("#rgEmail").value.trim(), password: pass,
          options: { emailRedirectTo: location.origin + location.pathname,
            data: { nombre, cedula: tipo === "psicologo" ? cedula : "", cedula2, cedula2_grado: grado2, telefono: tel, sede, rol_solicitado: tipo, modalidad: tipo === "psicologo" ? (modalidad || "nomina") : null } } });
        $("#rgBtn").disabled = false;
        if (error){
          aviso(/registered|already/i.test(error.message) ? "Ese correo ya tiene una cuenta. Entra con él o usa «Olvidé mi contraseña»."
            : /signups not allowed|disabled/i.test(error.message) ? "Por ahora no se reciben solicitudes nuevas. Comunícate con la Dirección."
            : "No se pudo enviar la solicitud. Revisa los datos e intenta de nuevo."); return; }
        $("#rgPass").value = "";
        if (data.session) resolve();   // sin confirmación de correo: pasa a la pantalla de cuenta pendiente
        else { mostrar("#lgForm"); aviso("Solicitud enviada. Confirma tu correo con el enlace que te llegó; después, tu sede o la Dirección autorizará tu cuenta.", true); }
      };
    });
  }
}

/* ---------- Código de verificación (MFA). Opcional: se pide a quien registró su código; si el Superusuario
   activa el MFA, quien lo requiera y no lo tenga debe registrarlo antes de entrar. ---------- */
async function verificarMfa(perfil){
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal2") return true;
  const { data: fs } = await sb.auth.mfa.listFactors();
  const factor = (fs?.totp || []).find(f => f.status === "verified");
  if (factor){
    mostrar("#lgMfa"); aviso(""); $("#mfCodigo").value = "";
    return await new Promise(res => {
      $("#lgMfa").onsubmit = async ev => { ev.preventDefault(); $("#mfBtn").disabled = true;
        const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: $("#mfCodigo").value.trim() });
        $("#mfBtn").disabled = false;
        if (error){ aviso("Código incorrecto o vencido. Escribe el número que aparece ahora en tu aplicación."); return; }
        res(true); };
      $("#mfSalir").onclick = async () => { await sb.auth.signOut(); res(false); };
    });
  }
  const [{ data: activo }, { data: cfg }] = await Promise.all([sb.rpc("mfa_activo"), sb.from("config_seguridad").select("valor").eq("clave", "mfa_roles").maybeSingle()]);
  if (!activo || !(cfg?.valor || []).includes(perfil.rol)) return true;
  /* MFA activado para este rol y aún sin código: registrarlo antes de entrar */
  mostrar("#lgMfaAlta"); aviso("");
  const { data: alta, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "CEMEPI " + new Date().toISOString().slice(0, 10) });
  if (error){ aviso("No se pudo preparar el código. Recarga la página."); return false; }
  $("#maQr").src = alta.totp.qr_code; $("#maClave").textContent = alta.totp.secret;
  return await new Promise(res => {
    $("#lgMfaAlta").onsubmit = async ev => { ev.preventDefault();
      const { error: e2 } = await sb.auth.mfa.challengeAndVerify({ factorId: alta.id, code: $("#maCodigo").value.trim() });
      if (e2){ aviso("Código incorrecto. Revisa que escaneaste el código y escribe el número actual."); return; }
      res(true); };
    $("#maSalir").onclick = async () => { await sb.auth.mfa.unenroll({ factorId: alta.id }).catch(() => {}); await sb.auth.signOut(); res(false); };
  });
}

/* Enlace de recuperación de contraseña: pide la nueva antes de entrar, siempre DESPUÉS del código de verificación
   (antes la pantalla del código tapaba la de contraseña nueva y se entraba sin cambiarla). */
async function pedirNuevaContrasena(){
  if (!RECUPERA) return true;
  mostrar("#lgNueva"); aviso("Escribe tu nueva contraseña para terminar."); $("#lgPass2").value = "";
  return await new Promise(res => {
    $("#lgNueva").onsubmit = async ev => { ev.preventDefault();
      const p = $("#lgPass2").value; if (p.length < 10){ aviso("Usa al menos 10 caracteres."); return; }
      const { error } = await sb.auth.updateUser({ password: p });
      if (error){ aviso("No se pudo cambiar la contraseña. Pide un enlace nuevo con «Olvidé mi contraseña»."); return; }
      RECUPERA = false; $("#lgPass2").value = ""; aviso("Contraseña actualizada.", true); res(true); };
  });
}
sb.auth.onAuthStateChange((evento) => {
  /* P90 · la sesión terminó fuera de esta pestaña (otra pestaña, otro dispositivo o la administración de cuentas) */
  if (evento === "SIGNED_OUT" && window.cemepiSesionActiva && !window.cemepiSaliendo){ window.cemepiSaliendo = true; SES.limpiar("revocada"); location.reload(); return; }
  if (evento === "PASSWORD_RECOVERY") RECUPERA = true;   /* respaldo por si la dirección no traía la marca */
});

const { usuario, perfil } = await esperarAcceso();
/* Permisos adicionales que el superusuario le otorgó a esta persona */
/* P52: estas siete consultas se hacían una tras otra (~2.8 s); ahora van en paralelo con el mismo resultado */
const [{ data: permRows }, { data: orgNivel }, { data: rolesRows }, { data: cfgFilas }, { data: asisNivel }, { data: docNivel }, { data: rhNivel }] = await Promise.all([
  sb.from("permisos").select("permiso").eq("user_id", usuario.id),
  sb.rpc("nivel_maximo", { p_modulo: "organizacion" }),
  sb.from("usuario_roles").select("rol,hasta").eq("user_id", usuario.id).is("revocado_en", null),
  sb.from("config_seguridad").select("clave,valor").in("clave", ["inactividad_min", "recordar_inactividad_h", "recordar_max_dias", "compartido_inactividad_min"]),   /* P90 */
  sb.rpc("nivel_maximo", { p_modulo: "asistencia" }),
  sb.rpc("nivel_maximo", { p_modulo: "documentos" }),   /* Módulo 05 */
  sb.rpc("nivel_maximo", { p_modulo: "recursos_humanos" })]);
const cfgSes = Object.fromEntries((cfgFilas || []).map(f => [f.clave, f.valor])), cfgInact = { valor: cfgSes.inactividad_min };   /* P90 */
const misRoles = (rolesRows || []).filter(r => !r.hasta || r.hasta >= new Date().toISOString().slice(0, 10)).map(r => r.rol);   /* Incorporación */   /* Módulo 03 */   /* Módulo 01: 0 sin acceso · 1 lectura · 2 operación · 3 admin · 4 superusuario */
sinPrevia(); login.hidden = true;
const rol = perfil.rol;
const ROL_TXT = { superusuario: "Superusuario", direccion: "Directivo(a)", admin_sede: "Administración de sede", administrativo: "Administrativo", psicologo: "Psicólogo(a)" };
document.body.dataset.rol = rol;
$("#sesionInfo").textContent = `${usuario.email} · ${ROL_TXT[rol] || rol}${perfil.sede ? " · " + perfil.sede : ""}`;
/* P90 · Cerrar la sesión: manual = como siempre (y desactiva «Mantener mi sesión abierta»); por inactividad, plazo o acceso,
   primero guarda el borrador y cierra solo en este dispositivo, para no cerrar las sesiones de los demás dispositivos de la persona. */
async function sesSalir(motivo){
  window.cemepiSaliendo = true; SES.limpiar(motivo === "manual" ? null : motivo);
  if (motivo !== "manual") await Promise.resolve(window.cemepiGuardarBorrador?.()).catch(() => {});
  await sb.auth.signOut(motivo === "manual" ? undefined : { scope: "local" }).catch(() => {});
  location.reload();
}
document.addEventListener("click", ev => { if (ev.target.closest('[data-act="salir"]')) sesSalir("manual"); });

/* ---------- Tiempo activo de uso (solo lo consulta el superusuario) ----------
   Cuenta minutos con la app visible y con actividad en los últimos 5 minutos. */
const sesionUso = crypto.randomUUID();
let ultimaActividad = Date.now(), ultimoEnvio = Date.now(), acumulado = 0;
["pointerdown", "keydown", "scroll", "pointermove"].forEach(t => document.addEventListener(t, () => { ultimaActividad = Date.now(); }, { passive: true, capture: true }));
/* P90 · Sesión en este dispositivo: inactividad, plazo de «Mantener mi sesión abierta», aviso previo y revisión del acceso
   (la lógica vive en app.js: sesVigilar, sesVencida). */
const conCodigo = await sb.auth.mfa.getAuthenticatorAssuranceLevel().then(r => r.data?.currentLevel === "aal2").catch(() => false);   /* D-P90-2 */
SES.vigilar({ rol, uid: usuario.id, cfg: cfgSes, conCodigo, salir: sesSalir,
  revisar: async () => {
    const p = await leerPerfil(usuario.id); if (!p) return "ok";
    if (p.estado !== "activo") return "acceso";
    if (p.rol !== perfil.rol || (p.sede || "") !== (perfil.sede || "")) return "recargar";   /* cambió su rol o su sede */
    const r = await sb.rpc("privacidad_estado_personal");
    if (!r.error && r.data?.exigir && !r.data?.aceptado) return "recargar";   /* nueva versión del Aviso de Privacidad */
    return "ok"; } });
window.cemepiSesionActiva = true;
setInterval(() => {
  const ahora = Date.now(), dt = Math.round((ahora - ultimoEnvio) / 1000); ultimoEnvio = ahora;
  if (!document.hidden && ahora - ultimaActividad < 5 * 60000) acumulado += Math.min(dt, 60);
}, 15000);
setInterval(async () => {
  if (!acumulado) return; const s = Math.min(acumulado, 120); acumulado -= s;
  const { error } = await sb.rpc("registrar_uso", { p_sesion: sesionUso, p_segundos: s }); if (error) acumulado += s;
}, 60000);
window.addEventListener("pagehide", () => { if (acumulado) sb.rpc("registrar_uso", { p_sesion: sesionUso, p_segundos: Math.min(acumulado, 120) }); });

/* ---------- Interfaz que usa la app ---------- */
const db = {
  collection: col => consulta(col),
  doc(path){
    if (/^data\/users\/[^/]+\/perfil$/.test(path)) return {
      async get(){ const data = await leerPerfil(usuario.id);
        return { exists: !!data, data: () => data ? { nombre: data.nombre || "", cedula: data.cedula || "", cedula2: data.cedula2 || "", cedula2Grado: data.cedula2_grado || "", telefono: data.telefono || "", sede: data.sede || "", firma: data.firma || "", firmaW: data.firma_w || 0, firmaH: data.firma_h || 0 } : undefined }; },
      async set(v){ const { error } = await sb.from("perfiles").update({ telefono: v.telefono || "", firma: v.firma || null, firma_w: v.firmaW || null, firma_h: v.firmaH || null }).eq("id", usuario.id);
        if (error) throw err(error); } };
    const [col, id] = path.split("/"); return refDoc(col, id);
  },
};
const user = {
  id: async () => usuario.id,
  can: async n => n === "data.write" ? true : n === "direccion" ? ["superusuario", "direccion"].includes(rol) : n === rol,
  canEdit: async () => ["superusuario", "direccion"].includes(rol),
  profiles: async () => ({}),
};
/* P44 · Registro de exportaciones (110): solo módulo y formato, nunca el nombre del archivo ni su contenido.
   No bloquea la descarga: si la función aún no existe o falla, se ignora. */
function registrarExportacion(filename){
  try{
    const ext = String(filename || "").split(".").pop().toLowerCase();
    const formato = ({ docx: "word", doc: "word", pdf: "pdf", csv: "csv", zip: "zip", json: "json", png: "imagen", jpg: "imagen", jpeg: "imagen" })[ext];
    if (!formato) return;
    const v = String((typeof window.__cemepiVista === "function" && window.__cemepiVista()) || "general").replace(/[^A-Za-z_]/g, "").toLowerCase();
    const modulo = /^[a-z_]{3,30}$/.test(v) ? v : "general";
    sb.rpc("registrar_exportacion", { p_modulo: modulo, p_formato: formato }).then(() => {}, () => {});
  }catch(_){}
}
/* P45 · H-048 (114): errores no controlados del navegador → registro propio en Supabase, sin costo.
   Solo versión, pantalla, mensaje y archivo/línea; el servidor limpia correos y números. Máximo 10 por carga, sin repetir. */
(() => {
  let n = 0; const vistos = new Set();
  async function reportar(msg, fuente, linea){
    try{
      msg = String(msg || "").trim(); if (!msg || n >= 10) return;
      const k = msg + "|" + (fuente || "") + "|" + (linea || ""); if (vistos.has(k)) return; vistos.add(k); n++;
      const { data } = await sb.auth.getSession(); if (!data?.session) return;
      const version = ((await caches.keys().catch(() => [])) || []).find(x => /^cemepi-v\d+/.test(x)) || "";
      const vista = (typeof window.__cemepiVista === "function" && window.__cemepiVista()) || "";
      sb.rpc("registrar_error_app", { p_version: version, p_vista: vista, p_mensaje: msg.slice(0, 500), p_fuente: fuente || null,
        p_linea: Number.isFinite(linea) ? linea : null }).then(() => {}, () => {});
    }catch(_){}
  }
  window.addEventListener("error", e => { if (e?.message) reportar(e.message, e.filename, e.lineno); });
  window.addEventListener("unhandledrejection", e => { const r = e?.reason; reportar(r?.message || String(r || ""), (r?.stack || "").split("\n")[1]?.trim() || "", null); });
})();
const downloads = {
  async save({ filename, data }){
    const blob = data instanceof Blob ? data : new Blob([data]);
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    registrarExportacion(filename);
    return { status: "saved" };
  },
};
/* Funciones de administración: cuentas, sedes y tiempo de uso */
const fallo = e => { throw { code: "invalid_argument", message: amable(String(e?.code || ""), e?.message || String(e)) }; };
const cemepi = {
  rol, sede: perfil.sede || "", nombre: perfil.nombre || "", uid: usuario.id, email: usuario.email, modalidad: perfil.modalidad || null,
  permisos: (permRows || []).map(r => r.permiso),
  orgNivel: orgNivel || 0,
  misRoles, inactividadMin: Number(cfgInact?.valor) || 30, sesCfg: cfgSes, conCodigo,   /* P90 · D-P90-2 */
  asisNivel: asisNivel || 0,
  docNivel: docNivel || 0,
  rhNivel: rhNivel || 0,
  async permisosTodos(){ const { data, error } = await sb.from("permisos").select("user_id,permiso,otorgado_en"); if (error) fallo(error); return data || []; },
  async otorgarPermiso(id, permiso, activo){ const { error } = await sb.rpc("otorgar_permiso", { p_id: id, p_permiso: permiso, p_activo: !!activo }); if (error) fallo(error); },
  async cambiarModalidad(id, m){ const { error } = await sb.rpc("cambiar_modalidad", { p_id: id, p_modalidad: m }); if (error) fallo(error); },
  async sedes(todas){ const { data, error } = await catQ("sedes", { activa: !todas, orden: "nombre" }); if (error) fallo(error); return data || []; },
  async guardarSede(s){ const row = { nombre: s.nombre.trim(), clave: s.clave.trim().toUpperCase(), activa: s.activa !== false };
    if (s.id){ await actualizarV("sedes", s.id, row); return; } const { error } = await sb.from("sedes").insert(row); if (error) fallo(error); },
  /* ---------- Módulo 03 · Asistencia y jornadas (todo se valida en la base: RLS + funciones) ---------- */
  /* INC-016 · Al entrar: solo lo propio, con la misma forma que asisDatos. «personas» se llena solo si ve a alguien más (jefaturas). */
  async asisPropio(desde, hasta){
    const [cf, yoR] = await Promise.all([sb.from("asistencia_config").select("clave,valor"), sb.rpc("mi_colaborador")]);
    if (cf.error) fallo(cf.error); if (yoR.error) fallo(yoR.error);
    const yo = yoR.data, base = { config: Object.fromEntries((cf.data || []).map(c => [c.clave, c.valor])), yo, aplica: false, horarios: [], asignaciones: [], jornadas: [], marcas: [], ajustes: [],
      solicitudes: [], incidencias: [], actividades: [], categorias: [], politicas: [], cortes: [], personas: [], sedes: [], sedeEnt: [], entidades: [], acordados: [], avisosJor: [], movimientos: [],
      movCorrecciones: [], movAjustes: [], fallos: [], fallosPropios: [] };
    if (!yo) return base;
    const ini = desde + "T00:00:00-06:00", fin = hasta + "T23:59:59-06:00", nivel = (asisNivel || 0) >= 1 || rol === "superusuario";
    const [ap, vis, ho, ha, ma, aj, so, inc] = await Promise.all([sb.rpc("asis_aplica", { p_col: yo }), nivel ? { data: [] } : sb.rpc("asis_visibles"),
      sb.from("horarios").select("*"), sb.from("horario_asignaciones").select("*").eq("colaborador_id", yo),
      sb.from("marcas").select("id,colaborador_id,tipo,momento,sede_id,modalidad,metodo").eq("colaborador_id", yo).gte("momento", ini).lte("momento", fin).order("momento"),
      sb.from("marca_ajustes").select("*").eq("colaborador_id", yo).gte("momento", ini).lte("momento", fin),
      sb.from("asistencia_solicitudes").select("*").eq("colaborador_id", yo).order("creado_en", { ascending: false }).limit(100),
      sb.from("incidencias").select("*").eq("colaborador_id", yo).gte("fecha", desde)]);
    for (const r of [ap, ho, ha, ma, aj, so, inc]) if (r.error) fallo(r.error);   /* sin datos seguros no se dibuja «Hoy»: mejor nada que «Sin entrada» */
    if ((vis.data || []).some(v => (v?.asis_visibles ?? v) !== yo)){ const p = await sb.rpc("resumen_asistencia", { p_desde: desde, p_hasta: hasta, p_sede: null }); base.personas = p.error ? [] : p.data || []; }
    return { ...base, aplica: !!ap.data, horarios: ho.data, asignaciones: ha.data, marcas: ma.data, ajustes: aj.data, solicitudes: so.data, incidencias: inc.data }; },
  async asisDatos(desde, hasta){
    /* P97: lo propio se pide aparte y filtrado por persona (≈20 ms); la consulta general evalúa el permiso fila por fila
       y con jefaturas o sedes amplias llegaba al límite de 8 s: si fallaba, «Mi asistencia» quedaba vacía sin avisar. */
    const yoR = await sb.rpc("mi_colaborador"), yoId = yoR.error ? null : yoR.data;
    const ini = desde + "T00:00:00-06:00", fin = hasta + "T23:59:59-06:00", vacio = Promise.resolve({ data: [] });
    const propias = yoId ? Promise.all([
      sb.from("marcas").select("id,colaborador_id,tipo,momento,sede_id,modalidad,metodo").eq("colaborador_id", yoId).gte("momento", ini).lte("momento", fin).order("momento"),
      sb.from("marca_ajustes").select("*").eq("colaborador_id", yoId).gte("momento", ini).lte("momento", fin),
      sb.from("jornada_movimientos").select("id,colaborador_id,entrada_id,tipo,motivo,inicio,fin,cierre,sede_id").eq("colaborador_id", yoId).gte("inicio", ini).lte("inicio", fin).order("inicio"),
      sb.from("asistencia_solicitudes").select("*").eq("colaborador_id", yoId).order("creado_en", { ascending: false }).limit(100),
      sb.from("incidencias").select("*").eq("colaborador_id", yoId).gte("fecha", desde).order("fecha", { ascending: false })]) : Promise.all([vacio, vacio, vacio, vacio, vacio]);
    const q = await Promise.all([
      sb.from("asistencia_config").select("clave,valor"),
      sb.rpc("mi_colaborador"),
      sb.from("horarios").select("*").order("nombre"),
      sb.from("horario_asignaciones").select("*"),
      sb.from("jornadas").select("*"),
      sb.from("marcas").select("id,colaborador_id,tipo,momento,sede_id,modalidad,metodo").gte("momento", desde + "T00:00:00-06:00").lte("momento", hasta + "T23:59:59-06:00").order("momento"),
      sb.from("marca_ajustes").select("*").gte("momento", desde + "T00:00:00-06:00").lte("momento", hasta + "T23:59:59-06:00"),
      sb.from("asistencia_solicitudes").select("*").order("creado_en", { ascending: false }).limit(300),
      sb.from("incidencias").select("*").gte("fecha", desde).order("fecha", { ascending: false }),
      sb.from("actividades").select("*").gte("fecha", desde).lte("fecha", hasta).order("fecha", { ascending: false }),
      sb.from("actividad_categorias").select("*").eq("activo", true),
      sb.from("politicas_asistencia").select("*").order("desde", { ascending: false }),
      sb.from("cortes_asistencia").select("id,entidad_id,desde,hasta,estado,validado_en"),
      sb.rpc("resumen_asistencia", { p_desde: desde, p_hasta: hasta, p_sede: null }),
      catQ("sedes", { activa: true, orden: "nombre" }),
      catQ("sede_entidad"),
      catQ("entidades_fiscales"),
      sb.from("horarios_acordados").select("*").order("propuesto_en", { ascending: false }).limit(500),   /* 117 · P49 */
      sb.rpc("avisos_jornada", { p_desde: desde, p_hasta: hasta }),
      sb.from("jornada_movimientos").select("id,colaborador_id,entrada_id,tipo,motivo,inicio,fin,cierre,sede_id").gte("inicio", desde + "T00:00:00-06:00").lte("inicio", hasta + "T23:59:59-06:00").order("inicio"),   /* 189 · P92 (si no existe: vacío) */
      sb.from("movimiento_correcciones").select("*").order("creado_en", { ascending: false }).limit(300),
      sb.from("movimiento_ajustes").select("*").gte("creado_en", desde + "T00:00:00-06:00")]);
    const val = r => r.error ? [] : (r.data ?? []);
    if (q[0].error) fallo(q[0].error);
    const [cf, yo0, ho, ha, jo, ma0, aj0, so0, inc0, ac, ca, po, co, re, sd, sx, en, hac, avj, mov0, mcor, maj] = q.map(val);
    const pr = await propias, nombres = { 5: "marcaciones", 6: "ajustes", 7: "solicitudes", 8: "incidencias", 13: "equipo", 19: "movimientos" };
    const fallos = Object.entries(nombres).filter(([i]) => q[i].error).map(([, n]) => n);   /* el equipo pudo fallar; lo propio se avisa aparte */
    const fallosPropios = ["marcaciones", "ajustes", "movimientos", "solicitudes", "incidencias"].filter((_, i) => pr[i].error);
    const une = (a, b) => { const m = new Map(a.map(x => [x.id, x])); for (const x of b) m.set(x.id, x); return [...m.values()]; };
    const porMom = k => (x, y) => String(x[k]).localeCompare(String(y[k]));
    const yo = yoId || yo0, ma = une(ma0, val(pr[0])).sort(porMom("momento")), aj = une(aj0, val(pr[1])), mov = une(mov0, val(pr[2])).sort(porMom("inicio")),
          so = une(so0, val(pr[3])).sort((x, y) => String(y.creado_en).localeCompare(String(x.creado_en))), inc = une(inc0, val(pr[4])).sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)));
    const config = Object.fromEntries(cf.map(c => [c.clave, c.valor]));
    let aplica = false; if (yo){ const { data } = await sb.rpc("asis_aplica", { p_col: yo }); aplica = !!data; }
    return { config, yo, aplica, horarios: ho, asignaciones: ha, jornadas: jo, marcas: ma, ajustes: aj, solicitudes: so, incidencias: inc, actividades: ac,
      categorias: ca, politicas: po, cortes: co, personas: re, sedes: sd, sedeEnt: sx, entidades: en, acordados: hac, avisosJor: avj, movimientos: mov, movCorrecciones: mcor, movAjustes: maj,
      fallos, fallosPropios }; },
  async movIniciar(tipo, motivo, clave, cambiar){ const { data, error } = await sb.rpc("mov_iniciar", { p_tipo: tipo, p_motivo: motivo || null, p_clave: clave, p_cambiar: !!cambiar }); if (error) fallo(error); return data; },
  async asisFaltantes(fecha, sede){ const { data, error } = await sb.rpc("asis_registros_faltantes", { p_fecha: fecha || null, p_sede: sede || null }); if (error) fallo(error); return data || []; },
  async movCerrar(id, clave){ const { data, error } = await sb.rpc("mov_cerrar", { p_id: id, p_clave: clave }); if (error) fallo(error); return data; },
  async movPedirCorreccion(id, campo, hora, motivo){ const { data, error } = await sb.rpc("mov_pedir_correccion", { p_mov: id, p_campo: campo, p_hora: hora, p_motivo: motivo }); if (error) fallo(error); return data; },
  async movResolverCorreccion(id, decision, respuesta){ const { error } = await sb.rpc("mov_resolver_correccion", { p_id: id, p_decision: decision, p_respuesta: respuesta || null }); if (error) fallo(error); },
  async registrarMarca(tipo, metodo, modalidad, qr){ const { data, error } = await sb.rpc("registrar_marca", { p_tipo: tipo, p_metodo: metodo, p_modalidad: modalidad || "presencial", p_qr: qr || null, p_agente: navigator.userAgent.slice(0, 200) }); if (error) fallo(error); return data; },
  async qrSede(sede){ const { data, error } = await sb.rpc("qr_sede", { p_sede: sede }); if (error) fallo(error); return (data || [])[0]; },
  async crearSolicitudAsis(s){ const { data, error } = await sb.from("asistencia_solicitudes").insert({ colaborador_id: s.colaborador_id, tipo: s.tipo, fecha: s.fecha, fecha_fin: s.fecha_fin || null,
      hora_propuesta: s.hora_propuesta || null, detalle: s.detalle, estado: "enviada" }).select("id").single(); if (error) fallo(error); return data?.id; },
  async cancelarSolicitudAsis(id){ const { error } = await sb.from("asistencia_solicitudes").update({ estado: "cancelada" }).eq("id", id); if (error) fallo(error); },
  async resolverSolicitudAsis(id, d, r){ const { error } = await sb.rpc("resolver_solicitud_asistencia", { p_id: id, p_decision: d, p_respuesta: r || null }); if (error) fallo(error); },
  async resolverIncidencia(id, e, r, af, at){ const { error } = await sb.rpc("resolver_incidencia", { p_id: id, p_estado: e, p_resolucion: r, p_audiencia_fecha: af || null, p_audiencia_texto: at || null }); if (error) fallo(error); },
  async detectarIncidencias(dia){ const { data, error } = await sb.rpc("detectar_incidencias", { p_dia: dia }); if (error) fallo(error); return data || 0; },
  async crearActividad(a){ const { error } = await sb.from("actividades").insert({ colaborador_id: a.colaborador_id, fecha: a.fecha, categoria: a.categoria, minutos: a.minutos, nota: a.nota || null, sede_id: a.sede_id || null }); if (error) fallo(error); },
  async borrarActividad(id){ const { error } = await sb.from("actividades").delete().eq("id", id); if (error) fallo(error); },
  async validarActividad(id, ok){ const { error } = await sb.rpc("validar_actividad", { p_id: id, p_valida: !!ok }); if (error) fallo(error); },
  async guardarHorario(h){ const row = { nombre: h.nombre, dias: h.dias, inicio: h.inicio, fin: h.fin, descanso_min: Number(h.descanso_min) || 0, sede_id: h.sede_id || null,
      desde: h.desde || undefined, hasta: h.hasta || null, estado: h.estado || "vigente" };
    const { error } = h.id ? await sb.from("horarios").update(row).eq("id", h.id) : await sb.from("horarios").insert(row); if (error) fallo(error); },
  async asignarHorario(a){ const { error } = await sb.from("horario_asignaciones").insert({ colaborador_id: a.colaborador_id, horario_id: a.horario_id, sede_id: a.sede_id,
      modalidad: a.modalidad || "presencial", desde: a.desde || undefined, hasta: a.hasta || null, motivo: a.motivo || null }); if (error) fallo(error); },
  async terminarAsignacion(id, fecha){ const { error } = await sb.from("horario_asignaciones").update({ hasta: fecha }).eq("id", id); if (error) fallo(error); },
  async guardarJornada(j){ const { error } = await sb.from("jornadas").insert({ colaborador_id: j.colaborador_id, horas_semana: j.horas_semana, atencion_h: j.atencion_h || null,
      complementarias_h: j.complementarias_h || null, fuente: j.fuente || "Contrato individual", desde: j.desde || undefined }); if (error) fallo(error); },
  async guardarPolitica(p){ const row = { nombre: p.nombre, descripcion: p.descripcion || null, sedes: p.sedes || null, aplica_a: p.aplica_a || null, condiciones: p.condiciones || null,
      desde: p.desde || undefined, hasta: p.hasta || null, autoriza: p.autoriza || null, estado: p.estado || "vigente" };
    const { error } = p.id ? await sb.from("politicas_asistencia").update(row).eq("id", p.id) : await sb.from("politicas_asistencia").insert(row); if (error) fallo(error); },
  async resumenAsistencia(desde, hasta, sede){ const { data, error } = await sb.rpc("resumen_asistencia", { p_desde: desde, p_hasta: hasta, p_sede: sede || null }); if (error) fallo(error); return data || []; },
  /* 117 · P49 · Registro de jornada 2027: horario acordado (hasta 46 h), avisos y registro para la autoridad */
  async guardarHorarioAcordado(col, desde, bloques, motivo){ const { data, error } = await sb.rpc("guardar_horario_acordado", { p_col: col || null, p_desde: desde, p_bloques: bloques, p_motivo: motivo || null }); if (error) fallo(error); return data; },
  async resolverHorarioAcordado(id, d, r){ const { error } = await sb.rpc("resolver_horario_acordado", { p_id: id, p_decision: d, p_respuesta: r || null }); if (error) fallo(error); },
  async confirmarHorarioAcordado(id){ const { error } = await sb.rpc("confirmar_horario_acordado", { p_id: id }); if (error) fallo(error); },
  async registroJornadaAutoridad(ent, desde, hasta){ const { data, error } = await sb.rpc("registro_jornada_autoridad", { p_entidad: ent, p_desde: desde, p_hasta: hasta }); if (error) fallo(error); return data || []; },
  async jornadaHoy(){ const { data, error } = await sb.rpc("jornada_hoy"); return error ? null : data; },
  async validarCorte(ent, desde, hasta){ const { error } = await sb.rpc("validar_corte", { p_entidad: ent, p_desde: desde, p_hasta: hasta }); if (error) fallo(error); },
  /* ---------- Módulo 05 · Documentos y firmas (Fase E1) ---------- */
  async docsDatos(){
    const r = await Promise.all([
      sb.from("docs").select("*").order("creado_en", { ascending: false }),
      sb.from("doc_versiones").select("*").order("version", { ascending: false }),
      sb.from("doc_tipos").select("*").order("orden"),
      sb.from("doc_categorias").select("*").order("orden"),
      catQ("sedes", { orden: "nombre" }),
      catQ("sede_entidad"),
      catQ("entidades_fiscales"),
      sb.from("colaboradores").select("id,nombre,sede_principal_id,perfil_id,estatus").order("nombre"),
      sb.rpc("mi_colaborador"),
      sb.from("firma_solicitudes").select("*").order("creado_en", { ascending: false }),
      sb.from("firma_participantes").select("*").order("orden"),
      sb.rpc("mis_firmas_pendientes")]);
    for (const x of r) if (x.error) fallo(x.error);
    const [d, v, t, c, s, se, e, co, yo, fs, fp, mp] = r.map(x => x.data);
    return { docs: d || [], versiones: v || [], tipos: t || [], categorias: c || [], sedes: s || [], sedeEnt: se || [], entidades: e || [], colaboradores: co || [], yo: yo || null,
             solicitudes: fs || [], participantes: fp || [], misFirmas: mp || [] };
  },
  async crearDoc(o){ const { data, error } = await sb.rpc("crear_doc", { p_tipo: o.tipo, p_nombre: o.nombre, p_sede: o.sede || null, p_entidad: o.entidad || null,
      p_colaborador: o.colaborador || null, p_vence: o.vence || null, p_etiquetas: o.etiquetas || [], p_confidencialidad: o.confidencialidad || null, p_area: null }); if (error) fallo(error); return data; },
  async actualizarDoc(id, o){ const { error } = await sb.rpc("actualizar_doc", { p_doc: id, p_nombre: o.nombre, p_vence: o.vence || null, p_etiquetas: o.etiquetas || [], p_area: null }); if (error) fallo(error); },
  /* Sube una versión: calcula la huella SHA-256 en el dispositivo, guarda el archivo en el depósito privado y la registra */
  async subirVersionDoc(id, file, motivo){
    const tipos = ["application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document","image/png","image/jpeg",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.openxmlformats-officedocument.presentationml.presentation","text/plain","text/csv"];   /* P75 · 170 */
    if (!tipos.includes(file.type)) fallo({ message: "Solo PDF, Word, Excel, PowerPoint (formatos .docx, .xlsx, .pptx), PNG, JPG, texto o CSV." });
    if (file.size > 20 * 1024 * 1024) fallo({ message: "El archivo pesa más de 20 MB." });
    const buf = await file.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map(b => b.toString(16).padStart(2, "0")).join("");
    const limpio = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
    const ruta = `${id}/${Date.now()}-${limpio}`;
    const up = await sb.storage.from("documentos-institucionales").upload(ruta, file, { contentType: file.type, upsert: false }); if (up.error) fallo(up.error);
    const { data, error } = await sb.rpc("agregar_version_doc", { p_doc: id, p_archivo: ruta, p_nombre_archivo: file.name, p_mime: file.type, p_tamano: file.size, p_sha256: h, p_motivo: motivo });
    if (error) fallo(error); return { version: data, sha256: h }; },
  /* D-P75-7: registra la descarga propia del contrato o del Reglamento y avisa a la Dirección (172) */
  async respaldoPuedo(){ const { data, error } = await sb.rpc("respaldo_puedo"); if (error) fallo(error); return !!data; },
  async respaldoRegistrar(n){ const { data, error } = await sb.rpc("respaldo_registrar", { p_archivos: n }); if (error) fallo(error); return data; },
  async respaldoDireccion(){ const { data, error } = await sb.from("config_seguridad").select("valor").eq("clave", "respaldo_direccion").maybeSingle(); if (error) fallo(error); return data?.valor === true; },
  async respaldoDireccionFijar(v){ const { data, error } = await sb.rpc("respaldo_direccion_fijar", { p_permitir: !!v }); if (error) fallo(error); return data; },
  async acuEntregarCopia(id, fecha){ const { data, error } = await sb.rpc("acuerdo_entregar_copia", { p_acuerdo: id, p_solicitud: fecha || null }); if (error) fallo(error); return data; },
  async descargaRegistrar(tipo, id){ const { data, error } = await sb.rpc("descarga_registrar", { p_tipo: tipo, p_id: id }); if (error) fallo(error); return data; },
  async urlDoc(id, version){ const { data: ruta, error } = await sb.rpc("registrar_descarga_doc", { p_doc: id, p_version: version }); if (error) fallo(error);
    const u = await sb.storage.from("documentos-institucionales").createSignedUrl(ruta, 120); if (u.error) fallo(u.error); return u.data.signedUrl; },
  async huellaDoc(ruta){ const { data, error } = await sb.storage.from("documentos-institucionales").download(ruta); if (error) fallo(error);
    return [...new Uint8Array(await crypto.subtle.digest("SHA-256", await data.arrayBuffer()))].map(b => b.toString(16).padStart(2, "0")).join(""); },
  async emitirDoc(id){ const { data, error } = await sb.rpc("emitir_doc", { p_doc: id }); if (error) fallo(error); return data; },
  async verificarDoc(id){ const { error } = await sb.rpc("verificar_doc", { p_doc: id }); if (error) fallo(error); },
  async archivarDoc(id, motivo){ const { error } = await sb.rpc("archivar_doc", { p_doc: id, p_motivo: motivo }); if (error) fallo(error); },
  async eliminarBorradorDoc(id){ const { error } = await sb.rpc("eliminar_borrador_doc", { p_doc: id }); if (error) fallo(error); },
  /* Archivo de una versión (registra la descarga) para revisarlo, firmarlo o imprimir la firma */
  async archivoDoc(id, version){ const { data: ruta, error } = await sb.rpc("registrar_descarga_doc", { p_doc: id, p_version: version }); if (error) fallo(error);
    const { data, error: e2 } = await sb.storage.from("documentos-institucionales").download(ruta); if (e2) fallo(e2);
    const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await data.arrayBuffer()))].map(b => b.toString(16).padStart(2, "0")).join("");
    return { blob: data, sha256: sha }; },
  async enviarAFirma(id, o){ const { data, error } = await sb.rpc("enviar_a_firma", { p_doc: id, p_modo: o.modo, p_limite: o.limite, p_firmantes: o.firmantes, p_papeles: o.papeles, p_mensaje: o.mensaje || null }); if (error) fallo(error); return data; },
  async firmarDocumento(sol, sha256, acepto, contrasena){ const { data, error } = await sb.rpc("firmar_documento", { p_sol: sol, p_sha256: sha256, p_acepto: acepto, p_contrasena: contrasena, p_agente: navigator.userAgent.slice(0, 200) }); if (error) fallo(error); return data; },
  async rechazarFirma(sol, motivo){ const { error } = await sb.rpc("rechazar_firma", { p_sol: sol, p_motivo: motivo }); if (error) fallo(error); },
  async cancelarFirma(sol, motivo){ const { error } = await sb.rpc("cancelar_firma", { p_sol: sol, p_motivo: motivo }); if (error) fallo(error); },
  async cerrarFirmasVencidas(){ const { data } = await sb.rpc("cerrar_firmas_vencidas"); return data || 0; },
  async misFirmasPendientes(){ const { data, error } = await sb.rpc("mis_firmas_pendientes"); if (error) fallo(error); return data || []; },
  async firmarContrato(id, parte, contrasena){ const { data, error } = await sb.rpc("firmar_contrato", { p_id: id, p_parte: parte, p_acepto: true, p_contrasena: contrasena, p_agente: navigator.userAgent.slice(0, 200) }); if (error) fallo(error); return data; },
  async contratoHuella(id){ const { data, error } = await sb.rpc("contrato_huella", { p_id: id }); if (error) fallo(error); return data; },
  // 168: registro ante el IMSS (historial; el vigente es el primero). Antes de 168 devuelve null (la tabla no existe).
  async imssRegistro(user){ const { data, error } = await sb.from("imss_registro").select("id,fecha_alta,salario_diario,registro_patronal,rfc_empleador,razon_social,nota,creado").eq("user_id", user).order("creado", { ascending: false });
    if (error) return null; return data || []; },
  async imssGuardar(user, r){ const { data, error } = await sb.rpc("imss_guardar", { p_user: user, p_fecha: r.fecha_alta, p_salario: r.salario_diario, p_registro: r.registro_patronal, p_rfc: r.rfc_empleador, p_razon: r.razon_social, p_nota: r.nota || null });
    if (error) fallo(error); return data; },
  async contratoFirmas(id){ const { data, error } = await sb.from("contrato_firmas").select("parte,tipo,fecha,sha256,metodo").eq("contrato_id", id).eq("tipo", "FIRMADA").order("fecha"); if (error) fallo(error); return data || []; },
  /* ---------- Incorporación v2 (en proceso de contratación) ---------- */
  async incDatos(){
    const r = await Promise.all([
      sb.from("incorporaciones").select("*").order("creado_en", { ascending: false }),
      sb.from("inc_tareas").select("*").order("orden"),
      sb.from("inc_evaluaciones").select("*"),
      sb.from("inc_participantes").select("*").is("hasta", null),
      sb.from("inc_reuniones").select("*").order("fecha", { ascending: false }),
      sb.from("inc_historial").select("*").order("fecha"),
      sb.from("inc_rutas").select("*").eq("activa", true).order("orden"),
      sb.from("inc_criterios").select("*").order("orden"),
      sb.from("inc_escala").select("*").order("nivel"),
      sb.from("colaboradores").select("id,nombre,sede_principal_id,perfil_id,estatus,fecha_incorporacion,tipo_funcion").order("nombre"),
      catQ("sedes"),
      catQ("sede_entidad"),
      catQ("entidades_fiscales"),
      sb.rpc("mi_colaborador")]);
    for (const x of r) if (x.error) fallo(x.error);
    const [i, t, e, pa, re, hi, ru, cr, es, c, s, se, en, yo] = r.map(x => x.data);
    /* Módulo 07 · plantillas versionadas (si la migración 047 aún no está, se omiten) */
    const [mo, ma, co, er, rt, ap] = await Promise.all([sb.from("inc_modelos").select("*").order("clave").order("version"), sb.from("inc_modelo_acts").select("*").order("orden"),
      sb.from("inc_competencias").select("*").order("orden"), sb.from("inc_eval_resultados").select("*"), sb.from("inc_retro").select("*"), sb.from("inc_apoyos").select("*").order("creado")]);
    const ex = await sb.from("inc_experiencia").select("id,inc_id,corte,creado");
    return { incs: i || [], tareas: t || [], evals: e || [], participantes: pa || [], reuniones: re || [], historial: hi || [], rutas: ru || [], criterios: cr || [],
             escala: es || [], colaboradores: c || [], sedes: s || [], sedeEnt: se || [], entidades: en || [], yo: yo || null,
             modelos: mo.error ? [] : (mo.data || []), modeloActs: ma.error ? [] : (ma.data || []),
             competencias: co.error ? null : (co.data || []), evalRes: er.error ? [] : (er.data || []), retro: rt.error ? [] : (rt.data || []), apoyos: ap.error ? [] : (ap.data || []), experiencia: ex.error ? null : (ex.data || []) };
  },
  async incAutomaticas(id){ const { data, error } = await sb.rpc("inc_automaticas", { p_inc: id }); if (error) fallo(error); return data || []; },
  async crearIncorporacion(o){ const { data, error } = await sb.rpc("crear_incorporacion", { p_col: o.col, p_estado: o.estado || "en_proceso", p_inicio: o.inicio || null,
      p_inicio_actividades: o.inicioAct || null, p_duracion: o.duracion || 90, p_clase: o.clase || null, p_responsable: o.responsable || null, p_capacitador: o.capacitador || null,
      p_mentor: o.mentor || null, p_supervisor: o.supervisor || null }); if (error) fallo(error); return data; },
  async iniciarProcesoInc(id, inicio, inicioAct){ const { error } = await sb.rpc("iniciar_proceso_inc", { p_inc: id, p_inicio: inicio || null, p_inicio_actividades: inicioAct || null }); if (error) fallo(error); },
  async pasarPreingresoInc(id){ const { error } = await sb.rpc("pasar_preingreso_inc", { p_inc: id }); if (error) fallo(error); },
  async asignarParticipanteInc(id, papel, col){ const { error } = await sb.rpc("asignar_participante_inc", { p_inc: id, p_papel: papel, p_col: col || null }); if (error) fallo(error); },
  async actualizarFichaInc(id, duracion, inicioAct, obs){ const { error } = await sb.rpc("actualizar_ficha_inc", { p_inc: id, p_duracion: duracion, p_inicio_actividades: inicioAct || null, p_observaciones: obs || null }); if (error) fallo(error); },
  async guardarActividadInc(id, tarea, o){ const { data, error } = await sb.rpc("guardar_actividad_inc", { p_inc: id, p_tarea: tarea || null, p_area: o.area || null, p_nombre: o.nombre,
      p_descripcion: o.descripcion || null, p_competencia: o.competencia || null, p_responsable: o.responsable || null, p_fecha: o.fecha || null }); if (error) fallo(error); return data; },
  async avanzarActividadInc(tarea, estado, evidencia, resultado, retro, demostrada){ const q = { p_tarea: tarea, p_estado: estado, p_evidencia: evidencia || null,
      p_resultado: resultado || null, p_retro: retro || null }; if (demostrada !== undefined && demostrada !== null) q.p_demostrada = !!demostrada;
    const { error } = await sb.rpc("avanzar_actividad_inc", q); if (error) fallo(error); },
  /* Módulo 07 · O1 */
  async crearIncV3(o){ const { data, error } = await sb.rpc("crear_incorporacion_v3", { p_col: o.col, p_modelo: o.modelo, p_estado: o.modo, p_prevista: o.prevista || null,
      p_inicio: o.inicio || null, p_inicio_actividades: o.inicioAct || null, p_objetivos: o.objetivos || null, p_responsable: o.responsable || null, p_capacitador: o.capacitador || null,
      p_mentor: o.mentor || null, p_supervisor: o.supervisor || null, p_clase: o.clase || null }); if (error) fallo(error); return data; },
  async incCoincidencias(texto){ const { data, error } = await sb.rpc("inc_coincidencias", { p_texto: texto }); if (error) fallo(error); return data || []; },
  async reprogramarActividadInc(tarea, fecha, motivo){ const { error } = await sb.rpc("reprogramar_actividad_inc", { p_tarea: tarea, p_fecha: fecha, p_motivo: motivo }); if (error) fallo(error); },
  async reconstruirActividadInc(tarea, fecha, nota){ const { error } = await sb.rpc("reconstruir_actividad_inc", { p_tarea: tarea, p_fecha: fecha, p_nota: nota }); if (error) fallo(error); },
  async pausarInc(inc, motivo){ const { error } = await sb.rpc("pausar_inc", { p_inc: inc, p_motivo: motivo }); if (error) fallo(error); },
  async reanudarInc(inc, motivo){ const { error } = await sb.rpc("reanudar_inc", { p_inc: inc, p_motivo: motivo || null }); if (error) fallo(error); },
  async recalcularFechasInc(inc, nueva, aplicar, motivo){ const { data, error } = await sb.rpc("recalcular_fechas_inc", { p_inc: inc, p_nueva: nueva, p_aplicar: !!aplicar, p_motivo: motivo || null }); if (error) fallo(error); return data || []; },
  async guardarModeloInc(m){ const { data, error } = await sb.rpc("guardar_modelo_inc", { p_id: m.id || null, p_clave: m.clave, p_nombre: m.nombre, p_descripcion: m.descripcion || null,
      p_base: m.base, p_duracion: m.duracion || 90, p_puestos: m.puestos || [], p_sedes: m.sedes || [], p_acts: m.acts || null }); if (error) fallo(error); return data; },
  async publicarModeloInc(id){ const { error } = await sb.rpc("publicar_modelo_inc", { p_id: id }); if (error) fallo(error); },
  async copiarModeloInc(id, clave, nombre){ const { data, error } = await sb.rpc("copiar_modelo_inc", { p_id: id, p_nueva_clave: clave || null, p_nombre: nombre || null }); if (error) fallo(error); return data; },
  async guardarEvaluacionV3(o){ const { data, error } = await sb.rpc("guardar_evaluacion_v3", { p_inc: o.inc, p_tipo: o.tipo, p_corte: o.corte ?? null, p_evaluador: o.evaluador,
      p_resultados: o.resultados || [], p_reflexion: o.reflexion || null, p_fortalezas: o.fortalezas || null, p_necesidades: o.necesidades || null, p_acuerdos: o.acuerdos || null,
      p_proxima: o.proxima || null, p_motivo: o.motivo || null, p_cerrar: !!o.cerrar, p_eval: o.evalId || null }); if (error) fallo(error); return data; },
  async incGenerarAvisos(){ const { data, error } = await sb.rpc("inc_generar_avisos"); if (error) fallo(error); return data; },
  async vincularDocActividadInc(tarea, doc){ const { error } = await sb.rpc("vincular_doc_actividad_inc", { p_tarea: tarea, p_doc: doc || null }); if (error) fallo(error); },
  async guardarExperienciaInc(inc, corte, resp, comentario){ const { error } = await sb.rpc("guardar_experiencia_inc", { p_inc: inc, p_corte: corte, p_respuestas: resp, p_comentario: comentario || null }); if (error) fallo(error); },
  async incExperienciaResumen(){ const { data, error } = await sb.rpc("inc_experiencia_resumen"); if (error) return []; return data || []; },
  async guardarRetroInc(inc, tipo, texto, vis, prox){ const { data, error } = await sb.rpc("guardar_retro_inc", { p_inc: inc, p_tipo: tipo, p_texto: texto, p_visibilidad: vis || "compartida", p_proxima: prox || null }); if (error) fallo(error); return data; },
  async responderRetroInc(id, texto){ const { error } = await sb.rpc("responder_retro_inc", { p_retro: id, p_respuesta: texto }); if (error) fallo(error); },
  async guardarApoyoInc(inc, id, datos){ const { data, error } = await sb.rpc("guardar_apoyo_inc", { p_inc: inc, p_id: id || null, p_datos: datos }); if (error) fallo(error); return data; },
  async guardarCompetenciaInc(c){ const { data, error } = await sb.rpc("guardar_competencia_inc", { p_id: c.id || null, p_base: c.base, p_nombre: c.nombre, p_descripcion: c.descripcion || null,
      p_indicadores: c.indicadores || [], p_activa: c.activa ?? true, p_validada: c.validada ?? null }); if (error) fallo(error); return data; },
  async estadoModeloInc(id, accion){ const { error } = await sb.rpc("estado_modelo_inc", { p_id: id, p_accion: accion }); if (error) fallo(error); },
  async guardarEvaluacionInc(inc, corte, evaluador, competencias, puntajes, o, cerrar){ const { error } = await sb.rpc("guardar_evaluacion_inc", { p_inc: inc, p_corte: corte, p_evaluador: evaluador,
      p_competencias: competencias, p_puntajes: puntajes, p_fortalezas: o.fortalezas || null, p_mejoras: o.mejoras || null, p_evidencias: o.evidencias || null, p_plan_mejora: o.plan || null, p_cerrar: !!cerrar });
    if (error) fallo(error); },
  async registrarReunionInc(inc, o){ const { error } = await sb.rpc("registrar_reunion_inc", { p_inc: inc, p_fecha: o.fecha || null, p_acuerdos: o.acuerdos || null, p_avances: o.avances || null,
      p_dificultades: o.dificultades || null, p_refuerzos: o.refuerzos || null, p_compromiso: o.compromiso || null, p_para: o.para || null }); if (error) fallo(error); },
  async cumplirCompromisoInc(id){ const { error } = await sb.rpc("cumplir_compromiso_inc", { p_reunion: id }); if (error) fallo(error); },
  async recomendarInc(inc, reco, motivo){ const { error } = await sb.rpc("recomendar_incorporacion", { p_inc: inc, p_recomendacion: reco, p_motivo: motivo }); if (error) fallo(error); },
  async decidirInc(inc, decision, motivo, fechaRev, resultado){ const { data, error } = await sb.rpc("decidir_incorporacion", { p_inc: inc, p_decision: decision, p_motivo: motivo,
      p_fecha_revision: fechaRev || null, p_resultado: resultado || null }); if (error) fallo(error); return data; },
  async cancelarInc(inc, motivo){ const { error } = await sb.rpc("cancelar_incorporacion", { p_inc: inc, p_motivo: motivo }); if (error) fallo(error); },
  async expedienteDocs(col){ const { data, error } = await sb.rpc("expediente_docs", { p_colaborador: col }); if (error) fallo(error); return data || []; },
  async guardarConfigAsistencia(clave, valor){ const { error } = await sb.rpc("guardar_config_asistencia", { p_clave: clave, p_valor: valor }); if (error) fallo(error); },
  /* ---------- Módulo 02 · Usuarios, perfiles y permisos ---------- */
  async segDatos(){
    const amplio = rol === "superusuario" || misRoles.includes("auditor");
    const q = await Promise.all([
      sb.from("roles").select("*").order("base", { ascending: false }),
      sb.from("rol_accesos").select("*"),
      sb.from("usuario_roles").select("*").is("revocado_en", null),
      sb.from("accesos").select("*").is("revocado_en", null).order("otorgado_en", { ascending: false }),
      sb.from("solicitudes_acceso").select("*").order("creado_en", { ascending: false }),
      sb.from("eventos_seguridad").select("*").order("fecha", { ascending: false }).limit(400),
      sb.from("config_seguridad").select("*"),
      amplio ? sb.rpc("usuarios_seguridad") : Promise.resolve({ data: [] }),
      amplio ? sb.rpc("sesiones_activas") : sb.rpc("mis_sesiones"),
      catQ("perfiles", { orden: "nombre" }),
      catQ("sedes"),
      catQ("sede_entidad"),
      catQ("entidades_fiscales")]);
    for (const r of q) if (r.error) fallo(r.error);
    const [ro, ra, ur, ac, so, ev, cf, us, se, pf, sd, sx, en] = q.map(r => r.data || []);
    return { roles: ro, rolAccesos: ra, usuarioRoles: ur, accesos: ac, solicitudes: so, eventos: ev,
      config: Object.fromEntries(cf.map(c => [c.clave, c.valor])), seguridad: us, sesiones: se, perfiles: pf, sedes: sd, sedeEnt: sx, entidades: en }; },
  /* P83 · Vista por cuenta y perfil (183): solo Superusuario; configuración de permisos, sin contenido clínico */
  get privacidadHay(){ return privHay; },
  async privacidadVigente(){ const { data, error } = await sb.rpc("privacidad_estado_personal"); if (error) return null; return data?.aviso || null; },   /* P84 */
  privacidadVer(a){ privDialogo(a); },
  async suVistaCuentas(tipo){ const { data, error } = await sb.rpc("su_vista_cuentas", { p_tipo: tipo }); if (error) fallo(error); return data || []; },
  async suVistaConfig(uid, sede, modo){ const { data, error } = await sb.rpc("su_vista_config", { p_user: uid, p_sede: sede || null, p_modo: modo || "lectura" }); if (error) fallo(error); return data || {}; },
  async suVistaSalida(uid, modo){ const { error } = await sb.rpc("su_vista_salida", { p_user: uid, p_modo: modo || "lectura" }); if (error) fallo(error); },
  /* Solo la cantidad de expedientes asignados a una cuenta (sin datos de consultantes); la RLS decide qué se cuenta */
  async expedientesDeCuenta(uid){ const t = await sb.from("terapeutas").select("id").eq("user_id", uid); if (t.error) fallo(t.error);
    const ids = (t.data || []).map(x => x.id); if (!ids.length) return 0;
    const { count, error } = await sb.from("expedientes").select("id", { count: "exact", head: true }).in("terapeuta_id", ids); if (error) fallo(error);
    if (typeof count !== "number") throw new Error("No se pudo contar."); return count; },
  async accesoEfectivo(uid){ const { data, error } = await sb.rpc("acceso_efectivo", { p_user: uid }); if (error) fallo(error); return data || []; },
  async cambiarEstadoCuenta(id, estado, motivo){ const { error } = await sb.rpc("cambiar_estado_cuenta", { p_id: id, p_estado: estado, p_motivo: motivo }); if (error) fallo(error); },
  async asignarRol(uid, r, hasta, motivo){ const { error } = await sb.rpc("asignar_rol", { p_user: uid, p_rol: r, p_hasta: hasta || null, p_motivo: motivo }); if (error) fallo(error); },
  async retirarRol(id, motivo){ const { error } = await sb.rpc("retirar_rol", { p_id: id, p_motivo: motivo }); if (error) fallo(error); },
  async otorgarAcceso(a){ const { data, error } = await sb.rpc("otorgar_acceso", { p_user: a.user, p_efecto: a.efecto, p_alcance: a.alcance, p_alcance_id: a.alcance_id || null,
      p_modulo: a.modulo, p_nivel: a.nivel || 0, p_especiales: a.especiales || [], p_desde: a.desde || null, p_hasta: a.hasta || null, p_motivo: a.motivo }); if (error) fallo(error); return data; },
  async revocarAcceso(id, motivo){ const { error } = await sb.rpc("revocar_acceso", { p_id: id, p_motivo: motivo }); if (error) fallo(error); },
  async crearSolicitud(s){ const { error } = await sb.from("solicitudes_acceso").insert({ sede_id: s.sede_id || null, entidad_id: s.entidad_id || null, modulo: s.modulo,
      funcionalidad: s.funcionalidad || null, nivel: s.nivel || 1, justificacion: s.justificacion, hasta: s.hasta || null }); if (error) fallo(error); },
  async cancelarSolicitud(id){ const { error } = await sb.from("solicitudes_acceso").update({ estado: "cancelada" }).eq("id", id); if (error) fallo(error); },
  async responderSolicitud(id, decision, respuesta, nivel, hasta){ const { error } = await sb.rpc("responder_solicitud", { p_id: id, p_decision: decision, p_respuesta: respuesta || null, p_nivel: nivel ?? null, p_hasta: hasta || null }); if (error) fallo(error); },
  async cerrarSesionUsuario(id){ const { error } = await sb.rpc("cerrar_sesion_usuario", { p_sesion: id }); if (error) fallo(error); },
  async cerrarMiSesion(id){ const { error } = await sb.rpc("cerrar_mi_sesion", { p_sesion: id }); if (error) fallo(error); },
  async cerrarMisOtrasSesiones(){ const { error } = await sb.auth.signOut({ scope: "others" }); if (error) fallo(error); },
  async guardarConfigSeguridad(clave, valor){ const { error } = await sb.rpc("guardar_config_seguridad", { p_clave: clave, p_valor: valor }); if (error) fallo(error); },
  async guardarRol(r){ const row = { nombre: r.nombre, descripcion: r.descripcion || null, plantilla: !!r.plantilla, activo: r.activo !== false };
    const { error } = r.nuevo ? await sb.from("roles").insert({ clave: r.clave, ...row }) : await sb.from("roles").update(row).eq("clave", r.clave); if (error) fallo(error); },
  async guardarRolAccesos(clave, filas){ const { error: e1 } = await sb.from("rol_accesos").delete().eq("rol", clave); if (e1) fallo(e1);
    if (filas.length){ const { error } = await sb.from("rol_accesos").insert(filas.map(f => ({ rol: clave, alcance: f.alcance, modulo: f.modulo, nivel: f.nivel }))); if (error) fallo(error); } },
  async registrarDenegado(recurso){ await sb.rpc("registrar_denegado", { p_recurso: String(recurso || "").slice(0, 200) }).catch(() => {}); },
  async adminUsuarios(cuerpo){ const { data, error } = await sb.functions.invoke("admin-usuarios", { body: cuerpo });
    if (error){ let m = ""; try{ m = (await error.context?.json?.())?.error || ""; }catch{} fallo({ message: m || error.message }); } if (data?.error) fallo({ message: data.error }); return data; },
  /* 203 · Control de cambios documentales (P103 F1, D-P103-3): lectura con RLS; el servidor decide quién ve cada folio */
  async cdocLista(){ const { data, error } = await sb.from("cambios_documentales").select("*, colaboradores(nombre)").order("propuesto_en", { ascending: false }).limit(300);
    if (error) fallo(error); return data || []; },
  async cdocPersonas(){ const { data, error } = await sb.from("colaboradores").select("id,nombre,estatus").neq("estatus", "baja").order("nombre");
    if (error) fallo(error); return data || []; },
  async cdocRegistrar(campo, col, antes, despues, det, vigencia, nota){ const { data, error } = await sb.rpc("cdoc_registrar_manual", { p_campo: campo, p_colaborador: col || null,
      p_antes: antes || null, p_despues: despues, p_det: det || {}, p_vigencia: vigencia || null, p_nota: nota || null }); if (error) fallo(error); return data; },
  async cdocMover(folio, estado, motivo, ruta, evidencia){ const { data, error } = await sb.rpc("cdoc_mover", { p_folio: folio, p_estado: estado, p_motivo: motivo || null,
      p_ruta: ruta || null, p_evidencia: evidencia || null }); if (error) fallo(error); return data; },
  async cdocHistorial(folio){ const { data, error } = await sb.from("cambios_documentales_historial").select("*").eq("folio", folio).order("en");
    if (error) fallo(error); return data || []; },
  /* 169 · Tonalli Lex (P74, D-P74-1/2): todo lo valida el servidor (Superusuario con sesión aal2) */
  async lexResumen(){ const { data, error } = await sb.rpc("lex_resumen"); if (error) fallo(error); return data || {}; },
  async lexDatos(){ const [a, b] = await Promise.all([sb.from("lex_items").select("*").order("id"), sb.from("lex_preguntas").select("*").order("id")]);
    if (a.error) fallo(a.error); if (b.error) fallo(b.error); return { items: a.data || [], preguntas: b.data || [] }; },
  async lexResponder(id, accion, texto){ const { data, error } = await sb.rpc("lex_responder", { p_id: id, p_accion: accion, p_texto: texto || null }); if (error) fallo(error); return data; },
  /* P75 · Tonalli Docs: índice único del Superusuario con aal2 (el servidor lo exige) */
  async docsIndice(){ const [r, t] = await Promise.all([sb.rpc("docs_indice"), sb.from("doc_tipos").select("clave,nombre,categoria,confidencialidad,vence,activo").eq("activo", true).order("orden")]);
    if (r.error) fallo(r.error); if (t.error) fallo(t.error); return { ...(r.data || {}), tipos: t.data || [] }; },
  async docsVincularSedes(doc, sedes){ const { data, error } = await sb.rpc("docs_vincular_sedes", { p_doc: doc, p_sedes: sedes }); if (error) fallo(error); return data; },
  async docsUltimoRespaldo(){ const { data, error } = await sb.from("docs_lotes").select("creado,estado").eq("filtro->>respaldo", "true").order("creado", { ascending: false }).limit(1); if (error) fallo(error); return (data || [])[0] || null; },
  async docsRegistrarLote(o){ const { data, error } = await sb.rpc("docs_registrar_lote", { p_filtro: o.filtro || {}, p_esperados: o.esperados, p_incluidos: o.incluidos, p_sha256: o.sha256 || null, p_clinico: !!o.clinico, p_finalidad: o.finalidad || null }); if (error) fallo(error); return data; },
  async archivoPersonalPorId(id){ const { data, error } = await sb.from("documentos_personal").select("archivo").eq("id", id).maybeSingle(); if (error) fallo(error); if (!data) fallo({ message: "Documento no encontrado." });
    const d = await sb.storage.from("documentos-personal").download(data.archivo); if (d.error) fallo(d.error); return d.data; },
  async mfaFactores(){ const { data } = await sb.auth.mfa.listFactors(); return (data?.totp || []); },
  async mfaNivel(){ const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); return data || {}; },
  async mfaAlta(nombre){ const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: nombre }); if (error) fallo(error); return { id: data.id, qr: data.totp.qr_code, clave: data.totp.secret }; },
  async mfaConfirmar(id, codigo){ const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: id, code: codigo }); if (error) fallo(error); },
  async mfaQuitar(id){ const { error } = await sb.auth.mfa.unenroll({ factorId: id }); if (error) fallo(error); },
  async cerrarSesion(){ await sesSalir("manual"); },
  /* ---------- Módulo 01 · Organización (catálogos). Todo pasa por RLS y el servicio de permisos de la base ---------- */
  async orgCatalogos(){
    const q = await Promise.all([
      catQ("sedes", { orden: "nombre" }),
      catQ("sede_entidad"),
      catQ("entidades_fiscales", { principalPrimero: true }),
      sb.from("entidades_fiscales_datos").select("*"),
      sb.from("areas").select("*").order("nombre"),
      sb.from("puestos").select("*").order("codigo"),
      sb.from("posiciones").select("*").order("created_at"),
      sb.rpc("sedes_autorizadas", { p_modulo: "organizacion" }),
      sb.from("colaboradores").select("id,nombre,perfil_id,sede_principal_id,tipo_funcion,perfil_profesional,fecha_incorporacion,estatus,version_edicion,reservado,vinculo_persona").order("nombre"),
      sb.from("asignaciones").select("id,colaborador_id,posicion_id,sede_id,principal,desde,hasta"),
      sb.from("relaciones").select("*").order("desde", { ascending: false })]);
    for (const r of q) if (r.error) fallo(r.error);
    const [sd, se, en, ed, ar, pu, po, au, co, asg, rel] = q.map(r => r.data || []);
    verAnotar("sedes", sd); verAnotar("entidades_fiscales", en); verAnotar("areas", ar); verAnotar("puestos", pu); verAnotar("posiciones", po); verAnotar("colaboradores", co);
    const aut = au.map(x => typeof x === "string" ? x : x.sedes_autorizadas);
    const niveles = {};
    { const { data: ns, error: ne } = await sb.rpc("niveles_sedes", { p_modulo: "organizacion", p_sedes: aut });   /* P52 · 126: una consulta en lugar de una por sede */
      if (!ne && Array.isArray(ns)) ns.forEach(x => { niveles[x.sede_id] = x.nivel || 0; });
      else await Promise.all(aut.map(async id => { const { data } = await sb.rpc("nivel_acceso", { p_modulo: "organizacion", p_sede: id }); niveles[id] = data || 0; })); }
    /* Avisos por cambio de sede o puesto (migración 039): cada quien recibe solo los que le tocan */
    const { data: rv } = await sb.from("revisiones").select("*").order("creado_en", { ascending: false }).limit(500);
    /* P38: pendientes de la estructura (solo Superusuario y Dirección; a los demás la función les responde con error y se omite) */
    const { data: val, error: eVal } = await sb.rpc("org_validar");
    const { data: dir } = await sb.rpc("org_direccion");   /* 094: Dirección General y quienes le reportan, visible para toda cuenta */
    return { direccion: dir || null, validacion: eVal ? null : (val || []), sedes: sd, sedeEnt: se, entidades: en, datosFiscales: ed, areas: ar, puestos: pu, posiciones: po, autorizadas: aut, niveles, colaboradores: co, asignaciones: asg, relaciones: rel, revisiones: rv || [] }; },
  async orgSincronizarEquipos(){ const { data, error } = await sb.rpc("org_sincronizar_equipos"); if (error) fallo(error); return data; },
  /* ---------- Módulo 06 · Mi espacio (solo lo propio: las funciones no reciben identificadores) ---------- */
  async miFicha(){ const { data, error } = await sb.rpc("mi_ficha"); if (error) fallo(error); return data; },
  async miEquipo(){ const { data, error } = await sb.rpc("mi_equipo"); if (error) fallo(error); return data; },
  async recorrido(){ const { data, error } = await sb.from("portal_preferencias").select("recorrido").maybeSingle(); if (error) return {}; return data?.recorrido || {}; },
  async guardarRecorrido(r){ const { error } = await sb.from("portal_preferencias").upsert({ perfil_id: usuario.id, recorrido: r, actualizado: new Date().toISOString() }); if (error) fallo(error); },
  /* Solicitudes generales (Módulo 06 · P2): todo se valida en la base */
  async solDatos(){
    const q = await Promise.all([
      sb.from("sol_tipos").select("*").order("orden"),
      sb.from("solicitudes").select("*").eq("solicitante", usuario.id).order("creado_en", { ascending: false }).limit(200),
      sb.rpc("solicitudes_por_resolver"),
      sb.rpc("sol_personas")]);
    q.forEach(r => { if (r.error) fallo(r.error); });
    return { tipos: q[0].data || [], mias: q[1].data || [], porResolver: q[2].data || [], personas: q[3].data || [] };
  },
  async solEventos(id){ const { data, error } = await sb.from("sol_eventos").select("*").eq("solicitud_id", id).order("momento"); if (error) fallo(error); return data || []; },
  async solicitud(id){ const { data, error } = await sb.from("solicitudes").select("*").eq("id", id).maybeSingle(); if (error) fallo(error); return data; },
  async crearSolicitud(tipo, detalle, datos, asunto, enviar, clave){ const { data, error } = await sb.rpc("crear_solicitud", { p_tipo: tipo, p_detalle: detalle, p_datos: datos || {}, p_asunto: asunto || null, p_enviar: !!enviar, p_clave: clave || null }); if (error) fallo(error); return data; },
  async editarBorradorSolicitud(id, detalle, datos, asunto){ const { error } = await sb.rpc("editar_borrador_solicitud", { p_id: id, p_detalle: detalle, p_datos: datos || {}, p_asunto: asunto || null }); if (error) fallo(error); },
  async enviarSolicitud(id){ const { data, error } = await sb.rpc("enviar_solicitud", { p_id: id }); if (error) fallo(error); return data; },
  async cancelarSolicitud(id, motivo){ const { error } = await sb.rpc("cancelar_solicitud", { p_id: id, p_motivo: motivo || null }); if (error) fallo(error); },
  async responderInfoSolicitud(id, t){ const { error } = await sb.rpc("responder_info_solicitud", { p_id: id, p_texto: t }); if (error) fallo(error); },
  async resolverSolicitud(id, accion, t){ const { data, error } = await sb.rpc("resolver_solicitud", { p_id: id, p_accion: accion, p_texto: t || null }); if (error) fallo(error); return data; },
  async guardarTipoSolicitud(clave, cambios){ const { error } = await sb.from("sol_tipos").update(cambios).eq("clave", clave); if (error) fallo(error); },
  async notificaciones(){
    /* La cuenta gestora de sede también ve (solo lectura) las de psicólogos y administrativos de su sede (068) */
    let r = await sb.from("notificaciones").select("*, persona:perfiles!notificaciones_para_fkey(nombre)").order("creado", { ascending: false }).limit(80);
    if (r.error) r = await sb.from("notificaciones").select("*").order("creado", { ascending: false }).limit(40);
    return r.error ? [] : (r.data || []); },
  async marcarLeidas(ids){ if (!ids?.length) return; const { error } = await sb.from("notificaciones").update({ leida: true }).in("id", ids).eq("para", usuario.id); if (error) fallo(error); },
  /* Vacaciones y permisos (Módulo 06 · P3) */
  async saldoVacaciones(col, periodo){ const { data, error } = await sb.rpc("saldo_vacaciones", { p_col: col || null, p_periodo: periodo || null }); if (error) fallo(error); return data; },
  async vacDiasEstimados(d, h){ const { data, error } = await sb.rpc("vac_dias_estimados", { p_desde: d, p_hasta: h }); if (error) return null; return data; },
  async vacSaldos(){ const { data, error } = await sb.from("vac_saldos").select("*"); if (error) return []; return data || []; },
  async registrarSaldoVacaciones(col, periodo, dias, corte, nota){ const { error } = await sb.rpc("registrar_saldo_vacaciones", { p_col: col, p_periodo: periodo, p_dias: dias, p_fecha_corte: corte || null, p_nota: nota || null }); if (error) fallo(error); },
  async coberturaSede(desde, hasta, sede){ const { data, error } = await sb.rpc("cobertura_sede", { p_desde: desde, p_hasta: hasta, p_sede: sede || null }); if (error) fallo(error); return data || []; },
  async evidencias(){ const { data, error } = await sb.from("asis_evidencias").select("*"); if (error) return []; return data || []; },
  async subirEvidencia(solId, file){
    if (!/^(application\/pdf|image\/(png|jpeg))$/.test(file.type)) throw { message: "Solo PDF, PNG o JPG." };
    if (file.size > 5 * 1024 * 1024) throw { message: "El archivo pesa más de 5 MB." };
    const ext = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
    const ruta = `${usuario.id}/${solId}-${Date.now()}.${ext}`;
    const up = await sb.storage.from("evidencias-asistencia").upload(ruta, file, { contentType: file.type, upsert: false }); if (up.error) fallo(up.error);
    const { error } = await sb.from("asis_evidencias").insert({ solicitud_id: solId, archivo: ruta, nombre: (file.name || "").slice(0, 120) }); if (error) fallo(error); },
  async urlEvidencia(archivo){ const { data, error } = await sb.storage.from("evidencias-asistencia").createSignedUrl(archivo, 120); if (error) fallo(error); return data.signedUrl; },
  // Módulo 06 · P5 Calendario y comunidad
  async miCalendario(desde, hasta){ const { data, error } = await sb.rpc("mi_calendario", { p_desde: desde, p_hasta: hasta }); if (error) fallo(error); return data || []; },
  async misComunicados(){ const { data, error } = await sb.rpc("mis_comunicados"); if (error) return []; return data || []; },
  async comunicados(){ const { data, error } = await sb.from("comunicados").select("*").order("publicado_en", { ascending: false }); if (error) return []; return data || []; },
  async docsComunicables(){ const { data, error } = await sb.from("docs").select("id,folio,nombre,tipo,estado,sede_id,version").in("tipo", ["politica","circular","oficio"]).in("estado", ["firmado","vigente"]).order("creado_en", { ascending: false });
    if (error) return []; return data || []; },
  async publicarComunicado(c){ const { data, error } = await sb.rpc("publicar_comunicado", { p_doc: c.doc, p_titulo: c.titulo, p_resumen: c.resumen || null, p_alcance: c.alcance,
      p_sedes: c.sedes || [], p_roles: c.roles || [], p_entidad: c.entidad || null, p_acuse: !!c.acuse, p_vigente_hasta: c.vigente || null }); if (error) fallo(error); return data; },
  async retirarComunicado(id, motivo){ const { error } = await sb.rpc("retirar_comunicado", { p_id: id, p_motivo: motivo }); if (error) fallo(error); },
  async acusarComunicado(id){ const { error } = await sb.rpc("acusar_comunicado", { p_id: id }); if (error) fallo(error); },
  async comunicadoSeguimiento(id){ const { data, error } = await sb.rpc("comunicado_seguimiento", { p_id: id }); if (error) fallo(error); return data || []; },
  // Módulo 06 · P4 Perfil profesional (declarar no habilita la atención clínica)
  async compCatalogo(){ const { data, error } = await sb.from("comp_catalogo").select("*").order("tipo").order("orden").order("valor"); if (error) return []; return data || []; },
  async competencias(perfil){ let q = sb.from("competencias").select("*").order("tipo").order("valor"); if (perfil) q = q.eq("perfil_id", perfil);
    const { data, error } = await q; if (error) fallo(error); return data || []; },
  async compPorVerificar(){ const { data, error } = await sb.rpc("competencias_por_verificar"); if (error) return []; return data || []; },
  /* ---------- Catálogo maestro de puestos y competencias (migraciones 050/051) ----------
     Asignar un perfil o evaluar una competencia NUNCA concede accesos (lo garantiza la base). */
  /* INC-016: para saber si alguien ve el catálogo (edita o acompaña a otras personas) no hace falta bajarlo completo */
  async catAcompana(){
    const [e, y] = await Promise.all([sb.rpc("cat_edito"), sb.rpc("mi_colaborador")]); if (e.data) return true; if (!y.data) return false;
    const r = await sb.from("relaciones").select("desde,hasta").eq("de_id", y.data).in("tipo", ["administrativa", "supervision_clinica"]); if (r.error) fallo(r.error);
    const d = new Date(), hoy = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return (r.data || []).some(x => x.desde <= hoy && (!x.hasta || x.hasta >= hoy)); },
  async catDatos(){
    /* P89: el grafo y el banco de selección se piden al mismo tiempo que el catálogo (antes, en dos esperas encadenadas al final) */
    const extras = Promise.all([this.grafoDatos(), this.selDatos()]);
    const q = await Promise.all([
      sb.from("dic_competencias").select("*").order("clave"),
      sb.from("perfiles_ideales").select("*").order("clave"),
      sb.from("perfil_versiones").select("*").order("version"),
      sb.from("perfil_competencias").select("*").order("orden").range(0, 4999),
      sb.from("puestos").select("id,codigo,nombre,area_id,estatus").order("codigo"),
      sb.from("areas").select("id,nombre,estatus").order("nombre"),
      sb.rpc("catalogo_resumen"),
      sb.from("colaborador_perfiles").select("*").order("desde"),
      sb.from("colaboradores").select("id,nombre,perfil_id,sede_principal_id,estatus").order("nombre"),
      sb.from("relaciones").select("tipo,de_id,a_id,desde,hasta"),
      sb.from("asignaciones").select("colaborador_id,posicion_id,desde,hasta"),
      sb.from("posiciones").select("id,puesto_id,sede_id"),
      sb.from("cat_cargas").select("*").order("fecha", { ascending: false }).limit(20),
      sb.rpc("cat_edito"), sb.rpc("cat_valido"), sb.rpc("mi_colaborador"),
      sb.from("desarrollo_acciones").select("*").order("creado_en", { ascending: false }),
      catQ("sedes")]);
    extras.catch(() => {});
    for (const r of q.slice(0, 6)) if (r.error) fallo(r.error);
    const d = q.map(r => r.data);
    return { dic: d[0] || [], perfiles: d[1] || [], versiones: d[2] || [], pcomps: d[3] || [], puestos: d[4] || [], areas: d[5] || [],
      resumen: d[6] || {}, cp: d[7] || [], cols: d[8] || [], rel: d[9] || [], asg: d[10] || [], pos: d[11] || [], cargas: d[12] || [],
      edito: !!d[13], valido: !!d[14], yo: d[15] || null, acciones: d[16] || [], sedes: d[17] || [], grafo: (await extras)[0], sel: (await extras)[1] }; },
  /* Banco de selección (migraciones 056/057): preguntas y casos ficticios. Sin datos de candidatos. Si no existe, devuelve vacío. */
  async selDatos(){
    const [p, c] = await Promise.all([sb.from("sel_preguntas").select("*").order("id"), sb.from("sel_casos").select("*").order("id")]);
    return { preguntas: p.error ? [] : (p.data || []), casos: c.error ? [] : (c.data || []), ok: !p.error }; },
  /* Grafo de conocimiento y valores (migraciones 054/055). Si aún no existen las tablas, devuelve vacío. Se pagina de 1000 en 1000. */
  async grafoDatos(){
    const todo = async (t, orden) => { const out = []; for (let i = 0; i < 20; i++) {
        const { data, error } = await sb.from(t).select("*").order(orden).range(i * 1000, i * 1000 + 999);
        if (error) return null; out.push(...(data || [])); if (!data || data.length < 1000) break; } return out; };
    const [n, r] = await Promise.all([todo("grafo_nodos", "clave"), todo("grafo_relaciones", "creada_en")]);
    return { nodos: n || [], rels: r || [], ok: !!n }; },
  async catPersona(col){
    const [b, a, r] = await Promise.all([sb.rpc("brechas_colaborador", { p_col: col }), sb.rpc("alineacion_colaborador", { p_col: col }),
      sb.from("competencia_registros").select("*").eq("colaborador_id", col).order("created_at", { ascending: false })]);
    if (b.error) fallo(b.error); if (a.error) fallo(a.error);
    return { brechas: b.data || [], ali: a.data || {}, reg: r.data || [] }; },
  /* Acuerdos profesionales: Carta Compromiso (migraciones 058/059). Firma vía Módulo 05. Si no existe, devuelve ok:false. */
  async acuDatos(){
    const q = await Promise.all([
      sb.from("acu_plantillas").select("*"), sb.from("acu_plantilla_versiones").select("*").order("version"),
      sb.from("acu_anexos").select("*").order("clave").order("version"), sb.from("acuerdos").select("*").order("creado_en", { ascending: false }),
      sb.from("acu_eventos").select("*").order("fecha").range(0, 4999), sb.from("acu_contenidos").select("*").order("etapa").order("orden"),
      sb.from("acu_avance").select("*"), sb.from("acu_reflexiones").select("*").order("creado_en", { ascending: false }),
      sb.from("acu_campanas").select("*").order("creado_en", { ascending: false }), sb.from("sel_casos").select("*").eq("familia", "comunidad").order("id"),
      sb.rpc("acu_configuro"), sb.rpc("acu_apruebo"), sb.rpc("mi_colaborador"),
      sb.from("colaboradores").select("id,nombre,perfil_id,sede_principal_id,estatus").order("nombre"),
      catQ("perfiles"), catQ("sedes"),
      catQ("entidades_fiscales"),
      sb.from("docs").select("id,folio,nombre,tipo,colaborador_id,estado,version").eq("tipo", "contrato_servicios_prof"),
      sb.from("acu_lecturas").select("version_id,perfil_id,leido_en"), sb.from("acu_solicitudes_lectura").select("*"),
      /* Carta 2026 (064): bloques, flexibilidad, consultorios, anexo individual y datos de la parte */
      sb.from("disp_config").select("clave,valor,descripcion"), sb.from("disp_bloques").select("*").order("dia"),
      sb.from("consultorios").select("*").order("identificador"), sb.from("disp_propuestas").select("*").order("creada_en", { ascending: false }),
      sb.from("disp_items").select("*").order("dia"), sb.from("disp_anexos").select("*").order("version", { ascending: false }),
      sb.from("acu_datos_parte").select("*"), sb.from("asignaciones").select("colaborador_id,sede_id,hasta"),
      sb.from("documentos_personal").select("id,user_id,tipo,descripcion,nombre_archivo,verificado_en").eq("tipo", "identificacion").is("borrado_en", null)]);
    if (q[0].error) return { ok: false };
    const d = q.map(r => r.error ? null : r.data);
    return { ok: true, plantillas: d[0] || [], versiones: d[1] || [], anexos: d[2] || [], acuerdos: d[3] || [], eventos: d[4] || [], contenidos: d[5] || [],
      avance: d[6] || [], reflexiones: d[7] || [], campanas: d[8] || [], situaciones: d[9] || [], configuro: !!d[10], apruebo: !!d[11], yo: d[12] || null,
      cols: d[13] || [], perfiles: d[14] || [], sedes: d[15] || [], entidades: d[16] || [], docs: d[17] || [],
      lecturas: d[18] || [], solLectura: d[19] || [],
      dispOk: !!d[20], dispConfig: d[20] || [], bloques: d[21] || [], consultorios: d[22] || [], dispProps: d[23] || [], dispItems: d[24] || [],
      dispAnexos: d[25] || [], datosParte: d[26] || [], asignaciones: d[27] || [], identificaciones: d[28] || [] }; },
  /* P24 · Bienvenida e integración (069–070): manual publicado, avance, cuaderno y reconocimientos (RLS: lo propio y lo que gestiono) */
  async manDatos(){
    const pl = await sb.from("acu_plantillas").select("*").eq("categoria", "manual");
    if (pl.error) return { ok: false };
    const ids = (pl.data || []).map(x => x.id);
    const q = await Promise.all([
      ids.length ? sb.from("acu_plantilla_versiones").select("*").in("plantilla_id", ids).order("version") : { data: [] },
      sb.from("man_avance").select("*"), sb.from("man_cuaderno").select("*").order("actualizado_en", { ascending: false }),
      sb.from("man_reconocimientos").select("*"), sb.from("man_avisos").select("*"),
      sb.from("acu_plantillas").select("id,clave,nombre,categoria").in("categoria", ["cultura", "servicios_profesionales_independientes"]),
      catQ("perfiles", { roles: ["psicologo", "administrativo", "direccion"] }),
      sb.rpc("mi_colaborador"), sb.from("colaboradores").select("id,perfil_id,nombre,sede_principal_id,fecha_incorporacion")]);
    const d = q.map(r => r.error ? null : r.data);
    const otros = d[5] || [], oIds = otros.map(x => x.id);
    const ov = oIds.length ? await sb.from("acu_plantilla_versiones").select("id,plantilla_id,version,estado,contenido").in("plantilla_id", oIds).eq("estado", "aprobada") : { data: [] };
    /* P26: el Manual de Bienvenida sigue como «plantilla/versiones»; los demás documentos formativos van en «formacion» */
    const todas = pl.data || [], bien = todas.find(x => x.clave === "manual_bienvenida_psicologos") || null, vs = d[0] || [];
    const formacion = todas.filter(x => x !== bien).map(x => ({ plantilla: x, versiones: vs.filter(v => v.plantilla_id === x.id) }));
    return { ok: true, plantilla: bien, versiones: vs.filter(v => v.plantilla_id === bien?.id), formacion, avance: d[1] || [], cuaderno: d[2] || [], reconocimientos: d[3] || [],
      avisos: d[4] || [], otrasPlantillas: otros, otrasVersiones: ov.data || [], psicologos: d[6] || [], yoCol: d[7] || null, cols: d[8] || [], uid: usuario.id }; },
  async acuRpc(fn, args){ const { data, error } = await sb.rpc(fn, args); if (error) fallo(error); return data; },
  async catRpc(fn, args){ const { data, error } = await sb.rpc(fn, args); if (error) fallo(error); return data; },
  /* Módulo 08 · F2: retroalimentación y conversaciones de desarrollo (098) */
  async desRetro(col){ const { data, error } = await sb.rpc("des_retro_lista", { p_col: col }); if (error) fallo(error); return data; },
  async desReconocimientos(){ const { data, error } = await sb.rpc("des_reconocimientos_equipo"); if (error) fallo(error); return data || []; },
  async desEquipo(){ const { data, error } = await sb.rpc("des_equipo_conversaciones"); if (error) fallo(error); return data || []; },
  async desAvances(col){ const { data, error } = await sb.rpc("des_avances_de", { p_col: col }); if (error) fallo(error); return data || []; },
  async desFormaciones(){ const { data, error } = await sb.rpc("des_formaciones"); if (error) fallo(error); return data || []; },
  async desPendientes(){ const { data, error } = await sb.rpc("des_pendientes"); if (error) fallo(error); return data; },
  /* Módulo 08 · F5: ciclos de desarrollo (102) */
  async desCiclos(){ const { data, error } = await sb.rpc("des_ciclos_lista"); if (error) fallo(error); return data || []; },
  async desInforme(sede){ const { data, error } = await sb.rpc("des_informe", { p_sede: sede || null }); if (error) fallo(error); return data; },
  async desRevisiones(ciclo){ const { data, error } = await sb.rpc("des_revisiones_lista", { p_ciclo: ciclo || null }); if (error) fallo(error); return data || []; },
  async cicRpc(fn, args){ if (!["des_ciclo_abrir", "des_revision_guardar", "des_part_autoevaluar", "des_part_mirada", "des_part_conversacion", "des_part_responder", "des_part_acta", "des_part_cancelar", "des_ciclo_cerrar"].includes(fn)) throw new Error("Función no permitida.");
    const { data, error } = await sb.rpc(fn, args); if (error) fallo(error); return data; },
  /* T-03 · Continuidad terapéutica (104): solo código del seudónimo, sin datos de contacto */
  async contLista(sede, todos){ const { data, error } = await sb.rpc("rend_seg_lista", { p_sede: sede || null, p_todos: !!todos }); if (error) fallo(error); return data || []; },
  /* P45 · H-046 (113): ¿esta cuenta puede leer el contenido de las notas del expediente? Si la función aún no existe, la base decide. */
  /* Módulo 14 · Canal confidencial (116): todo pasa por funciones; el servidor decide quién ve qué */
  async canPersonas(){ const { data, error } = await sb.rpc("can_personas_lista"); if (error) fallo(error); return data || []; },
  async canEnviar(o){ const { data, error } = await sb.rpc("can_enviar", { p_categoria: o.categoria, p_relato: o.relato, p_fecha: o.fecha || null, p_lugar: o.lugar || null,
    p_senaladas: o.senaladas || [], p_testigos: o.testigos || [], p_otras: o.otras || null, p_medidas: o.medidas || null, p_involucra_direccion: !!o.direccion }); if (error) fallo(error); return data; },
  async canMisCasos(){ const { data, error } = await sb.rpc("can_mis_casos"); if (error) fallo(error); return data || []; },
  async canBandeja(){ const { data, error } = await sb.rpc("can_bandeja"); if (error) fallo(error); return data || []; },
  async canCaso(f){ const { data, error } = await sb.rpc("can_caso", { p_folio: f }); if (error) fallo(error); return data; },
  async canMensaje(f, t){ const { error } = await sb.rpc("can_mensaje", { p_folio: f, p_texto: t }); if (error) fallo(error); },
  async canEstado(f, e, n){ const { error } = await sb.rpc("can_estado", { p_folio: f, p_estado: e, p_nota: n || null }); if (error) fallo(error); },
  async canResumen(){ const { data, error } = await sb.rpc("can_resumen"); if (error) return {}; return data || {}; },
  async puedeVerNotas(e){ const { data, error } = await sb.rpc("puede_ver_notas", { e }); if (error) return null; return data; },
  async puedeNotas(e){ const { data, error } = await sb.rpc("puede_notas", { e }); if (error) return null; return data; },   /* 147: + Dirección */
  async puedeLeerNotas(e){ const { data, error } = await sb.rpc("puede_leer_notas", { e }); if (error) return null; return data; },
  async contResumen(){ const { data, error } = await sb.rpc("rend_seg_resumen"); if (error) fallo(error); return data || {}; },
  async contConfig(){ const { data, error } = await sb.rpc("rend_seg_config"); if (error) fallo(error); return data || {}; },
  async contHistorial(id){ const { data, error } = await sb.rpc("rend_seg_historial", { p_id: id }); if (error) fallo(error); return data || []; },
  async contCambiar(id, estado, nota, reanudar, canal){ const { data, error } = await sb.rpc("rend_seg_cambiar", { p_id: id, p_estado: estado, p_nota: nota || null, p_reanudar: reanudar || null, p_canal: canal || null }); if (error) fallo(error); return data; },
  async contUmbral(dias, ventana){ const { data, error } = await sb.rpc("rend_seg_umbral", { p_dias: dias, p_ventana: ventana }); if (error) fallo(error); return data; },
  /* P41 · E2 · Casos de continuidad (106): folio opaco, sin seudónimo ni datos de contacto */
  async casosLista(vista, ventana, sede, psicologo){ const { data, error } = await sb.rpc("rend_casos_lista", { p_vista: vista || "activos", p_ventana: ventana || 30, p_sede: sede || null, p_psicologo: psicologo || null }); if (error) fallo(error); return data || []; },
  async casosResumen(){ const { data, error } = await sb.rpc("rend_casos_resumen"); if (error) fallo(error); return data || {}; },
  async casosPsicologos(sede){ const { data, error } = await sb.rpc("rend_casos_psicologos", { p_sede: sede || null }); if (error) fallo(error); return data || []; },
  async casosSincronizar(){ const { data, error } = await sb.rpc("rend_casos_sincronizar", { p_notificar: true }); if (error) fallo(error); return data; },
  async casoHistorial(folio){ const { data, error } = await sb.rpc("rend_caso_historial", { p_folio: folio }); if (error) fallo(error); return data || []; },
  async casoDestinos(folio){ const { data, error } = await sb.rpc("rend_caso_destinos", { p_folio: folio }); if (error) fallo(error); return data || []; },
  async casoFrecuencia(folio, dias, hasta){ const { data, error } = await sb.rpc("rend_frecuencia_guardar", { p_folio: folio, p_dias: dias || null, p_hasta: hasta || null }); if (error) fallo(error); return data; },
  async casosIndicadores(dias, sede, por){ const { data, error } = await sb.rpc("rend_casos_indicadores", { p_dias: dias || 90, p_sede: sede || null, p_por: por || "sede" }); if (error) fallo(error); return data; },
  async casoAccion(folio, accion, version, canal, nota, fecha, para, proxima){ const { data, error } = await sb.rpc("rend_caso_accion", { p_folio: folio, p_accion: accion, p_version: version, p_canal: canal || null, p_nota: nota || null, p_fecha: fecha || null, p_para: para || null, p_proxima: proxima || null }); if (error) fallo(error); return data; },
  /* Módulo 08 · F4: objetivos (100) */
  async objLista(col){ const { data, error } = await sb.rpc("obj_lista", col ? { p_col: col } : {}); if (error) fallo(error); return data || []; },
  async objSedes(){ const { data, error } = await sb.rpc("obj_mis_sedes_editables"); if (error) fallo(error); return data || []; },
  async objRpc(fn, args){ if (!["obj_guardar", "obj_aceptar", "obj_resultado", "obj_avance", "obj_cerrar"].includes(fn)) throw new Error("Función no permitida.");
    const { data, error } = await sb.rpc(fn, args); if (error) fallo(error); return data; },
  async desRpc(fn, args){ if (!["des_retro_guardar", "des_retro_responder", "des_retro_compartir", "des_accion_proponer", "des_accion_formacion", "des_accion_avance"].includes(fn)) throw new Error("Función no permitida.");
    const { data, error } = await sb.rpc(fn, args); if (error) fallo(error); return data; },
  /* Diccionario vivo (migraciones 052/053). Si las tablas aún no existen, devuelve vacío y la app sigue igual. */
  async lexicoDatos(){
    const [l, a] = await Promise.all([sb.from("lexico").select("*").order("palabra"), sb.from("lexico_aplicaciones").select("*").order("vista")]);
    if (l.error || a.error) return { palabras: [], aplicaciones: [], disponible: false };
    return { palabras: l.data || [], aplicaciones: a.data || [], disponible: true }; },
  async lexicoHistorial(id){ const { data } = await sb.from("lexico_historial").select("*").eq("lexico_id", id).order("version", { ascending: false }); return data || []; },
  async lexRpc(fn, args){ const { data, error } = await sb.rpc(fn, args); if (error) fallo(error); return data; },
  async declararCompetencia(tipo, valor, detalle, doc){ const { data, error } = await sb.rpc("declarar_competencia", { p_tipo: tipo, p_valor: valor, p_detalle: detalle || null, p_documento: doc || null }); if (error) fallo(error); return data; },
  async editarCompetencia(id, valor, detalle, doc, actualizado){ const { error } = await sb.rpc("editar_competencia", { p_id: id, p_valor: valor, p_detalle: detalle || null, p_documento: doc || null, p_actualizado: actualizado || null });
    if (error){ if (/CONFLICTO_EDICION/.test(error.message || "")) throw { message: "La competencia cambió en otra ventana. Vuelve a abrirla para ver la versión actual." }; fallo(error); } },
  async retirarCompetencia(id){ const { error } = await sb.rpc("retirar_competencia", { p_id: id }); if (error) fallo(error); },
  async verificarCompetencia(id, resultado, nota){ const { error } = await sb.rpc("verificar_competencia", { p_id: id, p_resultado: resultado, p_nota: nota || null }); if (error) fallo(error); },
  async guardarCatalogoComp(id, tipo, valor, activo, orden){ const { error } = await sb.rpc("guardar_catalogo_competencia", { p_id: id || null, p_tipo: tipo, p_valor: valor, p_activo: activo, p_orden: orden ?? 100 }); if (error) fallo(error); },
  async revisionesPendientes(){ const { data, error } = await sb.from("revisiones").select("id,tipo").eq("estado", "pendiente"); if (error) return []; return data || []; },
  async atenderRevision(id, estado, nota){ const { error } = await sb.rpc("atender_revision", { p_id: id, p_estado: estado, p_nota: nota || null }); if (error) fallo(error); },
  async guardarColaborador(c){
    const row = { estatus: c.estatus, fecha_incorporacion: c.fecha_incorporacion || null, perfil_profesional: c.perfil_profesional || null, tipo_funcion: c.tipo_funcion || null };
    if (c.sede_principal_id) row.sede_principal_id = c.sede_principal_id;
    await actualizarV("colaboradores", c.id, row); },
  async guardarRelacion(r){
    const row = { tipo: r.tipo, de_id: r.de_id, a_id: r.a_id, tema: r.tema || null, desde: r.desde || undefined, hasta: r.hasta || null, motivo: r.motivo || null };
    const { error } = await sb.from("relaciones").insert(row); if (error) fallo(error); },
  async terminarRelacion(id, fecha){ const { error } = await sb.from("relaciones").update({ hasta: fecha }).eq("id", id); if (error) fallo(error); },
  async asegurarColaborador(perfil){ const { data, error } = await sb.rpc("asegurar_colaborador", { p_perfil: perfil }); if (error) fallo(error); return data; },
  async asignarPlaza(posicion, perfil){ const { error } = await sb.rpc("asignar_plaza", { p_posicion: posicion, p_perfil: perfil || null }); if (error) fallo(error); },
  async guardarSedeOrg(s){
    const row = { direccion: s.direccion || null, alcaldia_municipio: s.alcaldia_municipio || null, estado_republica: s.estado_republica || null,
      horarios: s.horarios || null, capacidad: s.capacidad === "" || s.capacidad == null ? null : Number(s.capacidad), observaciones: s.observaciones || null };
    if (s.portal_indicaciones !== undefined) row.portal_indicaciones = s.portal_indicaciones || null;   /* 086 · portal del consultante */
    if (s.portal_publicado !== undefined) row.portal_publicado = s.portal_publicado === true;
    if (s.portal_mapa !== undefined) row.portal_mapa = s.portal_mapa || null;
    if (s.nombre != null) row.nombre = s.nombre.trim();
    if (s.clave != null) row.clave = s.clave.trim().toUpperCase();
    if (s.activa != null) row.activa = s.activa !== false;
    let id = s.id;
    if (id){ await actualizarV("sedes", id, row); }
    else { const { data, error } = await sb.from("sedes").insert(row).select("id").single(); if (error) fallo(error); id = data.id; }
    if (s.entidad_id && s.entidadCambio){ const { error } = await sb.rpc("cambiar_entidad_sede", { p_sede: id, p_entidad: s.entidad_id, p_motivo: s.motivo || "Asignación de entidad fiscal" }); if (error) fallo(error); }
    return id; },
  async guardarEntidad(e){
    const row = { nombre_corto: e.nombre_corto.trim(), tipo_persona: e.tipo_persona || null, estatus: e.estatus || "por_validar",
      vigente_desde: e.vigente_desde || null, vigente_hasta: e.vigente_hasta || null, representante_legal: e.representante_legal || null };
    let id = e.id;
    if (id){ await actualizarV("entidades_fiscales", id, row); }
    else { const { data, error } = await sb.from("entidades_fiscales").insert(row).select("id").single(); if (error) fallo(error); id = data.id; }
    const d = { entidad_id: id, razon_social: e.razon_social || null, rfc: e.rfc ? e.rfc.trim().toUpperCase() : null,
      regimen_fiscal: e.regimen_fiscal || null, domicilio_fiscal: e.domicilio_fiscal || null, updated_at: new Date().toISOString() };
    const { error } = await sb.from("entidades_fiscales_datos").upsert(d); if (error) fallo(error);
    return id; },
  async guardarArea(a){
    const row = { nombre: a.nombre.trim(), proposito: a.proposito || null, funciones: a.funciones || null, estatus: a.estatus || "propuesta", responsable_id: a.responsable_id || null };
    if (a.id){ await actualizarV("areas", a.id, row); return; } const { error } = await sb.from("areas").insert(row); if (error) fallo(error); },
  async guardarPuesto(p){
    const campos = ["proposito","responsabilidades","actividades_diarias","actividades_semanales","competencias","formacion","indicadores","limites_autoridad","herramientas","capacitacion"];
    const row = { codigo: p.codigo.trim().toUpperCase(), nombre: p.nombre.trim(), area_id: p.area_id || null, estatus: p.estatus || "propuesta" };
    campos.forEach(k => { row[k] = p[k] || null; });
    if (p.id){ await actualizarV("puestos", p.id, row); return; } const { error } = await sb.from("puestos").insert(row); if (error) fallo(error); },
  async guardarPosicion(p){
    const row = { puesto_id: p.puesto_id, sede_id: p.sede_id, estado: p.estado || "vacante", prioridad: p.prioridad || null, abierta_en: p.abierta_en || null };
    if (p.id){ await actualizarV("posiciones", p.id, row); return p.id; }
    const { data, error } = await sb.from("posiciones").insert(row).select("id").single(); if (error) fallo(error); return data.id; },
  async usuarios(){ const { data, error } = await catQ("perfiles", { orden: "created_at", desc: true });
    if (error) fallo(error); return data || []; },
  async gestionar(id, estado, nuevoRol, sede){ const { error } = await sb.rpc("gestionar_usuario", { p_id: id, p_estado: estado, p_rol: nuevoRol, p_sede: sede || "" });
    if (error) fallo(error); avisar("terapeutas"); },
  async asignarContrasena(id, pass){ const { error } = await sb.rpc("asignar_contrasena", { p_id: id, p_password: pass }); if (error) fallo(error); },
  async editarUsuario(id, nombre, cedula, telefono, cedula2 = null, grado = null){ const { error } = await sb.rpc("editar_datos_usuario", { p_id: id, p_nombre: nombre, p_cedula: cedula, p_telefono: telefono, ...(cedula2 === null ? {} : { p_cedula2: cedula2, p_cedula2_grado: grado || "" }) });
    if (error) fallo(error); avisar("terapeutas"); },
  async cambiarMiContrasena(pass){ const { error } = await sb.auth.updateUser({ password: pass }); if (error) fallo(error); },
  // 167: cada persona ve el Reglamento de la entidad de su sede (RLS); el Superusuario ve todos y elige cuál mostrar
  async reglamento(entidad){ const cols = "id,titulo,version,leyenda,rfc_empleador,razon_social,registro_patronal,contenido,publicado_en";
    let q = await sb.from("reglamento").select(cols + ",entidad_id").eq("vigente", true).order("publicado_en", { ascending: false });
    if (q.error) q = await sb.from("reglamento").select(cols).eq("vigente", true).order("publicado_en", { ascending: false }).limit(1);   // antes de 167
    if (q.error) fallo(q.error); const rows = q.data || []; if (!rows.length) return null;
    const r = (entidad && rows.find(x => x.entidad_id === entidad)) || rows.find(x => !x.entidad_id) || rows[0];
    return { ...r, otras: rows.map(x => ({ id: x.id, entidad_id: x.entidad_id || null, razon_social: x.razon_social })) }; },
  async reglamentoEntidades(){ const { data, error } = await sb.from("entidades_fiscales").select("id,nombre_corto,principal,estatus").order("nombre_corto"); if (error) fallo(error); return data || []; },
  async reglamentoAdoptar(entidad, registro){ const { data, error } = await sb.rpc("reglamento_adoptar", { p_entidad: entidad, p_registro: registro }); if (error) fallo(error); return data; },
  /* P76 · apoyos de lectura (175): el personal recibe solo los aprobados (RLS); Superusuario y Dirección, todos */
  async lecturaApoyos(tipo, ref){ const { data, error } = await sb.from("lectura_apoyos").select("id,seccion,tipo,contenido,orden,estado,requiere_abogado,abogado_revisado").eq("doc_tipo", tipo).eq("doc_ref", String(ref)).neq("estado", "retirada").order("orden");
    if (error){ if (/lectura_apoyos/.test(error.message||"")) return []; fallo(error); } return data || []; },
  async lecturaApoyoEstado(id, estado, abogado, nota){ const { error } = await sb.rpc("lectura_apoyo_estado", { p_id: id, p_estado: estado, p_abogado: !!abogado, p_nota: nota||null }); if (error) fallo(error); },
  async acuses(regId){ const { data, error } = await sb.from("reglamento_acuses").select("user_id,fecha").eq("reglamento_id", regId); if (error) fallo(error); return data || []; },
  async acusar(regId){ const { error } = await sb.from("reglamento_acuses").insert({ reglamento_id: regId }); if (error) fallo(error); },
  async guardarLeyenda(regId, cambios){ const { error } = await sb.from("reglamento").update(cambios).eq("id", regId); if (error) fallo(error); },
  /* Plantillas vigentes que la persona puede ver (la de su rol; la Dirección ve ambas), por tipo */
  /* D-P72-15 (165): también las no vigentes, porque cada contrato firmado se muestra con la plantilla con que se firmó (m.__id) */
  async plantillasContrato(){ const { data, error } = await sb.from("contrato_plantilla").select("id,nombre,version,tipo,parte,orden_nombre,cuerpo,vigente").order("creado", { ascending: false });
    if (error) fallo(error); const m = { __id: {} }; for (const r of data || []){ m.__id[r.id] = r; if (r.vigente && !m[r.tipo]) m[r.tipo] = r; } return m; },
  async contratos(){ const { data, error } = await sb.from("contratos").select("*"); if (error) fallo(error); return verAnotar("contratos", data || []); },
  async crearContrato(datos){ const { data, error } = await sb.from("contratos").insert({ datos }).select().single(); if (error) fallo(error); return data; },
  async guardarContrato(id, cambios){ const rows = await actualizarV("contratos", id, cambios); if (!rows.length) fallo({ message: "Sin permiso para modificar este contrato." }); return rows[0]; },
  async portalExpediente(expId){
    const [a, r] = await Promise.all([
      sb.from("accesos_consultante").select("expediente_id,creado_en,vence,revocado,intentos_fallidos,bloqueado_hasta,accesos,ultimo_acceso").eq("expediente_id", expId).maybeSingle(),
      sb.from("reportes_liberados").select("id,documento_id,titulo,fecha,liberado_en,revocado,revocado_en").eq("expediente_id", expId).order("liberado_en", { ascending: false })]);
    if (a.error) fallo(a.error); if (r.error) fallo(r.error); return { acceso: a.data, reportes: r.data || [] }; },
  async liberarReporte(docId, confirma){ const { error } = await sb.rpc("liberar_reporte", { p_documento: docId, p_confirma_representante: !!confirma }); if (error) fallo(error); },
  async retirarReporte(id){ const { error } = await sb.rpc("retirar_reporte", { p_id: id }); if (error) fallo(error); },
  async generarCodigo(expId){ const { data, error } = await sb.rpc("generar_codigo_consultante", { p_expediente: expId }); if (error) fallo(error); return data; },
  async revocarCodigo(expId){ const { error } = await sb.rpc("revocar_codigo_consultante", { p_expediente: expId }); if (error) fallo(error); },
  /* Documentación del personal (PDF en depósito privado; carpeta = id de la persona) */
  async docsPersonal(uid){ let q = sb.from("documentos_personal").select("*").is("borrado_en", null).order("subido_en", { ascending: false }); if (uid) q = q.eq("user_id", uid);
    const { data, error } = await q; if (error) fallo(error); return data || []; },
  async subirDocPersonal(file, tipo, descripcion){
    const ruta = `${usuario.id}/${crypto.randomUUID()}.pdf`;
    const up = await sb.storage.from("documentos-personal").upload(ruta, file, { contentType: "application/pdf", upsert: false });
    if (up.error) fallo(up.error);
    const { error } = await sb.from("documentos_personal").insert({ tipo, descripcion, archivo: ruta, nombre_archivo: file.name.slice(0, 200), tamano: file.size });
    if (error){ await sb.storage.from("documentos-personal").remove([ruta]); fallo(error); } },
  async urlDocPersonal(ruta){ const { data, error } = await sb.storage.from("documentos-personal").createSignedUrl(ruta, 120); if (error) fallo(error); return data.signedUrl; },
  /* "Eliminar" manda a la papelera (30 días); solo la Dirección restaura o elimina definitivamente */
  async borrarDocPersonal(d){ const { error } = await sb.rpc("enviar_papelera_documento", { p_id: d.id }); if (error) fallo(error); },
  async papeleraDocs(){ const { data, error } = await sb.from("documentos_personal").select("*").not("borrado_en", "is", null).order("borrado_en", { ascending: false });
    if (error) fallo(error); return data || []; },
  async restaurarDocPersonal(id){ const { error } = await sb.rpc("restaurar_documento", { p_id: id }); if (error) fallo(error); },
  async eliminarDefinitivoDoc(d){
    const st = await sb.storage.from("documentos-personal").remove([d.archivo]); if (st.error) fallo(st.error);
    const { data, error } = await sb.from("documentos_personal").delete().eq("id", d.id).select("id");
    if (error) fallo(error); if (!data?.length) fallo({ message: "Solo se elimina definitivamente después de 30 días en la papelera." }); },
  async archivoDocPersonal(ruta){ const { data, error } = await sb.storage.from("documentos-personal").download(ruta); if (error) fallo(error); return data; },
  async registrarRespaldoDocs(n, bytes){ const { error } = await sb.rpc("registrar_respaldo_documentos", { p_archivos: n, p_bytes: bytes }); if (error) fallo(error); },
  async verificarDocPersonal(id, v){ const { error } = await sb.rpc("verificar_documento", { p_id: id, p_verificado: !!v }); if (error) fallo(error); },
  /* P61 · Consentimiento informado con plantillas, firmantes y enlaces (148). Si la base aún no la tiene: error con sinP61. */
  async ciLista(expId){ const { data, error } = await sb.from("consentimientos").select("*, consentimiento_firmas(id, rol, orden, parentesco, metodo, firma, firma_w, firma_h, identificacion, firmado_en), eventos:consentimiento_eventos(evento, en)").eq("expediente_id", expId).order("creado_en", { ascending: false });
    if (error){ if (["PGRST200", "42703", "42P01"].includes(error.code)) throw Object.assign(new Error("P61 no disponible"), { sinP61: true }); fallo(error); } return data || []; },
  async ciEnlaces(ci){ const { data, error } = await sb.rpc("ci_enlaces", { p_ci: ci }); if (error) fallo(error); return data || []; },
  async ciEventos(ci){ const { data, error } = await sb.from("consentimiento_eventos").select("evento, rol, en").eq("consentimiento_id", ci).order("en"); if (error) fallo(error); return data || []; },
  async ciPlantillas(){ const { data, error } = await sb.from("consentimiento_plantillas").select("clave, version, titulo, servicio, edad_min, edad_max, estado").eq("estado", "aprobada").order("clave"); if (error) fallo(error); return data || []; },
  /* Plantillas y activación (Superusuario, D-P80-15): el servidor exige es_superusuario() en ci_plantilla_aprobar y ci_config_poner (148) */
  async ciPlantillasAdmin(){ const { data, error } = await sb.from("consentimiento_plantillas").select("clave, version, titulo, servicio, edad_min, edad_max, complemento, estado, secciones, firmantes, fundamento, sha256, creada_en, aprobada_en, revisores, cambios").order("clave").order("creada_en", { ascending: false }); if (error) fallo(error); return data || []; },
  async ciPlantillaAprobar(clave, version, revisores, reconsentir, cambios){ const { error } = await sb.rpc("ci_plantilla_aprobar", { p_clave: clave, p_version: version, p_revisores: revisores, p_reconsentir: !!reconsentir, p_cambios: cambios || null }); if (error) fallo(error); },
  async ciConfigPoner(clave, valor){ const { error } = await sb.rpc("ci_config_poner", { p_clave: clave, p_valor: String(valor) }); if (error) fallo(error); },
  async ciConfig(){ const { data, error } = await sb.from("ci_config").select("clave, valor"); if (error) fallo(error); return Object.fromEntries((data || []).map(x => [x.clave, x.valor])); },
  async ciPreparar(expId, o){ const { data, error } = await sb.rpc("ci_preparar", { p_expediente: expId, p_servicio: o.servicio, p_modalidad: o.modalidad, p_plantilla: o.plantilla || null,
    p_condiciones: o.condiciones || null, p_participantes: o.participantes || 1, p_proposito: o.proposito || null }); if (error) fallo(error); return data; },
  async ciEnlace(ci, tipo, rol, orden, horas){ const { data, error } = await sb.rpc("ci_enlace_crear", { p_ci: ci, p_tipo: tipo, p_rol: rol, p_orden: orden || 1, p_horas: horas || null }); if (error) fallo(error); return data; },
  async ciEnlaceRevocar(id){ const { error } = await sb.rpc("ci_enlace_revocar", { p_enlace: id }); if (error) fallo(error); },
  async ciFirmarProfesional(ci, sha, contrasena, firma){ const { data, error } = await sb.rpc("ci_firmar_profesional", { p_ci: ci, p_sha256: sha, p_acepto: true, p_contrasena: contrasena, p_firma: firma.src, p_w: firma.w, p_h: firma.h }); if (error) fallo(error); return data; },
  async ciIdentidad(ci){ const { data, error } = await sb.rpc("ci_identidad", { p_ci: ci }); if (error) fallo(error); return data; },
  /* 215: registra la descarga del PDF o la entrega de la copia (sin contenido). Si la función aún no existe, no se registra y no falla. */
  async ciRegistrarDescarga(ci, tipo){ const { error } = await sb.rpc("ci_registrar_descarga", { p_ci: ci, p_tipo: tipo }); if (error && error.code !== "PGRST202") fallo(error); },
  async ciCancelar(ci){ const { error } = await sb.rpc("ci_cancelar", { p_ci: ci }); if (error) fallo(error); },
  async ciTablero(sede){ const { data, error } = await sb.rpc("ci_tablero", { p_sede: sede || null });
    if (error){ if (error.code === "PGRST202") throw Object.assign(new Error("P61 no disponible"), { sinP61: true }); fallo(error); } return data || []; },
  /* MODO FIRMA DEL CONSULTANTE: se cierra la sesión del colaborador SOLO en este dispositivo antes de entregarlo */
  async cerrarSesionLocal(){ window.cemepiSaliendo = true; SES.limpiar(null); await sb.auth.signOut({ scope: "local" }); },
  /* Consentimiento informado firmado (en sesión o desde el portal) */
  async consentimientos(expId){ const { data, error } = await sb.from("consentimientos").select("*").eq("expediente_id", expId).order("creado_en", { ascending: false }); if (error) fallo(error); return data || []; },
  async firmarConsentimiento(expId, texto, firmante, parentesco, aceptaciones, firma){ const { data, error } = await sb.rpc("firmar_consentimiento_sesion", { p_expediente: expId, p_texto: texto, p_firmante: firmante, p_parentesco: parentesco || null, p_aceptaciones: aceptaciones, p_firma: firma.src, p_w: firma.w, p_h: firma.h }); if (error) fallo(error); return data; },
  async enviarConsentimientoPortal(expId, texto){ const { data, error } = await sb.rpc("enviar_consentimiento_portal", { p_expediente: expId, p_texto: texto }); if (error) fallo(error); return data; },
  async cancelarConsentimientoPortal(id){ const { error } = await sb.rpc("cancelar_consentimiento_portal", { p_id: id }); if (error) fallo(error); },
  async revocarConsentimiento(id, motivo){ const { error } = await sb.rpc("revocar_consentimiento", { p_id: id, p_motivo: motivo }); if (error) fallo(error); },
  async registrarExportacion(expId, finalidad, notas, documentos){ const { data, error } = await sb.rpc("registrar_exportacion_expediente", { p_expediente: expId, p_finalidad: finalidad, p_notas: notas, p_documentos: documentos }); if (error) fallo(error); return data; },
  async tablero(desde, hasta, sede){ const { data, error } = await sb.rpc("tablero_indicadores", { p_desde: desde, p_hasta: hasta, p_sede: sede || null }); if (error) fallo(error); return data || {}; },
  async avisos(){ const { data, error } = await sb.rpc("avisos_inicio"); if (error) fallo(error); return data || {}; },
  /* Borradores automáticos (migración 037): solo de la propia persona; nunca son un guardado definitivo */
  async borradores(){
    const limite = new Date(Date.now() - 30 * 864e5).toISOString();
    await sb.from("borradores").delete().lt("actualizado_en", limite);
    const { data, error } = await sb.from("borradores").select("clave,vista,expediente_id,datos,actualizado_en").order("actualizado_en", { ascending: false }).limit(200);
    if (error) fallo(error); return data || []; },
  async guardarBorrador(clave, vista, expedienteId, datos){
    const { data, error } = await sb.from("borradores").upsert({ clave, vista, expediente_id: expedienteId || null, datos }, { onConflict: "user_id,clave" }).select("actualizado_en").single();
    if (error) fallo(error); return data?.actualizado_en; },
  async borrarBorrador(clave){ const { error } = await sb.from("borradores").delete().eq("clave", clave); if (error) fallo(error); },
  /* Emisión de documentos: folio propio, bloqueo, anulación y versiones */
  /* Notas administrativas (P53, 130): se leen con RLS y se escriben solo por función */
  async notasAdmin(expId){ const { data, error } = await sb.from("notas_administrativas").select("id,tipo,fecha,texto,autor,creado_en,anulada_en,motivo_anulacion").eq("expediente_id", expId).order("fecha", { ascending: false }).order("creado_en", { ascending: false }); if (error) fallo(error); return data || []; },
  async notaAdminCrear(expId, tipo, fecha, texto){ const { data, error } = await sb.rpc("nota_admin_crear", { p_exp: expId, p_tipo: tipo, p_fecha: fecha || null, p_texto: texto }); if (error) fallo(error); return data; },
  /* P59 F2 (143): las notas clínicas no se modifican; se eliminan solo con motivo (autor, mismo día; o Superusuario) */
  /* P60-1 (144): ficha de identidad del consultante; cada lectura queda en la bitácora del servidor */
  async identidadVer(expId, finalidad){ const { data, error } = await sb.rpc("identidad_ver", { p_expediente: expId, p_finalidad: finalidad || "consulta" }); if (error) fallo(error); return data || null; },
  /* P123 (229): expedientes cuyo nombre coincide, solo entre los que la cuenta puede ver; devuelve identificadores, nunca nombres */
  async identidadBuscar(texto){ const { data, error } = await sb.rpc("identidad_buscar", { p_texto: texto }); if (error) fallo(error); return data || { ids: [], muchas: false }; },
  /* P60-2 (145): identidad para generar un documento (borrador: ficha vigente; emitido: la congelada) y estado para la Revisión Tonalli */
  async identidadDocumento(expId, docId, finalidad){ const { data, error } = await sb.rpc("identidad_documento", { p_expediente: expId, p_documento: docId || null, p_finalidad: finalidad || "documento" }); if (error) fallo(error); return data || null; },
  /* P60-3 (146): filtro del servidor antes de la IA (nombre registrado e iniciales → [CONSULTANTE]; género gramatical) */
  async filtrarParaIa(expId, texto){ const { data, error } = await sb.rpc("filtrar_para_ia", { p_expediente: expId, p_texto: texto }); if (error) fallo(error); return data || null; },
  /* 181 · P80: alta transaccional con nombre completo (idempotente: el id es la clave del intento) */
  async expedienteAbrir(id, nombre, fechaNac, sede, terapeuta, homonimo, tutor, tutorParentesco){ const { data, error } = await sb.rpc("expediente_abrir", { p_id: id, p_nombre: nombre, p_fecha_nac: fechaNac, p_sede: sede || null, p_terapeuta: terapeuta || null, p_homonimo: homonimo || null, p_tutor: tutor || null, p_tutor_parentesco: tutorParentesco || null }); if (error) fallo(error); avisar("expedientes"); return data; },
  /* 181 · D-P80-10: nombre y parentesco del tutor del menor en la ficha protegida (corrección con motivo) */
  async identidadTutorGuardar(expId, nombre, parentesco, motivo){ const { error } = await sb.rpc("identidad_tutor_guardar", { p_expediente: expId, p_nombre: nombre, p_parentesco: parentesco, p_motivo: motivo || null }); if (error) fallo(error); },
  async identidadEstado(expId){ const { data, error } = await sb.rpc("identidad_estado", { p_expediente: expId }); if (error) fallo(error); return data || null; },
  async identidadGuardar(expId, nombre, sexo, motivo){ const { error } = await sb.rpc("identidad_guardar", { p_expediente: expId, p_nombre: nombre, p_sexo: sexo, p_motivo: motivo || null }); if (error) fallo(error); },
  /* P96 Fase 1 (194): fotografías y documentos dentro de la nota. Depósito privado; cada apertura queda en la bitácora. */
  async notaArchivosActivo(){ const { data, error } = await sb.rpc("nota_archivos_activo"); if (error) return false; return data === true; },
  async notaArchivos(expId){ const { data, error } = await sb.from("nota_archivos").select("id,expediente_id,nota_id,ruta,nombre,tipo,mime,tamano,sha256,descripcion,estado,cargado,subido_por,subido_en,ligado_en,retirado_en,retiro_motivo").eq("expediente_id", expId).order("subido_en"); if (error) fallo(error); return data || []; },
  async notaArchivoSubir(expId, blob, m){
    const { data: p, error } = await sb.rpc("nota_archivo_preparar", { p_exp: expId, p_nombre: m.nombre, p_tipo: m.tipo, p_mime: m.mime, p_tamano: blob.size, p_sha256: m.sha256, p_descripcion: m.descripcion || null }); if (error) fallo(error);
    if (p.duplicado) return p;
    const up = await sb.storage.from("expediente-archivos").upload(p.ruta, blob, { contentType: m.mime, upsert: false });
    if (up.error && !/exists|Duplicate/i.test(up.error.message || "")) throw { message: "El archivo no terminó de subir. Vuelve a intentarlo.", id: p.id };
    const c = await sb.rpc("nota_archivo_confirmar", { p_id: p.id }); if (c.error) throw { message: c.error.message, id: p.id };
    return { id: p.id, ruta: p.ruta, duplicado: false }; },
  async notaArchivoReintentar(a, blob){
    const up = await sb.storage.from("expediente-archivos").upload(a.ruta, blob, { contentType: a.mime, upsert: false });
    if (up.error && !/exists|Duplicate/i.test(up.error.message || "")) fallo(up.error);
    const c = await sb.rpc("nota_archivo_confirmar", { p_id: a.id }); if (c.error) fallo(c.error); },
  async notaArchivoDescartar(a){
    const rm = await sb.storage.from("expediente-archivos").remove([a.ruta]); if (rm.error) fallo(rm.error);
    const { error } = await sb.rpc("nota_archivo_descartar", { p_id: a.id }); if (error) fallo(error); },
  async notaArchivoDescribir(id, texto){ const { error } = await sb.rpc("nota_archivo_describir", { p_id: id, p_texto: texto || "" }); if (error) fallo(error); },
  async notaArchivosLigar(notaId, ids){ const { data, error } = await sb.rpc("nota_archivos_ligar", { p_nota: notaId, p_ids: ids }); if (error) fallo(error); return data; },
  async notaArchivoRetirar(id, motivo){ const { error } = await sb.rpc("nota_archivo_retirar", { p_id: id, p_motivo: motivo }); if (error) fallo(error); },
  async notaArchivoAbrir(id){ const { data, error } = await sb.rpc("nota_archivo_abrir", { p_id: id }); if (error) fallo(error);
    const u = await sb.storage.from("expediente-archivos").createSignedUrl(data.ruta, 300); if (u.error) fallo(u.error); return { ...data, url: u.data.signedUrl }; },
  async notaArchivoBlob(id){ const { data, error } = await sb.rpc("nota_archivo_abrir", { p_id: id }); if (error) fallo(error);
    const { data: b, error: e2 } = await sb.storage.from("expediente-archivos").download(data.ruta); if (e2) fallo(e2); return b; },
  async notaArchivosRespaldo(){ const { data, error } = await sb.rpc("nota_archivos_respaldo"); if (error) fallo(error); return data || []; },
  async notaEliminar(id, motivo){ const { error } = await sb.rpc("nota_eliminar", { p_id: id, p_motivo: motivo }); if (error) fallo(error); },
  /* INC-011 (143): registro del modo copiar y pegar, sin texto; si la función aún no existe, no se interrumpe la copia */
  async iaRegistrarCopia(expId, omitidos){ const { error } = await sb.rpc("ia_registrar_copia", { p_expediente: expId, p_omitidos: omitidos || 0 }); if (error) console.warn("ia_registrar_copia", error.message); },
  async notaAdminAnular(id, motivo){ const { error } = await sb.rpc("nota_admin_anular", { p_id: id, p_motivo: motivo }); if (error) fallo(error); },
  async emitirDocumento(id){ const { data, error } = await sb.rpc("emitir_documento", { p_id: id }); if (error) fallo(error); avisar("documentos"); return data; },
  async anularDocumento(id, motivo){ const { error } = await sb.rpc("anular_documento", { p_id: id, p_motivo: motivo }); if (error) fallo(error); avisar("documentos"); },
  async nuevaVersion(id){ const { data, error } = await sb.rpc("nueva_version_documento", { p_id: id }); if (error) fallo(error); avisar("documentos"); return data; },
  /* Salud integral (076): comprobaciones de consistencia; solo Superusuario y Dirección */
  async erroresApp(dias){ const { data, error } = await sb.rpc("app_errores_resumen", { p_dias: dias || 7 }); if (error) return null; return data || []; },
  async saludIntegral(){ const { data, error } = await sb.rpc("salud_integral"); if (error) fallo(error); return data; },
  /* Uso de la IA (071): resumen por persona y día y configuración del límite. Si 071 no está aplicada, devuelve ok:false. */
  async iaUso(desde){ const d = new Date(desde).toISOString().slice(0, 10);
    const [r, c] = await Promise.all([sb.rpc("ia_resumen", { p_desde: d }), sb.from("ia_config").select("*")]);
    if (r.error || c.error) return { ok: false }; return { ok: true, resumen: r.data || [], config: c.data || [] }; },
  async iaConfigGuardar(clave, valor){ const { error } = await sb.rpc("ia_config_guardar", { p_clave: clave, p_valor: valor }); if (error) fallo(error); },
  async resumenUso(desde){ const { data, error } = await sb.rpc("resumen_uso", { p_desde: desde.toISOString() }); if (error) fallo(error); return data || []; },
  /* ===== P30–P31 · Mis resultados (087): solo cifras; el servidor filtra por permisos (RLS) ===== */
  async rendTengoDatos(){ const { count } = await sb.from("rend_mensual").select("perfil_id", { count: "exact", head: true }).eq("perfil_id", usuario.id); return (count || 0) > 0; },
  /* P35: el tablero propio también sale del motor único (rend_consulta), con los últimos 3 meses cerrados */
  /* P62 (150): ocupación semanal (solo conteos y horas, sin importes) y referencia propia o autorizada */
  async ocupacion(perfil, desde, hasta){ const { data, error } = await sb.rpc("rend_ocupacion", { p_perfil: perfil || usuario.id, p_desde: desde, p_hasta: hasta }); if (error) fallo(error); return data; },
  async rendAvisosOcupacion(imp){ const { data, error } = await sb.rpc("rend_avisos_ocupacion", { p_imp: imp }); if (error) fallo(error); return data; },   /* P62 · 152 */
  async ocupacionSede(sedes, desde, hasta){ const { data, error } = await sb.rpc("rend_ocupacion_sede", { p_sedes: sedes && sedes.length ? sedes : null, p_desde: desde, p_hasta: hasta }); if (error) fallo(error); return data; },
  async referenciaGuardar(perfil, horas, desde, motivo){ const { error } = await sb.rpc("rend_referencia_guardar", { p_perfil: perfil || usuario.id, p_horas: horas, p_desde: desde, p_motivo: motivo || null }); if (error) fallo(error); },
  async rendimiento(id){ return this.rendConsulta({ perfil: id || usuario.id, per: 3, etiqueta: "" }); },
  async rendPsicologos(){ const { data, error } = await catQ("perfiles", { roles: ["psicologo"], orden: "nombre" }); if (error) fallo(error); return data || []; },
  async rendAlias(){ const { data } = await sb.from("rend_alias").select("nombre_archivo,perfil_id,ignorar"); return data || []; },
  /* P35 · importación por diferencias (solo Superusuario; el servidor lo valida) */
  async rendLlave(salt, verif){ const { data, error } = await sb.rpc("rend_llave", { p_salt: salt || null, p_verif: verif || null }); if (error) fallo(error); return data || {}; },
  async rendFirmas(){ const { data, error } = await sb.rpc("rend_firmas"); if (error) fallo(error); return data || {}; },
  async rendImportarInicio(corte, filas, completo){ const { data, error } = await sb.rpc("rend_importar_inicio", { p_corte: corte, p_filas: filas, p_completo: completo }); if (error) fallo(error); return data; },
  async rendCitasLote(imp, lote){ const { data, error } = await sb.rpc("rend_citas_lote", { p_imp: imp, p_lote: lote }); if (error) fallo(error); return data; },
  async rendImportarCobertura(imp, corte, sedes, desde, hasta, ultima, completo){ const { data, error } = await sb.rpc("rend_importar_cobertura", { p_imp: imp, p_corte: corte, p_sedes: sedes, p_desde: desde, p_hasta: hasta, p_ultima_pasada: ultima || null, p_completo: !!completo }); if (error) fallo(error); return data; },
  async rendImportarFin(imp, ids, desde, hasta){ const { data, error } = await sb.rpc("rend_importar_fin", { p_imp: imp, p_ids: ids, p_desde: desde, p_hasta: hasta }); if (error) fallo(error); return data; },
  async rendRecalcular(max){ const { data, error } = await sb.rpc("rend_recalcular", { p_max: max || 200 }); if (error) fallo(error); return data || 0; },
  async rendPendientes(){ const { data, error } = await sb.rpc("rend_pendientes"); if (error) fallo(error); return data || []; },
  async rendConciliar(nombre, perfil, ignorar){ const { data, error } = await sb.rpc("rend_conciliar", { p_nombre: nombre, p_perfil: perfil || null, p_ignorar: !!ignorar }); if (error) fallo(error); return data; },
  /* P55 (131): datos de cobro, pagos, pendientes de la sede y conciliación */
  async rendFirmasFin(){ const { data, error } = await sb.rpc("rend_firmas_fin"); if (error) fallo(error); return data || {}; },
  async rendFinLote(imp, lote){ const { data, error } = await sb.rpc("rend_fin_lote", { p_imp: imp, p_lote: lote }); if (error) fallo(error); return data; },
  async rendPagosLote(lote){ const { data, error } = await sb.rpc("rend_pagos_lote", { p_lote: lote }); if (error) fallo(error); return data; },
  async rendPagosCierre(claves, desde, hasta, sedes){ const { data, error } = await sb.rpc("rend_pagos_cierre", { p_claves: claves, p_desde: desde, p_hasta: hasta, p_sedes: sedes }); if (error) fallo(error); return data; },
  async rendAvisosVencidas(){ const { data, error } = await sb.from("rend_avisos_vencidas").select("id,sede,dia,total,estado,revisado_en,creado,visto_en").order("dia", { ascending: false }).order("sede").limit(60); if (error) fallo(error); return data || []; },   /* P57 · 138 */
  async rendAvisoMarcar(id, estado){ const { error } = await sb.rpc("rend_aviso_marcar", { p_id: id, p_estado: estado }); if (error) fallo(error); },
  async rendSedePendientes(sede){ const { data, error } = await sb.rpc("rend_sede_pendientes", { p_sede: sede || null }); if (error) fallo(error); return data || {}; },
  /* P98 · 196: seguimiento del turno (solo la cuenta de sede, su sede) y estado de los archivos del día (Superusuario) */
  async turnoTotalesDeclarar(fecha, efectivo, terminal, quien, nota){ const { data, error } = await sb.rpc("turno_totales_declarar", { p_fecha: fecha, p_efectivo: efectivo,
      p_terminal: terminal, p_quien: quien || null, p_nota: nota || null }); if (error) fallo(error); return data; },
  async turnoTotalesMios(){ const { data, error } = await sb.rpc("turno_totales_mios"); if (error) fallo(error); return data || []; },
  /* P111 · 210: control de facturación (solo número de venta, fechas, iniciales y casillas; el servidor calcula horas, días y estado) */
  async facturaLista(sede, dias){ const { data, error } = await sb.rpc("factura_lista", { p_sede: sede || null, p_dias: dias || 45 }); if (error) fallo(error); return data; },
  async facturaGuardar(p){ const { data, error } = await sb.rpc("factura_guardar", { p }); if (error) fallo(error); return data; },
  async facturaResumen(lunes){ const { data, error } = await sb.rpc("factura_resumen", { p_lunes: lunes }); if (error) fallo(error); return data || []; },
  /* P114 · 216: Escuela de Formación (Mi espacio → Capacitación). El servidor decide alcance, versión y avance; la app solo muestra. */
  async escMiCapacitacion(){ const { data, error } = await sb.rpc("esc_mi_capacitacion"); if (error) fallo(error); return data; },
  async escCurso(id){ const { data, error } = await sb.rpc("esc_curso", { p_curso: id }); if (error) fallo(error); return data; },
  async escRegistrar(act, accion){ const { data, error } = await sb.rpc("esc_registrar", { p_actividad: act, p_accion: accion }); if (error) fallo(error); return data; },
  async escEntregar(act, texto, file){ let ruta = null;
    if (file){ const tipos = ["application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document","image/png","image/jpeg"];
      if (!tipos.includes(file.type)) fallo({ message: "La práctica se entrega en PDF, Word (.docx), PNG o JPG." });
      if (file.size > 20 * 1024 * 1024) fallo({ message: "El archivo pesa más de 20 MB." });
      const { data: u } = await sb.auth.getUser(); const limpio = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
      ruta = `${u.user.id}/${Date.now()}-${limpio}`;
      const up = await sb.storage.from("formacion-entregas").upload(ruta, file, { contentType: file.type, upsert: false }); if (up.error) fallo(up.error); }
    const { data, error } = await sb.rpc("esc_entregar", { p_actividad: act, p_texto: texto || null, p_ruta: ruta }); if (error) fallo(error); return data; },
  async escUrlEntrega(ruta){ const u = await sb.storage.from("formacion-entregas").createSignedUrl(ruta, 120); if (u.error) fallo(u.error); return u.data.signedUrl; },
  async escRetroalimentar(id, resultado, texto){ const { error } = await sb.rpc("esc_retroalimentar", { p_entrega: id, p_resultado: resultado, p_texto: texto }); if (error) fallo(error); },
  async escPorRevisar(){ const { data, error } = await sb.rpc("esc_por_revisar"); if (error) fallo(error); return data || []; },
  async escPedirApoyo(act, nota){ const { data, error } = await sb.rpc("esc_pedir_apoyo", { p_actividad: act || null, p_nota: nota }); if (error) fallo(error); return data; },
  async escApoyosPendientes(){ const { data, error } = await sb.rpc("esc_apoyos_pendientes"); if (error) fallo(error); return data || []; },
  async escApoyoAtender(id, respuesta){ const { error } = await sb.rpc("esc_apoyo_atender", { p_apoyo: id, p_respuesta: respuesta }); if (error) fallo(error); },
  async escEquipo(sede){ const { data, error } = await sb.rpc("esc_equipo", { p_sede: sede }); if (error) fallo(error); return data; },
  async escGestion(){ const { data, error } = await sb.rpc("esc_gestion"); if (error) fallo(error); return data; },
  async escVersionDetalle(id){ const { data, error } = await sb.rpc("esc_version_detalle", { p_version: id }); if (error) fallo(error); return data; },
  async escBorradorGuardar(p){ const { data, error } = await sb.rpc("esc_borrador_guardar", { p }); if (error) fallo(error); return data; },
  async escVersionNueva(curso, cambios){ const { data, error } = await sb.rpc("esc_version_nueva", { p_curso: curso, p_cambios: cambios || null }); if (error) fallo(error); return data; },
  async escEnviarRevision(v){ const { error } = await sb.rpc("esc_enviar_revision", { p_version: v }); if (error) fallo(error); },
  async escRevisar(v, papel, dictamen, comentario){ const { error } = await sb.rpc("esc_revisar", { p_version: v, p_papel: papel, p_dictamen: dictamen, p_comentario: comentario || null }); if (error) fallo(error); },
  async escPublicar(v){ const { error } = await sb.rpc("esc_publicar", { p_version: v }); if (error) fallo(error); },
  async escRutaGuardar(p){ const { data, error } = await sb.rpc("esc_ruta_guardar", { p }); if (error) fallo(error); return data; },
  async escAsignar(ruta, destino, valor, obligatoria, fecha){ const { data, error } = await sb.rpc("esc_asignar", { p_ruta: ruta, p_destino: destino, p_valor: valor, p_obligatoria: !!obligatoria, p_fecha: fecha || null }); if (error) fallo(error); return data; },
  /* Biblioteca: el original se conserva (sin sustituir); huella SHA-256 calculada en el dispositivo */
  async escMaterialGuardar(p, file, vtt, pdf){
    const sube = async (f, tipos, max) => { if (!tipos.includes(f.type)) fallo({ message: "Formato no admitido para este material." });
      if (f.size > max) fallo({ message: `El archivo pesa más de ${Math.round(max / 1048576)} MB.` });
      const limpio = f.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80), ruta = `${p.clave}/${Date.now()}-${limpio}`;
      const up = await sb.storage.from("formacion-materiales").upload(ruta, f, { contentType: f.type, upsert: false }); if (up.error) fallo(up.error); return ruta; };
    if (file){ const T = { mp4: ["video/mp4"], pdf: ["application/pdf"], docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
        pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"] }[p.tipo] || [];
      p.huella = [...new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()))].map(b => b.toString(16).padStart(2, "0")).join("");
      p.bytes = file.size; p.ruta = await sube(file, T, 200 * 1048576); }
    if (pdf) p.ruta_pdf = await sube(pdf, ["application/pdf"], 200 * 1048576);   /* P117 · versión para leer en pantalla de Word y PowerPoint */
    if (vtt) p.ruta_vtt = await sube(vtt, ["text/vtt"], 1048576);
    const { data, error } = await sb.rpc("esc_material_guardar", { p }); if (error) fallo(error); return data; },
  /* P117 · 218: lectura comprobada, descarga al completar y ajustes de la biblioteca */
  async escLecturaAvanzar(act, partes){ const { data, error } = await sb.rpc("esc_lectura_avanzar", { p_actividad: act, p_partes: partes || [] }); if (error) fallo(error); return data; },
  async escLecturaTranscripcion(act, fin){ const { data, error } = await sb.rpc("esc_lectura_transcripcion", { p_actividad: act, p_fin: !!fin }); if (error) fallo(error); return data; },
  async escComprensionResponder(act, resp){ const { data, error } = await sb.rpc("esc_comprension_responder", { p_actividad: act, p_respuestas: resp }); if (error) fallo(error); return data; },
  async escMaterialDescargar(id){ const { data, error } = await sb.rpc("esc_material_descargar", { p_material: id }); if (error) fallo(error);
    const u = await sb.storage.from("formacion-materiales").createSignedUrl(data.ruta, 120, { download: data.nombre }); if (u.error) fallo(u.error); return { url: u.data.signedUrl, nombre: data.nombre }; },
  async escMaterialAjustar(id, p){ const { error } = await sb.rpc("esc_material_ajustar", { p_material: id, p }); if (error) fallo(error); },
  async escMaterialLecturas(id){ const { data, error } = await sb.rpc("esc_material_lecturas", { p_material: id }); if (error) fallo(error); return data || []; },
  async escAsignacionRetirar(id){ const { error } = await sb.rpc("esc_asignacion_retirar", { p_asignacion: id }); if (error) fallo(error); },
  /* Abrir: deja bitácora en el servidor y firma la URL por 120 s (YouTube y enlaces se devuelven tal cual) */
  async escMaterialUrl(id, cual){ const { data, error } = await sb.rpc("esc_material_abrir", { p_material: id, p_cual: cual || "original" }); if (error) fallo(error);
    if (data.url) return { url: data.url, tipo: data.tipo }; if (data.transcripcion) return { transcripcion: data.transcripcion };
    /* P116 · 217: video en un proveedor autorizado. La función «video-token» vuelve a validar el acceso con la sesión y firma el enlace */
    if (data.alojamiento === "proveedor") { const r = await sb.functions.invoke("video-token", { body: { material: id } });
      if (r.error || !r.data?.url) fallo({ message: "El video no está disponible por ahora. Tu avance se conserva; intenta más tarde o pide apoyo." }); return { url: r.data.url, tipo: "mp4" }; }
    if (!data.ruta) fallo({ message: "Este material no tiene esa versión." });
    const u = await sb.storage.from("formacion-materiales").createSignedUrl(data.ruta, data.tipo === "mp4" && cual !== "pdf" ? 3600 : 120);   /* el video pide partes mientras se reproduce: 1 h */ if (u.error) fallo(u.error); return { url: u.data.signedUrl, tipo: data.tipo }; },
  /* P106 · 209: recorridos de prueba (solo Superusuario; el servidor decide) */
  async pruebaRecorridos(){ const { data, error } = await sb.rpc("prueba_recorridos"); if (error) fallo(error); return data || []; },
  async pruebaEjecutar(clave, autorizo, version){ const { data, error } = await sb.rpc("prueba_recorrido_ejecutar", { p_clave: clave, p_autorizo: !!autorizo, p_version: version || null }); if (error) fallo(error); return data; },
  async pruebaEjecuciones(n){ const { data, error } = await sb.rpc("prueba_ejecuciones_lista", { p_limite: n || 20 }); if (error) fallo(error); return data || []; },
  async turnoTotalesComparar(desde, hasta){ const { data, error } = await sb.rpc("turno_totales_comparar", { p_desde: desde, p_hasta: hasta }); if (error) fallo(error); return data; },
  async turnoRegistrar(tipo, ref, accion, nota, quien){ const { data, error } = await sb.rpc("turno_registrar", { p_tipo: tipo, p_ref: ref, p_accion: accion, p_nota: nota || null, p_quien: quien || null }); if (error) fallo(error); return data || {}; },
  async rendApoyoGeneral(nota, quien){ const { data, error } = await sb.rpc("rend_apoyo_general", { p_nota: nota, p_quien: quien }); if (error) fallo(error); return data; },   /* P99 · 199 · D-P99-8 */
  async rendApoyoActivo(){ const { data, error } = await sb.rpc("rend_apoyo_activo"); if (error) fallo(error); return !!data; },   /* P99 · 198 */
  async rendFijarAvisosApoyo(activo){ const { data, error } = await sb.rpc("rend_fijar_avisos_apoyo", { p_activo: !!activo }); if (error) fallo(error); return !!data; },
  async rendApoyoDestinatarios(){ const { data, error } = await sb.rpc("rend_apoyo_destinatarios"); if (error) fallo(error); return data; },   /* P99 · D-P99-6 */
  async rendApoyoDesignar(sede, persona, activo){ const { data, error } = await sb.rpc("rend_apoyo_designar", { p_sede: sede, p_persona: persona, p_activo: !!activo }); if (error) fallo(error); return data; },
  async rendArchivosEstado(){ const { data, error } = await sb.rpc("rend_archivos_estado"); if (error) fallo(error); return data || {}; },
  async rendConciliacion(desde, hasta){ const { data, error } = await sb.rpc("rend_conciliacion", { p_desde: desde, p_hasta: hasta }); if (error) fallo(error); return data || {}; },
  async rendCobranzaSede(activa){ const { error } = await sb.rpc("rend_cobranza_sede", { p_activa: !!activa }); if (error) fallo(error); },
  /* P56 · Fase 2 (132): huella del archivo, tiempos, historial y reversión de la importación más reciente */
  async rendImportarDatos(imp, huella, tiempos){ const { error } = await sb.rpc("rend_importar_datos", { p_imp: imp, p_huella: huella, p_tiempos: tiempos }); if (error) fallo(error); return true; },
  /* P64 · 159 · Reconocimiento Tonalli (sin valor económico): el servidor recalcula el % y no revela notas internas */
  async isorMiEstado(){ const { data, error } = await sb.rpc("isor_mi_estado"); if (error) fallo(error); return data; },
  async isorSolicitar(mes){ const { data, error } = await sb.rpc("isor_solicitar", { p_mes: mes }); if (error) fallo(error); return data; },
  async isorPanel(mes){ const { data, error } = await sb.rpc("isor_panel", { p_mes: mes || null }); if (error) fallo(error); return data; },
  async isorActivar(activo){ const { data, error } = await sb.rpc("isor_activar", { p_activo: !!activo }); if (error) fallo(error); return data; },
  async isorAutorizar(id, tipo, nota){ const { data, error } = await sb.rpc("isor_autorizar", { p_id: id, p_tipo: tipo, p_nota: nota || null }); if (error) fallo(error); return data; },
  async isorNoProcede(id, nota){ const { data, error } = await sb.rpc("isor_no_procede", { p_id: id, p_nota: nota || null }); if (error) fallo(error); return data; },
  /* P65 · 160 · Impulso CEMEPI: lectura de la configuracion (sin datos personales); solo el Superusuario guarda */
  async impulsoConfig(){ const { data, error } = await sb.from("impulso_config").select("activo, ajustes, activado_en, actualizado_en").eq("id", 1).maybeSingle(); if (error) fallo(error); return data; },
  /* P66 · Inteligencia editorial (161): todo por funciones; la cuenta lectora solo llega a edi_hoy() */
  async ediPuedeLeer(){ const { data, error } = await sb.rpc("edi_puede_leer"); if (error) fallo(error); return !!data; },
  async ediHoy(){ const { data, error } = await sb.rpc("edi_hoy"); if (error) fallo(error); return data; },
  async ediPanel(){ const { data, error } = await sb.rpc("edi_panel"); if (error) fallo(error); return data; },
  async ediProgramar(items){ const { data, error } = await sb.rpc("edi_programar", { p_items: items }); if (error) fallo(error); return data; },
  async ediRetirar(fecha, turno){ const { data, error } = await sb.rpc("edi_retirar", { p_fecha: fecha, p_turno: turno }); if (error) fallo(error); return data; },
  async ediConfigGuardar(url, fin, lectores){ const { data, error } = await sb.rpc("edi_config_guardar", { p_canal_url: url, p_linea_final: fin, p_lectores: lectores }); if (error) fallo(error); return data; },
  async ediMetricaGuardar(semana, p){ const { data, error } = await sb.rpc("edi_metrica_guardar", { p_semana: semana, p: p }); if (error) fallo(error); return data; },
  async ediComparacionGuardar(ronda, items){ const { data, error } = await sb.rpc("edi_comparacion_guardar", { p_ronda: ronda, p_items: items }); if (error) fallo(error); return data; },
  async impulsoGuardar(activo, ajustes){ const { data, error } = await sb.rpc("impulso_guardar", { p_activo: !!activo, p_ajustes: ajustes || {} }); if (error) fallo(error); return data; },
  /* P79 · 179 · Módulo 10 · Cuidado de recursos, espacios y mantenimiento (fase 1): todo por funciones; el servidor decide */
  async recMiEstado(){ const { data, error } = await sb.rpc("rec_mi_estado"); if (error) fallo(error); return data; },
  /* P95 · 192 · consultorio asignado en los horarios (indicadores del espacio, nunca de la persona) */
  async recOcupacion(sede, fecha){ const { data, error } = await sb.rpc("rec_ocupacion", { p_sede: sede, p_fecha: fecha || null }); if (error) fallo(error); return data; },
  async recAsignar(id, sede, espacio, col, dia, inicio, fin, desde, hasta, motivo){ const { data, error } = await sb.rpc("rec_asignar", { p_id: id || null, p_sede: sede, p_espacio: espacio, p_col: col, p_dia: Number(dia), p_inicio: inicio, p_fin: fin, p_desde: desde || null, p_hasta: hasta || null, p_motivo: motivo || null }); if (error) fallo(error); return data; },
  async recCambioDia(sede, reemplaza, espacio, col, fecha, inicio, fin, motivo){ const { data, error } = await sb.rpc("rec_cambio_dia", { p_sede: sede, p_reemplaza: reemplaza || null, p_espacio: espacio, p_col: col || null, p_fecha: fecha, p_inicio: inicio || null, p_fin: fin || null, p_motivo: motivo }); if (error) fallo(error); return data; },
  async recAsignacionRetirar(id, motivo){ const { error } = await sb.rpc("rec_asignacion_retirar", { p_id: id, p_motivo: motivo || null }); if (error) fallo(error); return true; },
  async recTablero(sede){ const { data, error } = await sb.rpc("rec_tablero", { p_sede: sede }); if (error) fallo(error); return data; },
  async recResumen(){ const { data, error } = await sb.rpc("rec_resumen"); if (error) fallo(error); return data || []; },
  async recAlDia(sede){ const { data, error } = await sb.rpc("rec_al_dia", { p_sede: sede }); if (error) fallo(error); return data; },
  async recActivar(sede, activo){ const { data, error } = await sb.rpc("rec_activar", { p_sede: sede, p_activo: !!activo }); if (error) fallo(error); return data; },
  async recReportar(sede, espacio, lugar, descripcion, prioridad, desde){ const { data, error } = await sb.rpc("rec_reportar", { p_sede: sede, p_espacio: espacio || null, p_lugar: lugar || null, p_descripcion: descripcion, p_prioridad: prioridad, p_desde: desde || null }); if (error) fallo(error); return data; },
  async recOrdenAvanzar(id, o){ const { data, error } = await sb.rpc("rec_orden_avanzar", { p_id: id, p_estado: o.estado, p_nota: o.nota || null, p_causa: o.causa || null, p_responsable: o.responsable || null, p_programada: o.programada || null, p_prioridad: o.prioridad || null }); if (error) fallo(error); return data; },
  async recVerificar(sede, turno, resultados, obs){ const { data, error } = await sb.rpc("rec_verificar", { p_sede: sede, p_turno: turno, p_resultados: resultados, p_observaciones: obs || null }); if (error) fallo(error); return data; },
  async recEvento(sede, descripcion){ const { data, error } = await sb.rpc("rec_registrar_evento", { p_sede: sede, p_descripcion: descripcion || null }); if (error) fallo(error); return data; },
  async recEspacioGuardar(id, sede, nombre, tipo, zona, activo){ const { data, error } = await sb.rpc("rec_espacio_guardar", { p_id: id || null, p_sede: sede, p_nombre: nombre, p_tipo: tipo || null, p_zona: zona || null, p_activo: activo !== false }); if (error) fallo(error); return data; },
  async recEspacioCondicion(id, condicion, nota){ const { error } = await sb.rpc("rec_espacio_condicion", { p_id: id, p_condicion: condicion, p_nota: nota || null }); if (error) fallo(error); return true; },
  async recLlaveGuardar(id, sede, puerta, descripcion, copias, activo){ const { data, error } = await sb.rpc("rec_llave_guardar", { p_id: id || null, p_sede: sede, p_puerta: puerta, p_descripcion: descripcion || null, p_copias: copias || 1, p_activo: activo !== false }); if (error) fallo(error); return data; },
  async recLlaveEntregar(llave, colaborador, nota){ const { data, error } = await sb.rpc("rec_llave_entregar", { p_llave: llave, p_colaborador: colaborador, p_nota: nota || null }); if (error) fallo(error); return data; },
  async recLlaveDevolver(entrega){ const { error } = await sb.rpc("rec_llave_devolver", { p_entrega: entrega }); if (error) fallo(error); return true; },
  async recPersonas(sede){ const { data, error } = await sb.rpc("rec_personas_sede", { p_sede: sede }); if (error) fallo(error); return data || []; },
  async isorEntregar(id){ const { data, error } = await sb.rpc("isor_entregar", { p_id: id }); if (error) fallo(error); return data; },
  async rendImportarHuecos(desde, sedes){ const { data, error } = await sb.rpc("rend_importar_huecos", { p_desde: desde, p_sedes: sedes || null }); if (error) fallo(error); return data; },   /* 158 · aviso de huecos (solo cifras por sede) */
  async rendImportarHuella(huella){ const { data, error } = await sb.rpc("rend_importar_huella", { p_huella: huella }); if (error) fallo(error); return data; },
  async rendImportacionesLista(n){ const { data, error } = await sb.rpc("rend_importaciones_lista", { p_limite: n || 15 }); if (error) fallo(error); return data || []; },
  async rendImportarRevertir(imp, motivo){ const { data, error } = await sb.rpc("rend_importar_revertir", { p_imp: imp, p_motivo: motivo }); if (error) fallo(error); return data; },
  async rendUltimaImportacion(){ const { data, error } = await sb.rpc("rend_estado_publico"); if (error) fallo(error); return data?.ultima_importacion || null; },   /* P54 · recordatorio semanal */
  async rendMisSedes(){ const { data, error } = await sb.rpc("rend_mis_sedes"); if (error) return []; return data || []; },
  async rendPsicologosVisibles(sedes){ const { data, error } = await sb.rpc("rend_psicologos_visibles", { p_sedes: sedes }); if (error) fallo(error); return data || []; },
  async rendAccesos(){ const { data, error } = await sb.rpc("rend_accesos"); if (error) fallo(error); return data || []; },
  async rendReservas(){ const { data, error } = await sb.from("rend_reservas").select("perfil_id,motivo,creado_en"); if (error) fallo(error); return data || []; },
  async rendReservar(perfil, reservar, motivo){ const { error } = await sb.rpc("rend_reservar", { p_perfil: perfil, p_reservar: reservar, p_motivo: motivo || "" }); if (error) fallo(error); },
  /* f = {sedes[], per (1·3·6·12 meses cerrados), perfil, etiqueta} → la misma forma «D» del tablero + el resumen del periodo.
     Ventana del detalle mensual: los 5 meses que terminan en el mes del corte. Periodo: los «per» meses cerrados anteriores al mes del corte. */
  async rendConsulta(f){
    const est = await sb.rpc("rend_estado_publico"); const E = est.data || {};
    const c0 = new Date((E.corte || new Date().toISOString().slice(0, 10)) + "T12:00:00");
    /* 01/12/2026: el mes «en curso» es el del día SIGUIENTE al corte. Con corte al último día del mes (p. ej. 30/11), ese mes ya cuenta como cerrado. */
    if (E.corte) c0.setDate(c0.getDate() + 1);
    const mes = k => { const d = new Date(c0.getFullYear(), c0.getMonth() - k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
    const per_n = [1, 3, 6, 12].includes(+f.per) ? +f.per : 3;
    const q = (d, h) => sb.rpc("rend_consulta", { p_sedes: f.perfil ? (f.sedesPersona || null) : f.sedes,   /* P36 (090): persona en la sede elegida */ p_desde: d, p_hasta: h, p_perfil: f.perfil || null });
    /* P37 (091): cohortes de consultantes nuevos del mismo periodo (con el mes en curso si se pide); si la función aún no existe, el resto del tablero sigue igual */
    const qc = () => sb.rpc("rend_cohortes", { p_sedes: f.perfil ? (f.sedesPersona || null) : f.sedes, p_desde: mes(per_n), p_hasta: f.abierto ? mes(0) : mes(1), p_perfil: f.perfil || null });
    const [w, per, coh] = await Promise.all([q(mes(4), mes(0)), q(mes(per_n), mes(1)), qc().then(r => r, e => ({ error: e }))]);
    if (w.error) fallo(w.error); if (per.error) fallo(per.error);
    const W = w.data, P = per.data, corte = String(W.corte || "").slice(0, 10), fin = new Date(corte + "T12:00:00");
    if (!W.series?.citas?.some(x => x > 0) && !P.series?.citas?.some(x => x > 0)) return { sinDatos: true, persona: W.persona || {} };
    const obs = W.meses.map(mm => { const [y, mo] = mm.split("-").map(Number); return new Date(y, mo, 0).getTime() + 90 * 864e5 > fin.getTime(); });
    const fh = x => x ? new Date(x).toLocaleString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
    const act = fh(W.actualizado);
    return { demo: false, tipo: f.perfil ? undefined : "sede", consolidada: true, actualizado: act, corte,
      ultima_importacion: fh(W.ultima_importacion), ultima_cita: W.ultima_cita ? String(W.ultima_cita).split("-").reverse().join("/") : "—", pendientes: W.pendientes || 0,
      fuente: `Citas del sistema de citas con corte al ${corte.split("-").reverse().join("/")}; indicadores actualizados el ${act} (${f.perfil ? "cifras de la persona" : "totales de todos los terapeutas de las sedes elegidas, sin nombres"}; sin datos de consultantes)`,
      persona: f.perfil ? (W.persona || {}) : { nombre: f.etiqueta, sede: f.sedes.join(", "), modalidad: null }, reservado: !!W.reservado,
      terapeutas: W.terapeutas, meses: W.meses, series: W.series, quinta_obs: obs, sin_horas: true,
      comisiones: Array.isArray(W.comision) ? W.comision.map(g => ({ generada: Math.round(Number(g) || 0), validada: 0, pagada: 0, potencial: 0, sin_estado: true })) : null,   /* 133: la cuenta de sede no la recibe */
      comision_oculta: !!W.comision_oculta,
      continuidad: W.continuidad, continuidad_org: W.org || null, por_sede_persona: W.por_sede_persona || null,
      cohortes: coh?.error ? { error: coh.error.message || "No disponible" } : (coh?.data ? { ...coh.data, actualizado_txt: fh(coh.data.actualizado) } : null),
      periodo: { n: per_n, meses: P.meses, series: P.series, comision: Array.isArray(P.comision) ? P.comision : null, terapeutas: P.terapeutas, unicos: P.unicos, por_sede: P.por_sede || null, jornada_h: P.jornada_atencion_h ?? null } }; },
};
/* Redacción con Claude desde la función de Supabase "redactar" (la clave de la API vive en Supabase, no aquí).
   Si la función no está configurada, la app sigue en modo copiar/pegar con claude.ai. */
async function llamarRedactar(cuerpo, signal){
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(`${cfg.supabaseUrl}/functions/v1/redactar`, { method: "POST", signal,
    headers: { "Content-Type": "application/json", apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${session?.access_token || ""}` },
    body: JSON.stringify(cuerpo) });
  let j = null; try { j = await r.json(); } catch { /* sin cuerpo */ }
  return { ok: r.ok, j };
}
let sample = null;
if (rol !== "administrativo"){
  try{
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
    const p = await llamarRedactar({ ping: true }, ctl.signal); clearTimeout(t);
    if (p.ok && p.j?.configurada) sample = {
      async json(prompt, opts = {}){
        try{ const r = await llamarRedactar({ prompt, expediente: opts.expediente || null }, opts.signal);   /* el servidor verifica que la persona puede ver ese expediente */
          if (!r.ok || !r.j || r.j.error) throw { code: r.j?.error || "api" };
          return r.j; }
        catch(e){ if (e?.name === "AbortError") throw { code: "cancelled" }; throw e?.code ? e : { code: "red" }; }
      } };
  }catch{ /* sin redacción automática: modo copiar/pegar */ }
}
window.__cemepi.resolve({ use: async n => ({ db, user, downloads, cemepi, sample })[n] ?? null });
