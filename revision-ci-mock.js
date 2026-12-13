/* GENERADO por pruebas/simulador/armar_revision.py desde pruebas/simulador/ci_mock.js: no editar aquí. Datos 100 % ficticios. */
/* Simulador del consentimiento informado P61 (solo local; datos FICTICIOS; nunca se publica).
   Espejo en JavaScript de las funciones de supabase/148_consentimiento_firma_p61.sql, guardado en localStorage para que
   la app (mock.js) y la página de firma (firma.html) compartan el estado en el mismo navegador.
   Diferencias con el servidor real: las plantillas en borrador se usan como si estuvieran aprobadas (con la marca
   «DEMOSTRACIÓN»), la huella es SHA-256 del texto JSON del navegador y el código del enlace se muestra en pantalla. */
(() => {
  const K = "cemepi.sim.ci", PEND = "Dato pendiente de recabar";
  const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || null; } catch { return null; } };
  let st = leer() || { cis: [], firmas: [], enlaces: [], eventos: [], seq: 0, cfg: { administrativos_gestionan: "false", horas_enlace: "72" } };
  // En producción «activo_real» nace apagado; en el simulador se enciende para la demostración (?ci_inactivo=1 lo apaga para ver el candado)
  const ACTIVO = new URLSearchParams(location.search).get("ci_inactivo") === "1" ? "false" : "true";
  const guardar = () => localStorage.setItem(K, JSON.stringify(st));
  const recargar = () => { st = leer() || st; };
  const ahora = () => new Date().toISOString();
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now());
  const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");
  const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, "0")).join("");
  const err = m => { const e = new Error(m); e.message = m; throw e; };
  const evento = (ci, ev, rol) => st.eventos.push({ id: st.eventos.length + 1, consentimiento_id: ci, evento: ev, rol: rol || null, en: ahora() });
  let PL = null;
  /* P83: dentro de la app (revision.html) los textos institucionales no se publican; si falta el archivo se usan plantillas ficticias mínimas */
  const FICT = () => [["adulto_individual","individual",18,null,false],["infantil","individual",0,11,false],["adolescente","individual",12,17,false],["pareja","pareja",18,null,false],
    ["familiar","familiar",0,null,false],["grupal","grupal",18,null,false],["en_linea","individual",18,null,true],["evaluacion","evaluacion",0,null,false],["tutor_menor","individual",0,17,false],["pareja_familia","familiar",0,null,false]]
    .map(([clave, servicio, edad_min, edad_max, complemento]) => ({ clave, servicio, edad_min, edad_max, complemento, version: "demo", fundamento: [],
      titulo: `Consentimiento informado (plantilla de demostración: ${clave.replace(/_/g, " ")})`,
      firmantes: [{ rol: "consultante", obligatorio: true, n: 1, nota: "" }, { rol: "profesional", obligatorio: true, n: 1, nota: "" }],
      secciones: [{ titulo: "Identificación", texto: "Folio {{folio}} · {{sede_nombre}} · Profesional: {{profesional}}. Modalidad: {{modalidad}}." },
                  { titulo: "Texto de demostración", texto: "Plantilla ficticia para revisar el flujo. El texto aprobado del consentimiento no se publica en la página de revisión." }] }));
  const plantillas = async () => PL ||= (await (async () => { try { const r = await fetch("consentimientos.json", { cache: "no-store" }); if (!r.ok) throw 0; return await r.json(); } catch { return FICT(); } })()).map(p => ({ ...p, estado: "aprobada" }));
  const edadDe = f => { if (!f) return null; const d = new Date(f + "T12:00:00"), h = new Date(); let e = h.getFullYear() - d.getFullYear(); if (h < new Date(h.getFullYear(), d.getMonth(), d.getDate())) e--; return e; };
  const ENT = { "Bosques de Santa Fe": "[Titular de la sede Bosques de Santa Fe · persona física con actividad empresarial · dato reservado en el simulador]" };
  const DOM = s => `Calle Ficticia ${(s || "X").length * 7}, Col. Ejemplo, Ciudad de México (domicilio ficticio de la sede ${s || ""})`;

  function sugerida(exp, servicio, modalidad){
    if (["pareja", "familiar", "grupal", "evaluacion"].includes(servicio)) return servicio;
    const e = edadDe(exp.fecha_nac); if (e == null) return null;
    return e < 12 ? "infantil" : e < 18 ? "adolescente" : modalidad === "en_linea" ? "en_linea" : "adulto_individual";
  }
  async function estadoCalc(c){
    const faltan = c.requeridos.filter(r => r.obligatorio && !st.firmas.some(f => f.consentimiento_id === c.id && f.rol === r.rol && f.orden === r.orden));
    if (!["pendiente", "firmas_pendientes"].includes(c.estado)) return c.estado;
    if (!faltan.length){ c.estado = "firmado"; c.completado_en = c.firmado_en = ahora(); evento(c.id, "completado"); }
    else if (st.firmas.some(f => f.consentimiento_id === c.id)) c.estado = "firmas_pendientes";
    return c.estado;
  }
  function validar(token, fnac, codigo){
    recargar();
    const nope = { error: "El enlace no es válido, venció o ya se usó. Pide uno nuevo en CEMEPI." };
    if (!/^[0-9a-f]{64}$/.test(token || "")) return nope;
    const e = st.enlaces.find(x => x.token === token);   /* el servidor real guarda solo la huella */
    if (!e || e.revocado_en || Date.parse(e.vence) < Date.now()) return nope;
    const c = st.cis.find(x => x.id === e.consentimiento_id);
    if (e.bloqueado_hasta && Date.parse(e.bloqueado_hasta) > Date.now()) return { error: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo." };
    if (e.tipo === "remoto" && (c.exp.fecha_nac !== fnac || e.codigo !== String(codigo || "").replace(/\D/g, ""))){
      e.intentos++; if (e.intentos >= 5) e.bloqueado_hasta = new Date(Date.now() + 15 * 60000).toISOString();
      evento(c.id, "intento_fallido", e.rol); guardar(); return { error: "Los datos no coinciden. Revisa la fecha de nacimiento y el código." };
    }
    if (!e.verificado_en){ e.verificado_en = ahora(); e.intentos = 0; evento(c.id, e.tipo === "remoto" ? "identidad_verificada" : "abierto", e.rol); guardar(); }
    return { e, c };
  }
  const API = {
    reiniciar(){ st = { cis: [], firmas: [], enlaces: [], eventos: [], seq: 0, cfg: st.cfg }; guardar(); },
    cfg: () => ({ activo_real: ACTIVO, ...st.cfg }),
    // Pantalla del Superusuario: en el simulador todas nacen en borrador hasta aprobarlas aquí (la preparación las sigue usando como demostración)
    async plantillasAdmin(){ recargar(); return (await plantillas()).map(p => { const a = (st.aprob || {})[p.clave + "|" + p.version];
      return { ...p, estado: a ? "aprobada" : "borrador", aprobada_en: a?.en || null, revisores: a?.rev || null, cambios: a?.cambios || null, creada_en: "2026-12-13T00:00:00Z", sha256: "0".repeat(64) }; }); },
    aprobar(clave, version, rev, recons, cambios){ recargar(); if (String(rev || "").trim().length < 5) err("Indica quién hizo la revisión clínica y jurídica.");
      st.aprob ||= {}; if (st.aprob[clave + "|" + version]) err("No hay un borrador con esa clave y versión.");
      st.aprob[clave + "|" + version] = { en: ahora(), rev: String(rev).trim(), cambios: cambios || null, recons: !!recons }; guardar(); },
    cfgPoner(k, v){ recargar(); if (["administrativos_gestionan", "activo_real"].includes(k) && !["true", "false"].includes(v)) err("Valor no válido.");
      if (k === "horas_enlace" && !(+v >= 1 && +v <= 168)) err("Entre 1 y 168 horas."); st.cfg[k] = String(v); guardar(); },
    async plantillas(){ return (await plantillas()).map(({ clave, version, titulo, servicio, edad_min, edad_max, estado }) => ({ clave, version, titulo, servicio, edad_min, edad_max, estado })); },
    sugerida,
    async lista(expId){ recargar();
      return st.cis.filter(c => c.expediente_id === expId).sort((a, b) => b.creado_en.localeCompare(a.creado_en))
        .map(c => ({ ...c, consentimiento_firmas: st.firmas.filter(f => f.consentimiento_id === c.id),
                     enlaces: st.enlaces.filter(e => e.consentimiento_id === c.id).map(({ token, codigo, ...r }) => r) })); },
    async enlaces(ci){ recargar(); return st.enlaces.filter(e => e.consentimiento_id === ci).map(({ token, codigo, ...r }) => r); },
    async eventos(ci){ recargar(); return st.eventos.filter(e => e.consentimiento_id === ci); },
    async preparar(exp, o = {}){
      recargar();
      const servicio = o.servicio || "individual", modalidad = o.modalidad || "presencial";
      const clave = o.plantilla || sugerida(exp, servicio, modalidad);
      if (!clave) err("Falta la fecha de nacimiento en el expediente para elegir la plantilla (pídela al terapeuta o a la sede).");
      const pls = await plantillas(), pl = pls.find(p => p.clave === clave);
      if (!pl) err(`La plantilla «${clave}» todavía no está aprobada por la Dirección.`);
      const edad = edadDe(exp.fecha_nac);
      if (pl.servicio === "individual" && edad != null && (edad < pl.edad_min || (pl.edad_max != null && edad > pl.edad_max))) err(`La plantilla «${pl.titulo}» no corresponde a la edad registrada.`);
      const ex = st.cis.find(c => c.expediente_id === exp.id && c.plantilla_clave === pl.clave && ["pendiente", "firmas_pendientes"].includes(c.estado));
      if (ex) return { id: ex.id, existente: true };
      const faltan = [];
      if (!exp.fecha_nac) faltan.push("fecha de nacimiento");
      if (!exp.profesional) faltan.push("terapeuta asignado");
      if (!exp.cedula) faltan.push("cédula profesional del terapeuta");
      if (pl.clave === "evaluacion" && !(o.proposito || "").trim()) faltan.push("propósito de la evaluación");
      if (faltan.length) err(`Faltan datos indispensables: ${faltan.join(", ")}.`);
      const f = exp.fecha_nac.split("-");
      const vars = { folio: exp.folio, fecha_nac: `${f[2]}/${f[1]}/${f[0]}`, edad: edad + " años", establecimiento: ENT[exp.sede] || "Centro Mexicano de Plenitud Humana, S.C.",
        sede_nombre: "sede " + exp.sede, domicilio: DOM(exp.sede), profesional: exp.profesional, cedula: exp.cedula, modalidad: modalidad === "en_linea" ? "en línea" : "presencial",
        condiciones: (o.condiciones || "").trim() || PEND, proposito_evaluacion: (o.proposito || "").trim() || PEND,
        aviso_privacidad: "puedo consultarlo en la recepción de mi sede y se me entrega a solicitud." };
      let secs = pl.secciones.map(s => ({ titulo: s.titulo, texto: Object.entries(vars).reduce((t, [k, v]) => t.split("{{" + k + "}}").join(v), s.texto) }));
      if (modalidad === "en_linea" && ["infantil", "adolescente"].includes(pl.clave)) secs = secs.concat(pls.find(p => p.clave === "en_linea").secciones.filter(s => s.titulo === "Atención en línea"));
      const req = [];
      for (const r of pl.firmantes){ const n = r.n === "por_participante" ? (o.participantes || 1) : r.n === "por_menor" ? 0 : (typeof r.n === "number" ? r.n : 1);
        for (let i = 1; i <= n; i++) req.push({ rol: r.rol, orden: i, obligatorio: r.obligatorio, etiqueta: n > 1 ? (r.rol === "testigo" ? "Testigo " : "Participante ") + i : null }); }
      const texto = { titulo: pl.titulo, secciones: secs };
      const c = { id: uid(), expediente_id: exp.id, exp: { folio: exp.folio, iniciales: exp.iniciales, fecha_nac: exp.fecha_nac, sede: exp.sede, nombre: exp.nombre || null },
        estado: "pendiente", via: "p61", version: pl.version, texto, profesional: exp.profesional, cedula: exp.cedula, plantilla_clave: pl.clave, plantilla_version: pl.version,
        servicio: pl.servicio, modalidad, sha256: await sha(JSON.stringify(texto)), folio_ci: `CEMEPI-CI-${new Date().getFullYear()}-${String(++st.seq).padStart(5, "0")}`,
        requeridos: req, sede: exp.sede, creado_en: ahora(), demo: true };
      st.cis.push(c); evento(c.id, "preparado"); guardar(); return { id: c.id, existente: false };
    },
    async enlaceCrear(ci, tipo, rol, orden = 1, horas){
      recargar(); const c = st.cis.find(x => x.id === ci); if (!c) err("Sin permiso.");
      if (!["pendiente", "firmas_pendientes"].includes(c.estado)) err("Este consentimiento ya no admite firmas.");
      if (ACTIVO !== "true" && new URLSearchParams(location.search).get("rol") !== "superusuario") err("La firma de consentimientos con consultantes todavía no está activada por la Dirección.");
      if (rol === "profesional") err("El profesional firma desde su propia sesión, no con un enlace.");
      if (tipo === "remoto" && !c.requeridos.some(r => r.rol === rol && r.orden === orden)) err("Ese firmante no corresponde a este consentimiento.");
      if (tipo === "remoto" && st.firmas.some(f => f.consentimiento_id === ci && f.rol === rol && f.orden === orden)) err("Esa persona ya firmó.");
      st.enlaces.filter(e => e.consentimiento_id === ci && e.rol === rol && e.orden === orden && !e.revocado_en && !e.usado_en).forEach(e => e.revocado_en = ahora());
      const h = Math.min(Math.max(+horas || +st.cfg.horas_enlace || 72, 1), 168);
      const e = { id: uid(), consentimiento_id: ci, tipo, rol, orden, token: hex(32), codigo: tipo === "remoto" ? String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0") : null,
        vence: new Date(Date.now() + (tipo === "presencial" ? 30 * 60000 : h * 3600000)).toISOString(), intentos: 0, creado_en: ahora() };
      st.enlaces.push(e); evento(ci, "enlace_generado", rol); guardar();
      return { enlace: e.id, token: e.token, codigo: e.codigo, vence: e.vence };
    },
    async enlaceRevocar(id){ recargar(); const e = st.enlaces.find(x => x.id === id); if (e && !e.revocado_en){ e.revocado_en = ahora(); evento(e.consentimiento_id, "enlace_revocado", e.rol); guardar(); } },
    /* ---- funciones del rol anónimo (página de firma) ---- */
    async abrir(token, fnac, codigo){
      const v = validar(token, fnac, codigo); if (v.error) return v; const { e, c } = v;
      return { folio_ci: c.folio_ci, iniciales: c.exp.iniciales, sede: c.sede, titulo: c.texto.titulo, texto: c.texto, sha256: c.sha256, estado: c.estado, tipo: e.tipo,
        rol: e.rol, orden: e.orden, usado: !!e.usado_en, requeridos: c.requeridos, menor: edadDe(c.exp.fecha_nac) < 18, profesional: c.profesional, cedula: c.cedula, demo: true,
        firmas: st.firmas.filter(f => f.consentimiento_id === c.id).map(f => ({ rol: f.rol, orden: f.orden, firmado_en: f.firmado_en, metodo: f.metodo })) };
    },
    async dudas(token, fnac, codigo){ const v = validar(token, fnac, codigo); if (v.error) return v;
      if (!st.eventos.some(x => x.consentimiento_id === v.c.id && x.evento === "dudas" && Date.now() - Date.parse(x.en) < 3600000)){ evento(v.c.id, "dudas", v.e.rol); guardar(); }
      return { ok: true }; },
    async firmar(a){
      const v = validar(a.token, a.fecha_nac, a.codigo); if (v.error) return v; const { e, c } = v;
      if (e.usado_en && e.tipo === "remoto") return { error: "Este enlace ya se usó para firmar." };
      if (!["pendiente", "firmas_pendientes"].includes(c.estado)) return { error: "Este consentimiento ya no admite firmas." };
      if (a.sha256 !== c.sha256) return { error: "El documento cambió desde que lo abriste. Vuelve a cargarlo." };
      const rol = e.tipo === "remoto" ? e.rol : a.rol, orden = e.tipo === "remoto" ? e.orden : (a.orden || 1);
      if (!rol || rol === "profesional" || !c.requeridos.some(r => r.rol === rol && r.orden === orden)) return { error: "Ese firmante no corresponde a este consentimiento." };
      const ac = a.aceptaciones || {};
      if (!ac.leido || !ac.libre || (rol !== "asentimiento" && !ac.datos) || (/^representante/.test(rol) && !ac.representacion)) return { error: "Marca cada declaración para continuar." };
      if (a.metodo === "trazo" && !/^data:image\/png;base64,/.test(a.firma || "")) return { error: "Falta la firma." };
      if (a.metodo === "alternativa" && (e.tipo !== "presencial" || !ac.alternativa)) return { error: "La firma sin trazo solo se registra en presencia de un colaborador." };
      if (/^representante/.test(rol) && !a.parentesco) return { error: "Indica el parentesco o la calidad del representante." };
      if (st.firmas.some(f => f.consentimiento_id === c.id && f.rol === rol && f.orden === orden)) return { error: "Esa firma ya está registrada." };
      st.firmas.push({ id: uid(), consentimiento_id: c.id, rol, orden, parentesco: /^representante/.test(rol) ? a.parentesco : null, metodo: a.metodo, firma: a.metodo === "trazo" ? a.firma : null,
        firma_w: a.w, firma_h: a.h, aceptaciones: ac, identificacion: e.tipo === "remoto" ? "enlace_codigo" : "presencial_colaborador", sha256_aceptado: c.sha256, firmado_en: ahora(),
        nombre: rol !== "consultante" ? (a.nombre || "").trim() || null : null });
      if (e.tipo === "remoto") e.usado_en = ahora();
      evento(c.id, "firma", rol); const est = await estadoCalc(c); guardar();
      return { ok: true, estado: est, folio_ci: c.folio_ci, firmado_en: ahora() };
    },
    async rechazar(token, fnac, codigo){ const v = validar(token, fnac, codigo); if (v.error) return v; const { c } = v;
      if (!["pendiente", "firmas_pendientes"].includes(c.estado)) return { error: "Este consentimiento ya no admite cambios." };
      c.estado = "rechazado"; c.rechazado_en = ahora(); st.enlaces.filter(e => e.consentimiento_id === c.id && !e.revocado_en).forEach(e => e.usado_en ||= ahora());
      evento(c.id, "rechazo", v.e.rol); guardar(); return { ok: true }; },
    /* ---- profesional, identidad, cancelar, revocar, tablero ---- */
    async firmarProfesional(ci, sha256, contrasena, firma){ recargar(); const c = st.cis.find(x => x.id === ci);
      if (!["pendiente", "firmas_pendientes"].includes(c.estado)) err("Este consentimiento ya no admite firmas.");
      if (sha256 !== c.sha256) err("El documento no coincide con la versión preparada.");
      if (!contrasena || contrasena.length < 4) err("Contraseña incorrecta.");
      if (!firma?.src) err("Falta la firma.");
      st.firmas.push({ id: uid(), consentimiento_id: ci, rol: "profesional", orden: 1, metodo: "trazo", firma: firma.src, firma_w: firma.w, firma_h: firma.h, aceptaciones: { informo: true },
        identificacion: "sesion_profesional", sha256_aceptado: c.sha256, firmado_en: ahora() });
      evento(ci, "firma", "profesional"); const est = await estadoCalc(c); guardar(); return { ok: true, estado: est }; },
    async identidad(ci, acceso){ recargar(); const c = st.cis.find(x => x.id === ci); if (!acceso) return { acceso: false };
      const firm = {}; st.firmas.filter(f => f.consentimiento_id === ci && f.nombre).forEach(f => firm[f.rol + ":" + f.orden] = f.nombre);
      return { acceso: true, nombre: c.exp.nombre, firmantes: firm }; },
    async cancelar(ci){ recargar(); const c = st.cis.find(x => x.id === ci); if (c.estado !== "pendiente") err("Solo se cancela un consentimiento sin firmas.");
      c.estado = "cancelado"; st.enlaces.filter(e => e.consentimiento_id === ci && !e.revocado_en).forEach(e => e.revocado_en = ahora()); evento(ci, "cancelado"); guardar(); },
    async revocar(ci, motivo){ recargar(); const c = st.cis.find(x => x.id === ci); if (c.estado !== "firmado") err("Solo se revoca un consentimiento firmado.");
      if ((motivo || "").trim().length < 10) err("Escribe el motivo (al menos 10 caracteres).");
      Object.assign(c, { estado: "revocado", revocado_en: ahora(), motivo_revocacion: motivo.trim() }); evento(ci, "revocado"); guardar(); },
    async tablero(exps){ recargar();
      return exps.map(x => { const u = st.cis.filter(c => c.expediente_id === x.id && c.estado !== "cancelado").sort((a, b) => b.creado_en.localeCompare(a.creado_en))[0];
        const en = u ? st.enlaces.filter(e => e.consentimiento_id === u.id) : [];
        const activo = en.some(e => !e.revocado_en && !e.usado_en && Date.parse(e.vence) >= Date.now()), vencido = en.some(e => !e.revocado_en && !e.usado_en && Date.parse(e.vence) < Date.now()), abierto = en.some(e => e.verificado_en);
        const estado = !u ? "sin_consentimiento" : ["pendiente", "firmas_pendientes"].includes(u.estado) && vencido && !activo ? "enlace_vencido"
          : u.estado === "pendiente" && abierto ? "en_revision" : u.estado === "pendiente" && activo ? "enlace_generado" : u.estado;
        return { expediente: x.id, folio: x.folio, iniciales: x.iniciales, sede: x.sede, profesional: x.profesional, ci: u?.id || null, folio_ci: u?.folio_ci || null,
          plantilla: u?.plantilla_clave || null, actualizado: u ? (u.completado_en || u.creado_en) : null, estado,
          dudas: u ? st.eventos.some(e => e.consentimiento_id === u.id && e.evento === "dudas") : false }; }); }
  };
  window.CI_SIM = API;
})();
