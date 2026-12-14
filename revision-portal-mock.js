/* GENERADO por pruebas/simulador/armar_revision.py desde pruebas/simulador/portal_mock.js: no editar aquí. Portal del consultante con datos ficticios. */
/* Simulador del portal del consultante (P28 · Fase 5). Solo en local: datos ficticios, sin Supabase.
   Se inyecta antes de config.js en la copia del simulador. Acepta cualquier folio con el código ABCDE-12345 y la fecha 15/03/1990.
   Con otro código responde «Datos incorrectos…», como el servidor real. */
window.CEMEPI_CONFIG = { supabaseUrl: "https://simulador-local.supabase.co", supabaseAnonKey: "clave-ficticia-del-simulador" };
(() => {
  const real = window.fetch.bind(window);
  let firmado = null;
  /* P84 · Aviso de Privacidad ficticio (con ?priv=1): versión general y una edición de otra entidad para folios con «BSF».
     ?privfalla=1 simula una falla de red en el primer envío. Las aceptaciones se cuentan en memoria (sin duplicados). */
  const Q = new URLSearchParams(location.search), PRIV = Q.get("priv") === "1";
  let privFalla = Q.get("privfalla") === "1";
  const AV = { g: { id: "aviso-demo-general", version: "DEMO-2026-12", titulo: "Aviso de Privacidad (demostración)",
      texto: "AVISO DE PRIVACIDAD DE DEMOSTRACIÓN\n\nEste texto es ficticio y no tiene validez. Sirve para revisar cómo se presenta el aviso en el acceso del portal.\n\nEl texto vigente lo aprueba la Dirección de CEMEPI después de su revisión jurídica." },
    b: { id: "aviso-demo-entidad2", version: "DEMO-2026-12-E2", titulo: "Aviso de Privacidad (demostración, segunda entidad)",
      texto: "AVISO DE PRIVACIDAD DE DEMOSTRACIÓN · SEGUNDA ENTIDAD\n\nTexto ficticio para comprobar que, si a un expediente le corresponde otra edición, se pide confirmarla de nuevo." } };
  window.__privAceptaciones = new Set();
  const datos = () => ({
    folio: "CEMEPI-PSI-LIN-2026-0001", iniciales: "A.B.C.", menor: false,
    reportes: [{ id: "r1", titulo: "Reporte psicológico", fecha: "2026-11-20", lugar: "Ciudad de México",
      secciones: [{ titulo: "Motivo de consulta", texto: "Texto ficticio del simulador. No corresponde a ninguna persona real." },
                  { titulo: "Observaciones", texto: "Contenido de ejemplo para revisar la presentación del reporte." }],
      profesional: "Psicóloga de ejemplo", cedula: "0000000", sede: "Lindavista", liberado_en: new Date().toISOString() }],
    consentimientos: [firmado ? { id: "c1", estado: "firmado", firmado_en: firmado, firmante: "consultante", texto: { titulo: "Consentimiento informado", secciones: [] } }
      : { id: "c1", estado: "pendiente", profesional: "Psicóloga de ejemplo",
          texto: { titulo: "Consentimiento informado", secciones: [{ titulo: "Naturaleza del servicio", texto: "Texto ficticio del simulador." }] } }],
    sede_info: new URLSearchParams(location.search).get("sinsede") ? null : { nombre: "Lindavista", direccion: "Calle Ficticia 123, Col. Ejemplo", alcaldia: "Gustavo A. Madero", estado: "Ciudad de México",
      horarios: "Lunes a viernes de 9:00 a 20:00 (horario de ejemplo)", mapa: "https://www.google.com/maps/search/?api=1&query=Calle+Ficticia+123",
      indicaciones: "Texto de ejemplo del simulador.\nLlega unos minutos antes de tu cita.\n\nSi no puedes asistir, avisa con anticipación a la recepción de tu sede." }
  });
  window.fetch = async (url, opts) => {
    const u = String(url && url.url || url);
    if (!u.includes("simulador-local.supabase.co")) return real(url, opts);
    let body = {}; try { body = JSON.parse(opts && opts.body || "{}"); } catch {}
    if (u.includes("/rpc/privacidad_aviso_publico")) return new Response(JSON.stringify(PRIV ? { exigir: true, aviso: AV.g } : { exigir: false, aviso: null }), { status: 200, headers: { "Content-Type": "application/json" } });
    const ok = String(body.p_codigo || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase() === "ABCDE12345" && body.p_fecha_nac === "1990-03-15";
    const resp = o => new Response(JSON.stringify(o), { status: 200, headers: { "Content-Type": "application/json" } });
    await new Promise(r => setTimeout(r, 300));
    if (!ok) return resp({ error: "Datos incorrectos o acceso no disponible." });
    if (u.includes("/rpc/portal_firmar_consentimiento")) { firmado = new Date().toISOString(); return resp({ ok: true }); }
    if (u.includes("/rpc/portal_consultante")) {
      if (PRIV) {
        const ap = /BSF/i.test(body.p_folio || "") ? AV.b : AV.g;
        if (body.p_aviso !== ap.id) return resp({ requiere_aviso: true, aviso: ap });   /* identidad válida, versión distinta: no entrega reportes */
        if (privFalla) { privFalla = false; return new Response("{}", { status: 503 }); }
        window.__privAceptaciones.add(String(body.p_folio).toUpperCase() + "|" + ap.id);
      }
      return resp(datos());
    }
    return resp({ error: "Función no simulada." });
  };
})();
