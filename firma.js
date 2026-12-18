/* P61 · MODO FIRMA DEL CONSULTANTE y firma por enlace.
   Página independiente de la app: no carga app.js ni la sesión del colaborador, no guarda sesión (persistSession:false) y solo
   llama funciones del rol anónimo que validan el enlace en el servidor (ci_abrir, ci_dudas, ci_firmar, ci_rechazar).
   · #p=<token>: firma presencial en el dispositivo del colaborador (vigencia 30 min; el colaborador está presente).
   · #t=<token>: firma remota; pide fecha de nacimiento y el código de 6 dígitos que CEMEPI dio por otro canal.
   El token se borra de la barra de direcciones al cargar. Nada se muestra como registrado antes de la respuesta del servidor. */
(() => {
if (window.top !== window.self){ document.documentElement.innerHTML = ""; return; }   /* no se muestra dentro de otra página (clickjacking) */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const app = $("#app");
const ROL = { consultante: "Persona consultante", representante: "Representante legal", representante_2: "Segundo representante legal",
  asentimiento: "Asentimiento de la persona menor de edad", participante: "Participante", profesional: "Profesional que informa", testigo: "Testigo" };
const PARENT = ["madre", "padre", "tutor legal", "otro representante legal"];
const h = new URLSearchParams(location.hash.replace(/^#/, ""));
const token = (h.get("p") || h.get("t") || "").toLowerCase(), presencial = h.has("p");
const VOLVER = window.CI_VOLVER || "index.html";
try { history.replaceState(null, "", location.pathname); } catch {}   /* el token no queda visible ni en el historial */
let sb = null, doc = null, cred = { fnac: null, codigo: null }, trazo = false, salida = null;
const quien = r => (r.etiqueta || ROL[r.rol] || r.rol) + (r.rol === "participante" || r.rol === "testigo" ? "" : r.orden > 1 ? " " + r.orden : "");

function cliente(){
  if (sb) return sb; const cfg = window.CEMEPI_CONFIG || {};
  if (!window.supabase || !cfg.supabaseUrl) throw new Error("sin configuración");
  return sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function rpc(fn, args){
  for (let i = 0; i < 3; i++){   /* reintento ante fallas de red recuperables; la firma dibujada se conserva en pantalla */
    try { const { data, error } = await cliente().rpc(fn, args); if (error) throw error; return data; }
    catch (e){ if (i === 2) return { error: "No hay conexión con CEMEPI. Revisa tu internet e inténtalo de nuevo; tu firma sigue en pantalla." }; await new Promise(r => setTimeout(r, 800 * (i + 1))); }
  }
}
/* Inactividad: 10 minutos sin tocar la pantalla cierran el documento */
let inact = null; const vigilar = () => { clearTimeout(inact); inact = setTimeout(() => fin("Se cerró el documento por inactividad."), 10 * 60 * 1000); };
["click", "keydown", "touchstart", "pointerdown"].forEach(e => document.addEventListener(e, vigilar, { passive: true }));

function fin(msg){
  doc = null; cred = { fnac: null, codigo: null }; clearTimeout(inact);
  app.innerHTML = `<div class="card"><p>${esc(msg)}</p>${presencial ? `<button type="button" id="volver">Devolver el dispositivo al colaborador</button>
    <p class="status">El colaborador deberá iniciar sesión de nuevo: su cuenta se cerró al entregar el dispositivo.</p>` : `<p class="status">Puedes cerrar esta página.</p>`}</div>`;
  $("#volver")?.addEventListener("click", () => location.replace(VOLVER));
}
function error(m){ return `<p class="err" role="alert">${esc(m)}</p>`; }

/* 1) Verificación (solo remoto) */
function pantallaVerificar(msg){
  app.innerHTML = `<div class="card"><h2>Consentimiento informado</h2>
    <p>Para proteger tu información, confirma que eres la persona a quien CEMEPI envió este enlace.</p>
    ${msg ? error(msg) : ""}
    <label for="fn">Fecha de nacimiento de la persona consultante</label><input id="fn" type="date" required autocomplete="off">
    <label for="cod">Código de 6 dígitos que te dio CEMEPI</label><input id="cod" inputmode="numeric" pattern="\\d{6}" maxlength="6" autocomplete="one-time-code" required>
    <p class="status">El código se entrega por un canal distinto del enlace (en persona o por el teléfono institucional). No necesitas crear una cuenta.</p>
    <div class="fila"><button type="button" id="ver">Continuar</button></div></div>`;
  $("#ver").onclick = async () => { const fn = $("#fn").value, cod = $("#cod").value.replace(/\D/g, "");
    if (!fn || cod.length !== 6){ return pantallaVerificar("Escribe la fecha de nacimiento y el código de 6 dígitos."); }
    $("#ver").disabled = true; $("#ver").textContent = "Verificando…";
    const d = await rpc("ci_abrir", { p_token: token, p_fecha_nac: fn, p_codigo: cod });
    if (d?.error) return pantallaVerificar(d.error);
    cred = { fnac: fn, codigo: cod }; doc = d; pantallaLeer(); };
}

/* 2) Lectura */
function textoHtml(d){ return d.texto.secciones.map(s => `${s.titulo ? `<h3>${esc(s.titulo)}</h3>` : ""}${String(s.texto).split(/\n{2,}/).map(p => `<p>${esc(p.replace(/\{\{nombre\}\}/g, "la persona identificada con el folio e iniciales de este documento"))}</p>`).join("")}`).join(""); }
function pendientes(){ return doc.requeridos.filter(r => r.rol !== "profesional" && !doc.firmas.some(f => f.rol === r.rol && f.orden === r.orden)); }
function pantallaLeer(msg){
  vigilar();
  if (doc.estado === "firmado" || doc.estado === "rechazado" || doc.usado || !["pendiente", "firmas_pendientes"].includes(doc.estado)) return pantallaCopia();
  app.innerHTML = `${doc.demo ? `<p class="demo">DEMOSTRACIÓN con datos ficticios · plantilla en borrador, sin validez</p>` : ""}
    <div class="card"><div class="pasos"><b>1 Leer</b>·<span>2 Confirmar</span>·<span>3 Firmar</span></div>
    <h2>${esc(doc.titulo)}</h2>
    <p class="status" style="margin:0">Folio ${esc(doc.folio_ci)} · Iniciales ${esc(doc.iniciales)} · Sede ${esc(doc.sede)}</p>
    ${msg ? error(msg) : ""}
    <p class="status">Lee el documento completo. Puedes desplazarte dentro del recuadro. Si algo no queda claro, pulsa «Tengo dudas»: nadie puede firmar por ti y no es obligatorio hacerlo hoy.</p>
    <div class="texto" id="txt" tabindex="0" role="region" aria-label="Texto del consentimiento">${textoHtml(doc)}</div>
    <div class="fila" style="margin-top:12px"><button type="button" id="leido">Ya lo leí: continuar</button><button type="button" class="sec" id="dudas">Tengo dudas</button></div></div>`;
  $("#leido").onclick = () => pantallaFirmar(); $("#dudas").onclick = dudas;
}
async function dudas(){
  const d = await rpc("ci_dudas", { p_token: token, p_fecha_nac: cred.fnac, p_codigo: cred.codigo });
  const box = document.createElement("p"); box.className = d?.error ? "err" : "ok"; box.setAttribute("role", "status");
  box.textContent = d?.error || (presencial ? "Pide al profesional o al colaborador que te acompaña que resuelva tus dudas antes de firmar. Puedes volver a leer el documento." :
    "Avisamos a CEMEPI que tienes dudas. Te contactarán por el canal institucional. Este enlace sigue vigente hasta su vencimiento.");
  document.querySelector(".card")?.appendChild(box); box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/* 3) Firma */
function pantallaFirmar(msg){
  const pend = pendientes(); if (!pend.length) return pantallaCopia();
  const fijo = !presencial ? pend.find(r => r.rol === doc.rol && r.orden === doc.orden) || pend[0] : null;
  const opciones = pend.map((r, i) => `<option value="${i}">${esc(quien(r))}${r.obligatorio ? "" : " (si corresponde)"}</option>`).join("");
  app.innerHTML = `${doc.demo ? `<p class="demo">DEMOSTRACIÓN con datos ficticios · plantilla en borrador, sin validez</p>` : ""}
    <div class="card"><div class="pasos"><span>1 Leer</span>·<b>2 Confirmar</b>·<b>3 Firmar</b></div>
    <h2 class="pad-h">FIRMA DEL CONSULTANTE</h2>
    <p class="status" style="margin:2px 0 8px">${esc(doc.titulo)} · Folio ${esc(doc.folio_ci)}</p>
    ${msg ? error(msg) : ""}
    ${fijo ? `<p>Firma como: <b>${esc(quien(fijo))}</b></p>` : `<label for="quien">¿Quién firma ahora?</label><select id="quien">${opciones}</select>
      <p class="status">Cada persona firma por separado. Al terminar una firma, el dispositivo pasa a la siguiente.</p>`}
    <div id="rep" hidden><label for="par">Parentesco o calidad</label><select id="par"><option value="">Elige…</option>${PARENT.map(x => `<option>${esc(x)}</option>`).join("")}</select></div>
    <div id="nomf" hidden><label for="nom">Nombre completo de quien firma</label><input id="nom" autocomplete="name" maxlength="150"><span class="status">Se guarda protegido, solo para el documento.</span></div>
    <div id="cks"></div>
    <p style="margin:14px 0 6px">Realiza tu firma utilizando tu dedo o un lápiz digital.</p>
    <canvas id="pad" aria-label="Recuadro para firmar con el dedo, un lápiz digital o el ratón"></canvas>
    ${presencial ? `<label class="ck"><input type="checkbox" id="alt"> No puedo firmar con un trazo. Manifiesto mi consentimiento de forma verbal o con las casillas, en presencia del colaborador de CEMEPI.</label>` : ""}
    <div class="fila" style="margin-top:12px"><button type="button" class="sec" id="borrar">Borrar firma</button><button type="button" class="sec" id="releer">Volver a leer el documento</button></div>
    <div class="fila" style="margin-top:10px"><button type="button" class="sec" id="dudas">Tengo dudas</button><button type="button" class="mal" id="noacepto">No acepto</button></div>
    <div class="fila" style="margin-top:10px"><button type="button" id="confirmar">Confirmar y firmar</button></div>
    ${presencial && doc.firmas.length && !pend.some(x => x.obligatorio) ? `<div class="fila" style="margin-top:10px"><button type="button" class="sec" id="terminar">Terminar: nadie más firma aquí</button></div>` : ""}</div>`;
  const sel = () => fijo || pend[+($("#quien")?.value || 0)];
  const declar = () => { const r = sel(), rep = /^representante/.test(r.rol), asen = r.rol === "asentimiento";
    $("#rep").hidden = !rep; $("#nomf").hidden = r.rol === "consultante";
    $("#cks").innerHTML = [
      ["leido", asen ? "Me explicaron el documento con palabras que entiendo y pude preguntar." : "Leí el documento, pude hacer preguntas y se resolvieron mis dudas."],
      ["libre", asen ? "Estoy de acuerdo en participar; nadie me obliga." : "Doy mi consentimiento de manera libre. Sé que puedo retirarlo en cualquier momento."],
      ...(asen ? [] : [["datos", "Otorgo mi consentimiento expreso para el tratamiento de los datos personales sensibles de salud necesarios para la atención."]]),
      ...(rep ? [["representacion", "Declaro que ejerzo la representación legal de la persona menor de edad, con facultades para este consentimiento, y que no existe una resolución judicial que me lo impida."]] : [])
    ].map(([k, t]) => `<label class="ck"><input type="checkbox" class="dec" value="${k}"> ${esc(t)}</label>`).join(""); };
  $("#quien")?.addEventListener("change", declar); declar(); activarPad();
  $("#borrar").onclick = () => { const cv = $("#pad"); cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); trazo = false; };
  $("#releer").onclick = () => pantallaLeer(); $("#dudas").onclick = dudas;
  $("#terminar")?.addEventListener("click", () => pantallaHecho({ estado: doc.estado, firmado_en: Date.now() }));
  $("#noacepto").onclick = async () => { if (!confirm("¿Confirmas que NO aceptas este consentimiento? Quedará registrado como rechazado; podrás hablarlo con CEMEPI.")) return;
    const d = await rpc("ci_rechazar", { p_token: token, p_fecha_nac: cred.fnac, p_codigo: cred.codigo });
    if (d?.error) return pantallaFirmar(d.error);
    fin("Registramos que no aceptas el consentimiento. Tu decisión se respeta; el profesional o la sede hablarán contigo sobre las opciones de atención."); };
  $("#confirmar").onclick = async () => {
    const r = sel(), decs = [...document.querySelectorAll(".dec")], alt = !!$("#alt")?.checked;
    if (decs.some(c => !c.checked)) return aviso("Marca cada declaración para continuar.");
    if (/^representante/.test(r.rol) && !$("#par").value) return aviso("Elige el parentesco o la calidad del representante.");
    let f = null; if (!alt){ if (!trazo) return aviso("Falta la firma."); f = recortar($("#pad")); if (!f) return aviso("No se detectó la firma."); }
    const b = $("#confirmar"); b.disabled = true; b.textContent = "Guardando…";
    const ac = Object.fromEntries(decs.map(c => [c.value, true])); if (alt) ac.alternativa = true;
    const d = await rpc("ci_firmar", { p_token: token, p_fecha_nac: cred.fnac, p_codigo: cred.codigo, p_rol: r.rol, p_orden: r.orden, p_sha256: doc.sha256,
      p_aceptaciones: ac, p_metodo: alt ? "alternativa" : "trazo", p_firma: f?.src || null, p_w: f?.w || null, p_h: f?.h || null,
      p_parentesco: /^representante/.test(r.rol) ? $("#par").value : null, p_nombre: r.rol !== "consultante" ? ($("#nom").value || "").trim() || null : null });
    if (d?.error){ b.disabled = false; b.textContent = "Confirmar y firmar"; return aviso(d.error); }   /* la firma sigue en el recuadro */
    doc.firmas.push({ rol: r.rol, orden: r.orden, firmado_en: d.firmado_en, metodo: alt ? "alternativa" : "trazo" }); doc.estado = d.estado; trazo = false;
    if (d.estado !== "firmado" && presencial && pendientes().some(x => x.obligatorio)) return pantallaFirmar();
    pantallaHecho(d);
  };
}
function aviso(m){ let e = $("#avisoF"); if (!e){ e = document.createElement("p"); e.id = "avisoF"; e.className = "err"; e.setAttribute("role", "alert"); $("#confirmar").parentElement.before(e); } e.textContent = m; e.scrollIntoView({ behavior: "smooth", block: "center" }); }

function pantallaHecho(d){
  const faltan = doc.requeridos.filter(r => r.obligatorio && !doc.firmas.some(f => f.rol === r.rol && f.orden === r.orden));
  app.innerHTML = `<div class="card">${d.estado === "firmado"
    ? `<p class="ok" role="status">✅ Consentimiento informado registrado.<br>📁 Documento incorporado al expediente.</p>`
    : `<p class="ok" role="status">✅ Tu firma quedó registrada.</p><p>El documento estará completo cuando firmen: ${esc(faltan.map(quien).join(", "))}. Mientras tanto no se considera firmado.</p>`}
    <p class="status">Folio ${esc(doc.folio_ci)} · ${esc(new Date(d.firmado_en || Date.now()).toLocaleString("es-MX"))}</p>
    <div class="fila no-print"><button type="button" id="copia">Descargar mi consentimiento</button>${presencial ? `<button type="button" class="sec" id="volver">Devolver el dispositivo al colaborador</button>` : ""}</div></div>`;
  $("#copia").onclick = imprimir; $("#volver")?.addEventListener("click", () => fin("Gracias. Entrega el dispositivo al colaborador."));
}
function pantallaCopia(){
  app.innerHTML = `<div class="card"><h2>${esc(doc.titulo)}</h2>
    <p class="status">Folio ${esc(doc.folio_ci)} · Estado: ${esc({ firmado: "firmado", firmas_pendientes: "firmas pendientes", rechazado: "no aceptado", revocado: "revocado", cancelado: "cancelado", pendiente: "pendiente" }[doc.estado] || doc.estado)}</p>
    <div class="fila no-print"><button type="button" id="copia">Descargar mi consentimiento</button></div>
    <p class="status">Este enlace ya no permite firmar. Si necesitas algo más, comunícate con tu sede.</p></div>`;
  $("#copia").onclick = imprimir;
}
/* Copia del consultante: vista imprimible (Guardar como PDF del propio teléfono). Sin enlaces públicos permanentes. */
function imprimir(){
  rpc("ci_copia_vista", { p_token: token, p_fecha_nac: cred.fnac, p_codigo: cred.codigo }).catch(() => {});   /* 215: registra que la copia se abrió (sin contenido); si falla, la copia se muestra igual */
  const firmas = doc.firmas.map(f => `<li>${esc(ROL[f.rol] || f.rol)}${f.orden > 1 ? " " + f.orden : ""}: ${f.metodo === "alternativa" ? "manifestó su consentimiento sin trazo, en presencia de un colaborador" : "firmó electrónicamente"} el ${esc(new Date(f.firmado_en).toLocaleString("es-MX"))}</li>`).join("");
  app.innerHTML = `<div class="card"><h2>${esc(doc.titulo)}</h2><p class="status">Folio ${esc(doc.folio_ci)} · Iniciales ${esc(doc.iniciales)} · Sede ${esc(doc.sede)}</p>
    <div class="texto">${textoHtml(doc)}</div><h3>Firmas registradas</h3><ul class="firmantes">${firmas || "<li>Sin firmas</li>"}</ul>
    <p class="status">Huella SHA-256 del texto aceptado: <span style="word-break:break-all">${esc(doc.sha256)}</span></p>
    <div class="fila no-print"><button type="button" id="imp">Imprimir o guardar como PDF</button><button type="button" class="sec" id="listo">Listo</button></div></div>`;
  $("#imp").onclick = () => window.print(); $("#listo").onclick = () => presencial ? fin("Gracias. Entrega el dispositivo al colaborador.") : fin("Gracias.");
}

/* Recuadro de firma: dedo, lápiz o ratón (Pointer Events). Solo se guarda la imagen; no presión, velocidad ni tiempos. */
function activarPad(){
  const cv = $("#pad"), r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  const ctx = cv.getContext("2d"); ctx.lineWidth = 3 * dpr; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0f2340"; trazo = false; let on = false;
  const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
  cv.onpointerdown = e => { e.preventDefault(); on = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .1, y + .1); ctx.stroke(); trazo = true; };
  cv.onpointermove = e => { if (!on) return; e.preventDefault(); const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
}
function recortar(cv){
  const ctx = cv.getContext("2d"), { data } = ctx.getImageData(0, 0, cv.width, cv.height); let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) if (data[(y * cv.width + x) * 4 + 3] > 20){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const m = 8; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(cv.width - 1, x1 + m); y1 = Math.min(cv.height - 1, y1 + m);
  const w = x1 - x0 + 1, hh = y1 - y0 + 1, s = Math.min(1, 600 / w, 200 / hh), o = document.createElement("canvas"); o.width = Math.max(1, Math.round(w * s)); o.height = Math.max(1, Math.round(hh * s));
  o.getContext("2d").drawImage(cv, x0, y0, w, hh, 0, 0, o.width, o.height); return { src: o.toDataURL("image/png"), w: o.width, h: o.height };
}

/* Inicio */
window.addEventListener("load", async () => {
  if (!/^[0-9a-f]{64}$/.test(token)){ app.innerHTML = `<div class="card">${error("Este enlace no es válido. Pide uno nuevo en tu sede de CEMEPI.")}</div>`; return; }
  try { cliente(); } catch { app.innerHTML = `<div class="card">${error("No se pudo conectar con CEMEPI. Recarga la página.")}</div>`; return; }
  if (!presencial) return pantallaVerificar();
  const d = await rpc("ci_abrir", { p_token: token, p_fecha_nac: null, p_codigo: null });
  if (d?.error){ app.innerHTML = `<div class="card">${error(d.error)}</div>`; return; }
  doc = d; pantallaLeer();
});
})();
