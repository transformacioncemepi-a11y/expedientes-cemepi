/* GENERADO por pruebas/simulador/armar_revision.py desde pruebas/simulador/vista_cuenta.js: no editar aquí. Franja y aislamiento de la vista por cuenta (P83). */
/* P83 · Vista por cuenta y perfil · capa del SIMULADOR (datos ficticios, sin Supabase).
   Se carga ANTES de mock.js (index.html del simulador y revision.html de la app) y después de portal_mock.js (consulta).
   Dentro de la app (revision.html / revision-consulta.html) la CSP impide cualquier conexión a Supabase.
   Parámetros (?…): vc=1 · modo=lectura|simulacion · perfil=<etiqueta> · rol · sede · sedes=a|b · mod · roles · perm · nv=org:2,asis:0,doc:1,rh:0
   · vuelta=<origen de la app que abrió la vista>. Ningún parámetro lleva nombres, correos ni identificadores de personas.
   Aislamiento: como la vista comparte el sitio con la sesión real, al abrir se toma una foto del almacenamiento local y al salir
   (o al cerrar la ventana) se restaura. Las claves de la sesión de Supabase (sb-*) nunca se leen ni se tocan. */
(function(){
  const Q=new URLSearchParams(location.search), H=new URLSearchParams(location.hash.replace(/^#/,""));
  const P=k=>Q.get(k)??H.get(k);
  const vc=P("vc")==="1", modo=P("modo")==="simulacion"?"simulacion":"lectura", rol=P("rol")||"", sede=P("sede")||"";
  let sucio=false;
  /* ---- 0. Foto del almacenamiento local (solo con vc=1): lo que la simulación cambie se deshace al salir ---- */
  const EXCL=/^sb-|supabase/i, SK="cemepi.vcFoto";
  let FOTO=null;
  const foto=()=>{ const o={}; try{ for (const k of Object.keys(localStorage)) if (!EXCL.test(k)) o[k]=localStorage.getItem(k); }catch{} return o; };
  const guardarFoto=()=>{ try{ sessionStorage.setItem(SK, JSON.stringify(FOTO)); }catch{} };
  const restaurar=()=>{ if (!FOTO) return; try{
      for (const k of Object.keys(localStorage)) if (!EXCL.test(k) && !(k in FOTO)) localStorage.removeItem(k);
      for (const [k,v] of Object.entries(FOTO)) if (localStorage.getItem(k)!==v) localStorage.setItem(k, v); }catch{} };
  if (vc){
    try{ FOTO=JSON.parse(sessionStorage.getItem(SK)||"null"); }catch{}
    if (!FOTO){ FOTO=foto(); guardarFoto(); }
    /* Si la app real cambia algo en otra pestaña mientras la vista está abierta, ese valor pasa a ser el que se restaura */
    window.addEventListener("storage", e=>{ if (!e.key || EXCL.test(e.key) || e.storageArea!==localStorage) return; if (e.newValue==null) delete FOTO[e.key]; else FOTO[e.key]=e.newValue; guardarFoto(); });
    window.addEventListener("pagehide", restaurar);
  }
  /* Se carga ANTES de mock.js; mock.js llama a __vcPreparar() en su última línea, antes de que la app lea S.api. */
  window.__vcPreparar=function(){
  const g=typeof cemepi!=="undefined"?cemepi:null;   /* objeto del mock (index.html); en consulta.html no existe */
  /* ---- 1. Cuentas ficticias para la sección del Superusuario dentro del simulador ---- */
  if (g){
    const F={psicologo:[
        {id:"f-psi-1",nombre:"Psicóloga Ficticia Uno",rol:"psicologo",sede:"Lindavista",modalidad:"nomina",entidad:"Entidad principal",reservada:false,roles:[]},
        {id:"f-psi-2",nombre:"Psicólogo Ficticio Dos",rol:"psicologo",sede:"Reforma",modalidad:"comision",entidad:"Entidad principal",reservada:false,roles:[]}],
      administrativo:[
        {id:"f-adm-1",nombre:"Administrativa Ficticia",rol:"administrativo",sede:"Victoria",modalidad:null,entidad:"Entidad principal",reservada:false,roles:[]},
        {id:"f-adm-2",nombre:"Apoyo Administrativo Ficticio",rol:"administrativo",sede:"Lindavista",modalidad:"apoyo",entidad:"Entidad principal",reservada:false,roles:[]}],
      admin_sede:[
        {id:"f-sed-1",nombre:"Cuenta de sede Lindavista (ficticia)",rol:"admin_sede",sede:"Lindavista",modalidad:null,entidad:"Entidad principal",reservada:false,roles:[]},
        {id:"f-sed-2",nombre:"Cuenta de sede Victoria (ficticia)",rol:"admin_sede",sede:"Victoria",modalidad:null,entidad:"Entidad principal",reservada:false,roles:[]}],
      direccion:[
        {id:"f-dir-1",nombre:"Directiva Ficticia",rol:"direccion",sede:"",modalidad:null,entidad:null,reservada:false,roles:[]},
        {id:"f-dir-2",nombre:"Persona Reservada Ficticia",rol:"direccion",sede:"",modalidad:null,entidad:null,reservada:true,roles:[]}]};
    const SED=["Atizapán","Bosques de Santa Fe","Calzada de Guadalupe","Insurgentes","Iztacalco","Lindavista","Reforma","Victoria"];
    const MODS=["organizacion","recursos_humanos","atencion","finanzas","reportes","operacion","fiscal","asistencia","documentos"];
    const NV={direccion:{organizacion:2,recursos_humanos:2,atencion:2,reportes:2,asistencia:2,documentos:2},admin_sede:{organizacion:2,asistencia:2,documentos:2,recursos_humanos:1,operacion:2},
      administrativo:{},psicologo:{}};
    window.__vcBitacora=[];
    const soloSu=()=>{ if (g.rol!=="superusuario") throw {message:"Solo el Superusuario usa la vista por cuenta y perfil."}; };
    g.suVistaCuentas=async t=>{ soloSu(); return (F[t]||[]).map(x=>({...x})); };
    g.suVistaConfig=async(id,sede,modo)=>{ soloSu(); const c=Object.values(F).flat().find(x=>x.id===id); if (!c) throw {message:"La cuenta no existe."};
      window.__vcBitacora.push({tipo:"VISTA CUENTA ENTRADA",afectado:id,modo,sede:sede||c.sede,fecha:new Date().toISOString()});
      const base=NV[c.rol]||{}, alc=s=>c.rol==="direccion"?s!=="Bosques de Santa Fe":s===c.sede;
      return {...c, estado:"activo", permisos:[], interruptores:{ci_administrativos_gestionan:false,cobranza_sede:false},
        niveles:Object.fromEntries(MODS.map(m=>[m,base[m]||0])),
        sedes:SED.map(s=>({sede:s,entidad:s==="Bosques de Santa Fe"?"Segunda entidad (ficticia)":"Entidad principal",principal:s!=="Bosques de Santa Fe",propia:s===c.sede,
          niveles:Object.fromEntries(MODS.map(m=>[m,alc(s)?(base[m]||0):0]))}))}; };
    g.suVistaSalida=async(id,modo)=>{ soloSu(); window.__vcBitacora.push({tipo:"VISTA CUENTA SALIDA",afectado:id,modo,fecha:new Date().toISOString()}); };
    window.__VC_SIM=/revision/.test(location.pathname)?"":location.origin;   /* simulador local: se abre en él mismo; dentro de la app: páginas de revisión */
  }
  if (!vc) return;
  /* ---- 2. Configuración de permisos recibida (solo permisos; nunca datos de la cuenta real) ---- */
  if (g){
    const nv=Object.fromEntries((P("nv")||"").split(",").filter(Boolean).map(x=>x.split(":")).map(([k,v])=>[k,Number(v)||0]));
    if ("org" in nv) g.orgNivel=nv.org; if ("asis" in nv) g.asisNivel=nv.asis; if ("doc" in nv) g.docNivel=nv.doc; if ("rh" in nv) g.rhNivel=nv.rh;
    if (rol==="administrativo" && P("mod")==="apoyo") g.modalidad="apoyo";
    for (const [k,v] of [["nombre","Persona ficticia"],["email","vista.ficticia@ejemplo.test"]]) Object.defineProperty(g, k, {get:()=>v, set(){}, configurable:true});   /* nunca el nombre de la cuenta real */
    if (typeof usuarios!=="undefined" && usuarios[0]) Object.assign(usuarios[0], {nombre:"Persona ficticia", email:"vista.ficticia@ejemplo.test"});
    if (sede && typeof SEM!=="undefined") (SEM.pacientes||[]).forEach(([,x])=>{ if (x.ficha) x.ficha.sede=sede; });
  }

  /* ---- 3. Solo lectura: las acciones que guardan se detienen con un aviso; en simulación, todo queda en memoria ---- */
  const VERBOS="guardar|crear|nuev|agregar|subir|firmar|registrar|enviar|aprobar|rechazar|eliminar|borrar|actualizar|cambiar|asignar|cancelar|revocar|emitir|preparar|aplicar|importar|publicar|marcar|confirmar|cerrar|reabrir|validar|verificar|solicitar|responder|reconocer|otorgar|retirar|activar|desactivar|fijar|editar|mover|duplicar|restaurar|archivar|generar|acusar|devolver|entregar|alternar|evaluar|calificar|invitar|reservar|liberar|conciliar|descartar";
  const CAP=VERBOS.split("|").map(v=>v[0].toUpperCase()+v.slice(1)).join("|");
  const ESCRIBE=new RegExp(`^(?:${VERBOS})|(?:${CAP})`);   /* verbo al inicio (guardarNota) o en cualquier palabra posterior (ciPreparar, recLlaveEntregar) */
  const AVISO="Vista de solo lectura: este botón no guarda nada. Para ensayarlo usa «Interactuar en simulación».";
  if (g){
    for (const k of Object.keys(g)){ const f=g[k]; if (typeof f!=="function" || /^su[A-Z]/.test(k)) continue;
      if (modo==="lectura" && ESCRIBE.test(k)) g[k]=async()=>{ throw {message:AVISO}; };
      else if (ESCRIBE.test(k)) g[k]=async(...a)=>{ const r=await f.apply(g,a); sucio=false; return r; }; }
    if (modo==="lectura" && typeof g.acuRpc==="function"){ const rpc=g.acuRpc; const VR=new RegExp(`(^|_)(${VERBOS})`);   /* RPC genérica: se detiene si su nombre es de escritura */
      g.acuRpc=async(n,...a)=>{ if (VR.test(String(n))) throw {message:AVISO}; return rpc.call(g,n,...a); }; }
    if (typeof db!=="undefined"){   /* notas y documentos usan esta vía: en lectura se detienen; en simulación, guardar limpia el borrador */
      const col=db.collection.bind(db), doc=db.doc.bind(db), bloq=o=>{ for (const m of ["set","add","update","delete"]) if (typeof o[m]==="function"){ const f0=o[m].bind(o);
          o[m]=modo==="lectura"?async()=>{ throw {message:AVISO}; }:async(...a)=>{ const r=await f0(...a); sucio=false; return r; }; } return o; };
      db.collection=c=>{ const q=col(c); bloq(q); const d=q.doc?.bind(q); if (d) q.doc=id=>bloq(d(id)); return q; };
      db.doc=p=>bloq(doc(p)); }
  }
  };   /* fin de __vcPreparar */
  if (!vc) return;
  document.addEventListener("input", e=>{ if (e.target.closest?.("#vcFranja")) return; if (e.target.matches?.("input:not([type=search]),textarea,select")) sucio=true; }, true);

  /* ---- 4. Franja fija ---- */
  const css=document.createElement("style");
  css.textContent=`#vcFranja{position:sticky;top:0;z-index:9999;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:8px 14px;
    background:${modo==="lectura"?"#1d3557":"#6b2d5c"};color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.25)}
    #vcFranja b{font-weight:700} #vcFranja .vc-m{font-weight:500;opacity:.95} #vcFranja button,#vcFranja select{font:inherit;min-height:32px;border-radius:8px;border:1px solid rgba(255,255,255,.6);
    background:rgba(255,255,255,.12);color:#fff;padding:2px 10px;cursor:pointer} #vcFranja select option{color:#000} #vcFranja .vc-acc{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
    @media (max-width:600px){#vcFranja{font-size:12.5px;padding:6px 10px;gap:4px 10px} #vcFranja button,#vcFranja select{min-height:28px;padding:1px 8px}
    #vcFranja .vc-acc{margin-left:0;width:100%;flex-wrap:nowrap} #vcFranja .vc-acc button{flex:1 1 0}}`;
  document.head.appendChild(css);
  const sedes=(P("sedes")||"").split("|").filter(Boolean);
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const f=document.createElement("div"); f.id="vcFranja"; f.setAttribute("role","region"); f.setAttribute("aria-label","Vista por cuenta y perfil");
  f.innerHTML=`<span><b>Viendo como ${esc(P("perfil")||rol||"Consultante")}${sede?" · "+esc(sede):""}</b></span>
    <span class="vc-m">Modo: ${modo==="lectura"?"Solo lectura":"Simulación con datos ficticios"}</span>
    ${sedes.length>1?`<label class="vc-m">Sede <select id="vcSede" aria-label="Cambiar de sede">${sede?"":`<option value="" selected>Todas sus sedes</option>`}${sedes.map(s=>`<option${s===sede?" selected":""}>${esc(s)}</option>`).join("")}</select></label>`:""}
    <span class="vc-acc"><button type="button" id="vcCambiar">Cambiar cuenta o perfil</button><button type="button" id="vcVolver">Volver a Superusuario</button></span>`;
  const poner=()=>document.body.prepend(f); document.body?poner():document.addEventListener("DOMContentLoaded",poner);
  document.title=`[${modo==="lectura"?"Solo lectura":"Simulación"}] ${document.title}`;

  /* ---- 5. Salir o cambiar: avisa si hay borrador, limpia el contexto y avisa a la app que abrió la vista ---- */
  const limpiar=(conservarFoto)=>{ restaurar(); try{ sessionStorage.clear(); if (conservarFoto) guardarFoto(); }catch{} };
  const enApp=/revision/.test(location.pathname);   /* dentro de cemepi.app (revision*.html) o en el simulador local */
  const salir=tipo=>{
    if (sucio && !confirm("Hay un borrador de simulación sin guardar. ¿Descartarlo y salir?")) return false;
    limpiar(); const v=P("vuelta");
    if (window.opener && v){ try{ window.opener.postMessage({tipo, modo}, v); }catch{} window.close(); }
    location.replace(enApp?"./":`index.html?rol=superusuario${tipo==="vc-cambiar"?"#vc":""}`); return true; };
  f.addEventListener("click", e=>{ if (e.target.id==="vcVolver") salir("vc-salida"); if (e.target.id==="vcCambiar") salir("vc-cambiar"); });
  f.addEventListener("change", e=>{ if (e.target.id!=="vcSede") return;
    if (sucio && !confirm("Hay un borrador de simulación sin guardar. ¿Descartarlo y cambiar de sede?")){ e.target.value=sede; return; }
    limpiar(true); const q=new URLSearchParams(location.search); e.target.value?q.set("sede", e.target.value):q.delete("sede"); location.replace(location.pathname+"?"+q.toString()); });
  window.__vc={modo, rol, sede, sucio:()=>sucio};
})();
