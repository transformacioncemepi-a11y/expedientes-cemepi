/* P47 · Modo de revisión del Superusuario: aviso permanente. El nombre llega por localStorage desde la tarjeta
   «Ver como» (nunca por la dirección) y se borra al leerlo. Esta página no puede conectarse a Supabase (CSP). */
(() => {
  let nombre = "";
  try { const r = JSON.parse(localStorage.getItem("cemepi.revision") || "null"); if (r && Date.now() - (r.ts || 0) < 120000) nombre = r.nombre || ""; localStorage.removeItem("cemepi.revision"); } catch (e) {}
  const p = new URLSearchParams(location.search), rol = { psicologo: "Psicólogo(a)", administrativo: "Administrativo(a)", admin_sede: "Cuenta de sede", direccion: "Dirección" }[p.get("rol")] || p.get("rol") || "";
  const a = document.getElementById("revisionAviso");
  if (p.get("vc") === "1") { if (a) a.remove(); document.body.classList.remove("modo-revision"); return; }   /* P83: la franja de la vista por cuenta sustituye este aviso */
  if (a) a.textContent = `MODO DE REVISIÓN DEL SUPERUSUARIO — COLABORADOR: ${nombre || "(sin nombre)"} · ${rol}${p.get("sede") ? " · " + p.get("sede") : ""} · Datos ficticios, solo lectura; nada se guarda ni se envía.`;
  document.title = `Revisión: ${nombre || rol} · Tonalli CEMEPI`;
})();
