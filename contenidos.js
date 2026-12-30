/* Contenidos de Tonalli CEMEPI separados de index.html (auditoría P23, H-007, paso 1 · 2026-11-26).
   Solo DATOS y textos SIN funciones (lo que usa el estado de la app, como GUIAS, se queda en index.html): formatos de documentos, raíces culturales y manuales. Se cargan antes del script principal
   como script clásico: sus constantes quedan globales y el resto de la app las usa igual que antes. */
/* ===== FORMATOS (antes en index.html, líneas 508–571) ===== */
const FORMATOS = {
  constancia_inicio:{ nombre:"Constancia de inicio de proceso", riesgo:"bajo", ia:false, titulo:"Constancia de inicio de proceso de atención psicológica",
    desc:"Hace constar el inicio de la atención. Sin información clínica.", dest:"A QUIEN CORRESPONDA\nPRESENTE" },
  constancia_asistencia:{ nombre:"Constancia de asistencia", riesgo:"bajo", ia:false, titulo:"Constancia de asistencia a sesiones",
    desc:"Acredita las fechas de sesión, tomadas de las fechas de tus notas.", dest:"A QUIEN CORRESPONDA\nPRESENTE" },
  carta_proceso:{ nombre:"Carta de proceso de atención", riesgo:"bajo", ia:true, titulo:"Carta de proceso de atención psicológica", dest:"A QUIEN CORRESPONDA\nPRESENTE",
    desc:"Inicio, modalidad, frecuencia y continuidad. Sin diagnósticos ni contenidos de sesión.",
    guia:["Párrafos sin título (titulo vacío): existencia del proceso y fecha de inicio; modalidad y frecuencia si las notas las mencionan (si no, Dato pendiente de recabar); número de sesiones registradas; continuidad prevista.",
      "No incluyas diagnósticos, conflictos familiares, relatos íntimos ni contenidos de sesión. Distingue continuidad propuesta de atención realizada."],
    ph:"Opcional: a quién va dirigida y para qué la solicitan." },
  referencia_psiquiatria:{ nombre:"Carta de referencia a psiquiatría", riesgo:"moderado", ia:true, titulo:"Carta de referencia a Psiquiatría", dest:"Médico(a) especialista en Psiquiatría\nPRESENTE",
    desc:"Solicita valoración psiquiátrica con la información clínica mínima necesaria.",
    guia:["Primer párrafo sin título: se refiere a la persona (iniciales, folio, edad) en atención en CEMEPI desde la primera sesión, para valoración por Psiquiatría.",
      "Secciones con título: Motivo de la referencia; Antecedentes y evolución relevantes; Observaciones clínicas; Valoración de riesgo; Impresión diagnóstica (solo si las notas dan fundamento; si no, omite la sección); Medicación y tratamientos referidos; Solicitud.",
      "Último párrafo sin título: el proceso psicoterapéutico continúa en CEMEPI y se solicita contrarreferencia."],
    ph:"Opcional: institución o médico al que se refiere, urgencia, qué se espera de la valoración." },
  reporte:{ nombre:"Reporte psicológico", riesgo:"moderado", ia:true, ident:true, titulo:"Reporte psicológico", dest:"",
    desc:"Motivo, metodología, hallazgos, análisis, conclusiones y recomendaciones.",
    guia:["Secciones con título: Motivo del reporte; Antecedentes relevantes; Metodología (solo lo realmente realizado según las notas: entrevistas, número de sesiones, instrumentos); Hallazgos; Análisis clínico; Conclusiones (con alcance y limitaciones); Recomendaciones.",
      "No conviertas el reporte en dictamen pericial. No opines sobre capacidad parental, culpabilidad ni veracidad de declaraciones."],
    ph:"Recomendado: quién lo solicita, para qué y con qué autorización. Indica si hay contexto de custodia, juzgado, violencia o protección de menores." },
  evaluacion:{ nombre:"Evaluación psicológica", riesgo:"moderado", ia:true, ident:true, titulo:"Informe de evaluación psicológica", dest:"",
    desc:"Instrumentos aplicados, resultados, integración, alcances y limitaciones.",
    guia:["Secciones con título: Motivo de la evaluación; Instrumentos aplicados; Condiciones de aplicación; Observaciones durante la evaluación; Resultados; Integración e interpretación; Conclusiones; Recomendaciones; Alcances y limitaciones.",
      "Incluye solo instrumentos que las notas indiquen como aplicados. No interpretes puntuaciones sin versión, baremo y condiciones; si faltan, indícalo como dato pendiente y como advertencia. No reproduzcas reactivos protegidos."],
    ph:"Recomendado: instrumentos aplicados con versión y puntuaciones, y quién solicita la evaluación." },
  carta_tutores:{ nombre:"Carta informativa a tutores", riesgo:"moderado", ia:true, titulo:"Carta informativa", dest:"Nombre del tutor o familiar: ______________________________\nPRESENTE",
    desc:"Para madre, padre o tutor: propósito, recomendaciones generales y siguientes pasos.",
    guia:["Párrafos sin título, lenguaje accesible, respetuoso y no acusatorio: propósito de la carta; información o recomendaciones generales; qué se solicita, por qué y cuáles son los siguientes pasos; cierre cordial.",
      "No reveles contenidos confidenciales de las sesiones del menor."],
    ph:"Opcional: qué necesitas pedir o informar a la familia." },
  orientacion:{ nombre:"Hoja de orientación y referencia institucional", riesgo:"alto", ia:true, titulo:"Hoja de orientación y referencia institucional",
    desc:"Orienta a un familiar hacia una institución especializada. No equivale a denuncia.",
    guia:["Secciones con título en este orden: Nombre del familiar o acompañante (texto: ______________________________); Relación con la persona menor de edad; Institución recomendada (por defecto: Procuraduría de Protección de Derechos de Niñas, Niños y Adolescentes de la Ciudad de México, DIF CDMX, salvo que las indicaciones digan otra); Motivo general de orientación; Finalidad de la referencia; Datos oficiales de contacto (texto exacto: Dato pendiente de recabar (verificar en la fuente oficial antes de entregar)); Alcance del documento (texto: La presente hoja tiene fines de orientación. No equivale a una denuncia, notificación formal, valoración pericial ni determinación de violencia.).",
      "En advertencias indica si las notas muestran indicadores de riesgo, violencia o vulneración de derechos que requieran actuación institucional adicional, urgente u obligatoria."],
    ph:"Opcional: relación del acompañante con el menor e institución, si es otra." },
  resumen_alta:{ nombre:"Resumen clínico de alta", riesgo:"moderado", ia:true, ident:true, titulo:"Resumen clínico de alta", dest:"",
    desc:"Cierre del proceso: evolución, objetivos alcanzados, motivo de alta y recomendaciones.",
    guia:["Secciones con título: Periodo de atención; Motivo de consulta; Evolución durante el proceso; Objetivos trabajados y alcanzados; Motivo de alta; Recomendaciones."],
    ph:"Opcional: fecha y motivo del alta." },
  expediente:{ nombre:"Expediente clínico", riesgo:"moderado", ia:true, interno:true, ident:true, titulo:"Expediente clínico psicológico",
    desc:"Organiza tus notas en la estructura del expediente clínico de CEMEPI. Uso interno.",
    guia:["Secciones con título: Motivo de consulta; Fuente de información; Historia del problema actual; Antecedentes personales y familiares relevantes; Contexto relacional y social; Factores de riesgo y protección; Observaciones clínicas; Formulación clínica (dificultades, hipótesis de trabajo sustentadas, recursos personales y familiares, necesidades de atención); Impresión diagnóstica (solo con fundamento suficiente; si no, Dato pendiente de recabar); Plan de atención; Notas de evolución.",
      "En Notas de evolución escribe un párrafo por cada fecha de nota, empezando con la fecha en formato dd/mm/aaaa, con lo clínicamente relevante, intervenciones, respuesta observada, acuerdos y plan de continuidad. Respeta lo escrito: no lo reinterpretes."],
    ph:"Opcional: indicaciones adicionales." },
  oficio_autoridad:{ nombre:"Oficio de remisión a autoridad", riesgo:"alto", ia:true, titulo:"Oficio de remisión de información", dest:"______________________________\n(Autoridad solicitante)\nPRESENTE",
    desc:"Responde a un requerimiento de juzgado o fiscalía con lo estrictamente procedente.",
    guia:["Primer párrafo sin título: en atención al requerimiento (número de oficio, expediente y fecha según indicaciones; si faltan, Dato pendiente de recabar) se remite la información que se indica.",
      "Secciones con título: Información que se remite (solo lo solicitado y legalmente procedente; síntesis clínica mínima); Carácter de la información (clínica, no pericial; basada en el proceso terapéutico; el expediente original permanece bajo resguardo de CEMEPI).",
      "Último párrafo sin título: cierre formal.",
      "En advertencias recuerda: verificar autenticidad y competencia de la autoridad, alcance exacto de lo solicitado, fundamento legal, protección de datos de terceros, registro de la entrega y revisión jurídica antes de enviar. No modifiques notas para la controversia."],
    ph:"Necesario: autoridad, número de oficio y de expediente, fecha y qué información solicitan exactamente." },
  cambio_terapeuta:{ nombre:"Carta de cambio de terapeuta", riesgo:"moderado", ia:true, titulo:"Carta de continuidad de atención", dest:"A la persona consultante\nPRESENTE",
    desc:"Informa la continuidad de la atención con otro profesional asignado por CEMEPI.",
    guia:["Párrafos sin título: motivo general del cambio (administrativo o clínico, sin detalles innecesarios); la continuidad será proporcionada por otro profesional asignado por CEMEPI (nombre según indicaciones o Dato pendiente de recabar); el expediente y la confidencialidad se conservan; siguientes pasos y fecha prevista de la próxima sesión si se conoce; cierre cordial."],
    ph:"Recomendado: motivo general del cambio, profesional que recibe el caso y fecha de la próxima sesión." },
  supervision:{ nombre:"Retroalimentación de supervisión", riesgo:"bajo", ia:true, titulo:"Retroalimentación de supervisión documental", sinNotas:true,
    desc:"Revisa un informe de un terapeuta y redacta retroalimentación formativa.",
    guia:["Revisa el informe pegado en las indicaciones como supervisor de calidad documental: precisión del lenguaje, sustento, separación entre hechos y relatos, neutralidad, confidencialidad, coherencia metodológica, conclusiones, alcance de recomendaciones, riesgo de interpretación jurídica, ortografía y claridad.",
      "Secciones con título: Fortalezas del documento; Aspectos a mejorar (para cada uno: el texto original, por qué es un problema y una redacción alternativa); Retroalimentación para el terapeuta (cálida, profesional y formativa, sin tono punitivo)."],
    ph:"Pega aquí el informe que quieres revisar." },
  consentimiento:{ nombre:"Consentimiento informado", riesgo:"moderado", ia:false, titulo:"Consentimiento informado para la atención psicológica",
    desc:"Formato base para firma. Borrador sujeto a revisión jurídica." },
};

/* ===== RAICES (antes en index.html, líneas 5719–5719) ===== */
const RAICES = {"evid": {"D": "Documentado en fuentes históricas o etnográficas", "I": "Interpretación académica", "C": "Interpretación contemporánea discutida", "A": "Adaptación de CEMEPI"}, "cat": [["comunalidad", "Comunalidad", "Pueblos de la Sierra Norte de Oaxaca (ayuujk/mixe y zapotecos serranos); conceptualizada en las décadas de 1980–1990.", ["Floriberto Díaz Gómez (mixe)", "Jaime Martínez Luna (zapoteco)"], "Modo de vida comunitario. Floriberto Díaz la describe con la Tierra como madre y territorio, el consenso en asamblea, el servicio gratuito como ejercicio de autoridad, el trabajo colectivo y los ritos como expresión del don comunal; Martínez Luna la resume en territorio, poder, trabajo y fiesta comunales. Es una categoría elaborada por intelectuales indígenas desde su propia experiencia.", "I", "Se discute su generalización a otros pueblos y su uso por instituciones o empresas ajenas a las comunidades.", "CEMEPI SOMOS NOSOTROS: la organización se entiende como proyecto colectivo con responsabilidades compartidas, no como propiedad de alguien. Es una analogía organizacional, no una comunidad agraria ni una asamblea con poder sobre bienes comunales.", "No usar el término para justificar trabajo no remunerado ni para decir que CEMEPI «es» una comunidad indígena."], ["comunidad", "Comunidad", "Concepto general; en Mesoamérica, el altépetl nahua y las comunidades campesinas e indígenas posteriores; en filosofía, Villoro distingue comunidad y asociación.", ["Luis Villoro", "Guillermo Bonfil Batalla", "Maritza Montero (FASE 03)"], "Grupo cuyos miembros comparten una identidad y un bien común y se reconocen mutuamente responsables (Villoro: en la comunidad el bien de cada uno incluye el bien del todo).", "I", "La comunidad también puede ejercer control sobre las personas: no idealizarla.", "Comunidad CEMEPI: personas que se reconocen corresponsables del proyecto, sin borrar la individualidad ni los derechos de cada quien.", ""], ["tequio", "Tequio", "Oaxaca y otras regiones indígenas; la palabra viene del náhuatl tequitl (trabajo, tributo). Práctica viva hoy.", ["Floriberto Díaz Gómez", "Jaime Martínez Luna"], "Trabajo colectivo no remunerado que los miembros de la comunidad aportan para obras de beneficio común, dentro de un sistema de derechos y obligaciones recíprocos de la comunidad.", "D", "Fuera de su contexto, el tequio puede volverse pretexto para exigir trabajo gratuito.", "Se adapta como CONTRIBUCIÓN VOLUNTARIA a lo común (proponer mejoras, compartir saberes, cuidar espacios) DENTRO de la jornada y del contrato. Nunca como trabajo no pagado ni obligatorio.", "Prohibido usarlo para pedir trabajo gratuito o fuera de jornada."], ["reciprocidad", "Reciprocidad", "Universal antropológica; en Mesoamérica y los Andes (ayni andino, gozona o guelaguetza en Oaxaca).", ["Marcel Mauss", "Floriberto Díaz Gómez"], "Obligación de dar, recibir y devolver, que crea y sostiene vínculos sociales (Mauss, *Ensayo sobre el don*, 1925). En Oaxaca, la gozona o guelaguetza es ayuda mutua que se devuelve.", "I", "Mauss compara sociedades muy distintas; sus generalizaciones han sido revisadas.", "Compromiso bidireccional: CEMEPI cumple lo que debe (salario, derechos, formación, escucha) y cada colaborador aporta su trabajo y su palabra.", ""], ["servicio", "Servicio y sistema de cargos", "Comunidades indígenas mesoamericanas, con origen colonial y transformaciones posteriores (cargos civiles y religiosos).", ["Floriberto Díaz Gómez", "etnografía mesoamericana"], "Los cargos comunitarios se asumen como servicio a la comunidad, de forma rotativa y con prestigio social más que con beneficio económico.", "D", "Los sistemas de cargos también reproducen desigualdades (de género, de edad o económicas).", "Autoridad como servicio: coordinar es servir a las condiciones de trabajo de otros (ver «Autoridad como servicio»).", ""], ["trabajo_colectivo", "Trabajo colectivo", "Práctica de muchos pueblos (tequio, mano vuelta, faena, minga andina); distinta en cada lugar.", ["Jaime Martínez Luna", "Orlando Fals Borda (minga y acción comunal en Colombia)"], "Organización del trabajo para fines comunes con participación de todas las personas.", "D", "", "Colaboración: los resultados de CEMEPI son de equipo; se reconocen las aportaciones individuales y colectivas.", ""], ["territorio", "Territorio", "Central en la comunalidad (Díaz) y en las ontologías relacionales (Escobar).", ["Floriberto Díaz Gómez", "Arturo Escobar"], "El territorio no es solo tierra o propiedad: es el espacio vivido que sostiene la identidad, la memoria y la vida comunitaria.", "I", "", "Analogía prudente: las sedes como espacios de cuidado y pertenencia que se cuidan entre todos (orden, recursos, trato). No se equiparan con territorios indígenas.", "No usar el término «territorio» para hablar de las sedes en documentos oficiales."], ["identidad", "Identidad", "México pluricultural; Bonfil Batalla: México profundo (civilización mesoamericana viva) frente al México imaginario.", ["Guillermo Bonfil Batalla", "Luis Villoro", "Silvia Rivera Cusicanqui"], "Las identidades son históricas y relacionales; Bonfil denuncia la negación de la civilización mesoamericana; Rivera Cusicanqui propone lo ch'ixi (lo abigarrado que coexiste sin fundirse) frente al mestizaje armonioso.", "I", "El «México profundo» ha sido criticado por oponer bloques civilizatorios de forma demasiado nítida.", "Respeto a la pluralidad de identidades de colaboradores y consultantes; no se asigna ni se presume la identidad étnica de nadie.", "Nunca registrar ni inferir la pertenencia étnica de personas sin su decisión expresa."], ["nosotros", "Nosotros", "Tojolabal (maya, Chiapas), estudiado por Carlos Lenkersdorf.", ["Carlos Lenkersdorf"], "En tojolabal, el sufijo -tik («nosotros») organiza la lengua y la vida; Lenkersdorf lo interpreta como una filosofía intersubjetiva en la que no hay objetos, sino sujetos que se relacionan.", "I", "La lectura de Lenkersdorf es valorada y también discutida por idealizar y generalizar a partir de una lengua.", "CEMEPI SOMOS NOSOTROS: preferir el «nosotros» en la comunicación organizacional, con responsabilidades claras de cada quien.", ""], ["palabra", "Palabra", "Nahua (tlahtolli), maya y otros; también en el discurso zapatista contemporáneo («la palabra verdadera»).", ["Miguel León-Portilla", "Carlos Lenkersdorf (Aprender a escuchar)"], "La palabra dada compromete; escuchar es tan importante como hablar. En la tradición nahua, la palabra de los ancianos (huehuetlatolli) transmite normas de vida.", "I", "", "NUESTRA PALABRA TAMBIÉN ES NUESTRA CONTRIBUCIÓN: cumplir acuerdos, decir la verdad en registros y opinar con respeto por los canales adecuados (respeto a la palabra, principio 8).", ""], ["huehuetlatolli", "Huehuetlatolli", "Nahuas del centro de México; textos recogidos en el siglo XVI por frailes (Andrés de Olmos, Bernardino de Sahagún —Códice Florentino, libro VI—; edición de Juan Bautista, 1600).", ["Miguel León-Portilla y Librado Silva Galeana (edición 1991)", "Bernardino de Sahagún"], "«Palabras de los ancianos»: discursos de consejo, cortesía y enseñanza moral (de padres a hijos, en ceremonias, en el gobierno).", "D", "Fueron registrados y editados por frailes con fines de evangelización: hay mediación colonial en la forma que conocemos.", "Inspiración para la transmisión de experiencia entre generaciones (mentores, supervisión). No se citan como texto sagrado ni se usan en ceremonias.", "Citar ediciones académicas; no atribuir a los huehuetlatolli frases de libros de autoayuda."], ["responsabilidad", "Responsabilidad", "Concepto general; en comunidades indígenas ligado a obligaciones del cargo y de la asamblea.", ["Floriberto Díaz Gómez", "Enrique Dussel"], "Responder ante la comunidad por lo que se hace y por lo que se deja de hacer.", "I", "", "Responsabilidad colectiva: cuidar lo que construimos juntos, sin diluir la responsabilidad individual.", ""], ["autoridad_servicio", "Autoridad como servicio", "Cargos comunitarios; lema zapatista «mandar obedeciendo» (1994–); Dussel: poder obediencial.", ["Enrique Dussel (20 tesis de política, 2006)", "Floriberto Díaz Gómez"], "La autoridad legítima obedece a la comunidad que la delega; quien manda sirve. Dussel lo formula como «poder obediencial».", "I", "El lema zapatista es político y situado; no debe vaciarse de contexto.", "Coincide con la definición de la Dirección (FASE 02): autoridad = servicio, responsabilidad, escucha y generar condiciones. No elimina la estructura ni la toma de decisiones.", "No usar el lema zapatista como eslogan comercial."], ["bien_comun", "Bien común", "Ostrom (bienes comunes), Villoro (comunidad), tradiciones comunitarias.", ["Elinor Ostrom", "Luis Villoro"], "Ostrom muestra que comunidades gestionan bienes comunes con reglas propias, vigilancia y sanciones graduales (8 principios de diseño).", "I", "", "LO COMUNITARIO POR ENCIMA DEL APROVECHAMIENTO PERSONAL INDEBIDO: agenda, consultantes, información, recursos y reputación se cuidan con reglas claras y consecuencias proporcionales.", ""], ["cuidado_vida", "Cuidado de la vida", "Presente en muchas tradiciones; en el discurso latinoamericano contemporáneo, el «buen vivir» (sumak kawsay o suma qamaña, andino) y la defensa de la vida.", ["Arturo Escobar", "Enrique Dussel"], "La vida como criterio último de la ética (Dussel) y de las alternativas al desarrollo (Escobar).", "I", "«Buen vivir» es andino y ha sido usado políticamente con significados distintos; no es mesoamericano.", "Coincide con la identidad de CEMEPI (al servicio del cuidado de la vida). Se traduce en el cuidado de consultantes y de quienes cuidan.", ""], ["interdependencia", "Interdependencia", "Ontologías relacionales (Escobar), diálogo intercultural (Panikkar), comunalidad.", ["Arturo Escobar", "Raimon Panikkar"], "Nada existe por sí solo: personas, comunidades y naturaleza se co-constituyen.", "I", "", "Ver FASE 02 y 03: modelo organizacional interdependiente.", ""], ["naturaleza", "Relación con la naturaleza", "Diversas cosmovisiones mesoamericanas y andinas; López Austin documenta la cosmovisión mesoamericana; Escobar, las ontologías relacionales.", ["Alfredo López Austin", "Arturo Escobar"], "La naturaleza no como recurso sino como parte de una red de relaciones con obligaciones mutuas (varía mucho entre pueblos).", "I", "Riesgo de romantizar («el indígena ecológico»).", "Cuidado de recursos: uso responsable de materiales, energía y espacios en las sedes (CEM-020).", ""], ["patrimonio_biocultural", "Patrimonio biocultural", "Conceptualizado por Víctor M. Toledo y Narciso Barrera-Bassols (La memoria biocultural, 2008) y la etnoecología.", ["Víctor M. Toledo y N. Barrera-Bassols (ampliación)", "Arturo Escobar"], "Conocimientos, prácticas, lenguas y biodiversidad producidos juntos por pueblos a lo largo del tiempo; inseparables.", "I", "", "Respeto: CEMEPI no usa ni comercializa conocimientos tradicionales (por ejemplo, herbolaria) sin consentimiento y sin las salvaguardas de DERECHOS_CULTURALES_Y_DATOS.md.", "Ligado a la fase de «Cuerpo, salud y herbolaria»: pendiente."], ["transmision", "Transmisión intergeneracional del conocimiento", "Huehuetlatolli (nahua), tradición oral de muchos pueblos; investigación-acción participativa (Fals Borda).", ["Miguel León-Portilla", "Orlando Fals Borda"], "El conocimiento vive en la relación entre generaciones y en la práctica, no solo en textos.", "I", "", "Mentoría y supervisión: quienes tienen experiencia acompañan a quienes inician; quienes inician también enseñan (bidireccional, como en la metaobservación).", ""], ["espiritualidad", "Espiritualidad", "Pluralidad de prácticas y creencias de cada pueblo; no hay una «espiritualidad indígena» única.", ["Alfredo López Austin", "Raimon Panikkar"], "Formas de dar sentido a la vida en relación con lo sagrado, propias de cada pueblo y persona.", "I", "Corrientes de «mexicanidad» y neochamanismo comercializan prácticas atribuidas a los toltecas o mexicas sin respaldo histórico.", "CEMEPI respeta todas las creencias; no promueve ni impone prácticas espirituales, ni ceremonias, en la organización.", "Nunca preguntar ni evaluar creencias religiosas o espirituales (salvaguarda de la brújula)."], ["equilibrio", "Equilibrio", "Interpretaciones de la cosmovisión mesoamericana (fuerzas opuestas y complementarias) y del pensamiento andino.", ["Alfredo López Austin", "Miguel León-Portilla"], "Búsqueda de equilibrio entre fuerzas (frío/caliente en la medicina tradicional, entre otras) documentada etnográficamente en Mesoamérica.", "I", "Las generalizaciones filosóficas sobre «la mente mesoamericana» son discutidas.", "Analogía: equilibrio entre la atención al consultante, el cuidado de quienes cuidan y la sostenibilidad (rumbos de la brújula).", ""], ["complementariedad", "Complementariedad", "Dualidad mesoamericana (Ometéotl, según la interpretación de León-Portilla); yanantin andino.", ["Miguel León-Portilla", "Silvia Rivera Cusicanqui"], "Pares opuestos que se complementan sin anularse. La interpretación de Ometéotl como principio dual supremo es de León-Portilla y ha sido discutida.", "I", "Se discute si la «filosofía náhuatl» de León-Portilla proyecta categorías occidentales; Rivera Cusicanqui critica las lecturas armonizadoras.", "Complementariedad de funciones: psicología, administración, coordinación y dirección se necesitan entre sí.", ""], ["tonalli", "Tonalli (nombre de la app)", "Nahua del centro de México (época prehispánica y colonial); estudiado por López Austin.", ["Alfredo López Austin (Cuerpo humano e ideología, 1980)"], "En la concepción nahua, tonalli designa el calor solar, el día y su signo y una de las entidades anímicas de la persona, ligada a la cabeza, al destino y a la vitalidad.", "D", "", "La app se llama Tonalli CEMEPI (decisión de la Dirección, 2026-11-22). Se propone explicar el nombre con esta fuente académica y con respeto, sin atribuirle poderes ni usarlo en rituales.", "Explicar el origen del nombre con fuente; no ampliar su uso comercial a otros símbolos indígenas sin la revisión de derechos culturales."]], "prin": [["CEMEPI SOMOS NOSOTROS", "Proyecto colectivo construido por todas las personas que colaboran; nadie lo encarna solo."], ["LO COMUNITARIO POR ENCIMA DEL APROVECHAMIENTO PERSONAL INDEBIDO", "Consultantes, información, agenda, recursos y reputación son bienes comunes que no se usan para ventaja personal indebida."], ["NUESTRA PALABRA TAMBIÉN ES NUESTRA CONTRIBUCIÓN A LA COMUNIDAD", "Cumplir acuerdos, registrar con verdad y opinar con respeto es aportar a lo común."], ["CUIDAR LO QUE CONSTRUIMOS JUNTOS ES CUIDAR NUESTRAS PROPIAS POSIBILIDADES DE DESARROLLO", "La sostenibilidad del proyecto sostiene el desarrollo de cada persona; el compromiso es bidireccional."]], "areas": [["Colaboración", "Resultados de equipo; reconocimiento de aportaciones individuales y colectivas (trabajo colectivo, complementariedad)."], ["Respeto a los acuerdos", "Acuerdos con responsable, fecha y verificación; la palabra dada compromete (palabra)."], ["No competencia desleal", "No desviar consultantes a la práctica privada, no usar información o materiales de CEMEPI para provecho propio, no denigrar a colegas. Lo que es obligación jurídica lo define el contrato y la ley (con asesoría laboral); lo demás es criterio ético."], ["Responsabilidad colectiva", "Cuidar lo común sin diluir la responsabilidad de cada quien (responsabilidad, bien común)."], ["Autosustentabilidad", "Sostener el proyecto para que continúe su contribución social (cuidado de la vida, reciprocidad)."], ["Cuidado de los recursos", "Uso responsable de materiales, espacios y tiempo (relación con la naturaleza, bien común)."], ["Liderazgo", "Autoridad como servicio y poder obediencial: quien coordina responde a quienes coordina."], ["Formación", "Transmisión intergeneracional y bidireccional del conocimiento (huehuetlatolli como inspiración, mentoría)."], ["Supervisión", "Palabra respetuosa, metaobservación y reciprocidad (quien supervisa también aprende)."], ["Desarrollo humano", "Cuidar lo que construimos juntos es cuidar nuestras posibilidades de desarrollo."]], "salv": ["Lo comunitario NUNCA justifica trabajo no remunerado, horas fuera de jornada, renuncia de derechos laborales ni de prestaciones.", "No hay subordinación ideológica: nadie debe adherirse a estas tradiciones; se evalúan conductas profesionales, no creencias (brújula cultural §4).", "No justifica abusos de autoridad: la autoridad es servicio y rinde cuentas.", "El compromiso es bidireccional: CEMEPI cumple salario, derechos, formación, escucha y condiciones dignas; cada colaborador aporta su trabajo y su palabra.", "CEMEPI no es una comunidad indígena ni se presenta como tal; las referencias son analogías respetuosas con fuente.", "No se usan ceremonias, símbolos sagrados ni conocimientos colectivos de pueblos sin su consentimiento (DERECHOS_CULTURALES_Y_DATOS.md)."]};

/* ===== MANUALES (antes en index.html, líneas 6759–6907) ===== */
const MANUALES = {
 psicologo: { n:"Psicólogo(a)", para:"Psicólogo base (nómina) y psicólogo independiente (comisión)",
  intro:"Este instructivo explica cómo trabajar tus expedientes en la plataforma de CEMEPI, desde la primera sesión hasta la entrega de documentos. Solo ves los expedientes que tienes asignados.",
  caps:[
   {t:"Tu cuenta y tu perfil", p:[
    "Si aún no tienes cuenta, en la pantalla de entrada pulsa «Solicita tu cuenta», elige «Psicólogo base» (con contrato y sueldo) o «Psicólogo independiente» (por comisión) y llena tus datos. Tu cuenta queda pendiente hasta que la autorice tu administración de sede o la Dirección.",
    "Al entrar por primera vez, ve a «Mi perfil»: escribe tu nombre completo tal como irá en la firma y tu cédula profesional. Sube o dibuja tu firma: se coloca sobre la línea de firma de tus documentos.",
    "Si te asignaron una contraseña, cámbiala en «Mi perfil → Cambiar mi contraseña» (mínimo 10 caracteres).",
    "En «Mi perfil → Apariencia y privacidad» puedes elegir tema claro u oscuro, letra más grande y el modo privado."]},
   {t:"Tu día en Inicio", p:[
    "«Lo que te toca hoy», en Inicio, te dice lo que falta: completar tu perfil, firmar tu contrato, confirmar el reglamento o subir documentos.",
    "«Avisos» te alerta de códigos del portal por vencer, borradores sin emitir de más de 7 días, expedientes sin notas en 60 días y consultantes que cumplen 18 años. Cada aviso tiene un botón que te lleva directo.",
    "Usa el buscador de la barra superior (Ctrl K) para encontrar un expediente por iniciales, folio o fecha de nacimiento."]},
   {t:"Abrir un expediente", p:[
    "Pulsa «Nuevo expediente» en el menú.",
    "Escribe solo las iniciales del consultante con puntos (por ejemplo J.L.M.R.), su fecha de nacimiento y la fecha de la primera sesión. Si escribes el nombre completo, la app lo convierte en iniciales.",
    "Elige la sede y el terapeuta asignado y pulsa «Guardar datos». El folio lleva la clave de la sede.",
    "El nombre completo y el sexo se capturan solo en la tarjeta «Identidad del consultante · confidencial» del expediente, tomados de la Hoja administrativa. Nunca registres teléfono, correo, domicilio ni CURP: para los contactos descarga la «Hoja administrativa» en Word; se llena a mano, se resguarda aparte y no se envía por mensajería."]},
   {t:"Consentimiento informado", p:[
    "En el expediente, pestaña «Documentos», sección «Consentimiento informado», escribe las condiciones de participación (frecuencia, duración, cancelaciones y honorarios).",
    "En sesión: pulsa «Firmar en esta sesión» y entrega tu tablet o celular a la persona. Lee el texto, marca las casillas, elige quién firma y firma con el dedo.",
    "Desde casa: pulsa «Enviar al portal para firma». La persona entra al portal con su código y firma desde su celular.",
    "Si la persona es menor de edad, firma su madre, padre o representante legal y debe declarar que tiene facultades para hacerlo.",
    "Descarga el PDF del consentimiento firmado. Si la persona lo retira, pulsa «Revocar» y escribe el motivo."]},
   {t:"Notas de sesión", p:[
    "En la pestaña «Notas» elige «Nota libre» (pegas tu texto) o «Estructurada (NOM-004)» (hora, modalidad, lo que refiere, lo que observaste, intervención, respuesta, evolución, riesgo, acuerdos y plan).",
    "Escribe solo iniciales. Separa lo que la persona refiere de lo que tú observaste y de tus hipótesis.",
    "Si marcas «Se identificaron indicadores de riesgo», describe los hechos y avisa a la Dirección. La nota no sustituye las medidas de protección.",
    "Las notas no se editan. Si hubo un error, agrega una nota nueva que lo aclare."]},
   {t:"Documentos: redactar, revisar y emitir", p:[
    "Al guardar una nota aparecen las opciones para crear un documento con ella (reporte, evaluación, carta de proceso, referencia, constancia, carta a tutores, resumen de alta). También puedes ir a la pestaña «Documentos».",
    "Claude redacta el documento con tus notas y los criterios de CEMEPI. Léelo completo y corrige lo necesario: la responsabilidad es tuya.",
    "Pulsa «Revisar calidad con Claude». Atiende los hallazgos; «Aplicar sugerencia» cambia el texto por ti.",
    "Pulsa «Guardar en el expediente». Mientras sea borrador, el Word y el PDF salen con la leyenda «BORRADOR · No válido para entregar».",
    "Cuando esté listo, pulsa «Emitir documento» y pulsa otra vez para confirmar. Recibe folio propio (CEMEPI-DOC-AAAA-NNNNN) y queda bloqueado. Ahora descárgalo en Word o PDF: ese es el que se entrega.",
    "Para corregir un documento emitido: ábrelo y pulsa «Crear nueva versión», corrige el borrador y emítelo. Si ya no es válido, pulsa «Anular» y escribe el motivo."]},
   {t:"Portal del consultante", p:[
    "En «Documentos → Portal del consultante» pulsa «Generar código de acceso». El código se muestra una sola vez: anótalo y entrégalo en persona. Vence a los 180 días.",
    "Junto a un reporte o evaluación emitidos pulsa «Compartir con el consultante». Solo se comparten documentos emitidos.",
    "La persona entra a la página de consulta con su folio, fecha de nacimiento y código. Con menores de edad, verifica antes la representación legal.",
    "Puedes retirar un reporte o revocar el código cuando quieras."]},
   {t:"Expediente completo en PDF", p:[
    "En los datos del expediente pulsa «Expediente completo (PDF)», elige la finalidad y pulsa «Generar PDF».",
    "Es un documento interno y confidencial: guárdalo en un lugar seguro y no lo envíes por mensajería. La exportación queda en la bitácora.",
    "Si una autoridad solicita información, avisa a la Dirección antes de entregar nada."]},
   {t:"Mi espacio: contrato, documentación y reglamento", p:[
    "Psicólogo base: en «Mi contrato» pulsa «Comenzar mi contrato», captura tus datos y beneficiarios y guarda. La Dirección registra tu fecha de alta y salario; después firmas tú y al final firma CEMEPI. Psicólogo independiente: no tienes contrato individual de trabajo.",
    "En «Mis documentos» sube en PDF tus documentos obligatorios (identificación, CURP, acta de nacimiento, comprobante de domicilio, constancia fiscal, cédula y título). Las etiquetas «Falta» y «✓» te guían. El comprobante de domicilio debe tener menos de 3 meses.",
    "En «Reglamento» léelo y pulsa «Confirmo que lo recibí y lo leí»."]},
   {t:"Reglas de privacidad", p:[
    "Del consultante solo se registran iniciales y fecha de nacimiento.",
    "Por Signal o WhatsApp solo se comparte folio e iniciales, nunca nombre, teléfono, correo ni domicilio.",
    "Activa el modo privado (ícono del ojo) si compartes pantalla o trabajas con gente alrededor.",
    "No compartas tu contraseña. Cada acción importante queda registrada en la bitácora."]}
  ]},
 admin_sede: { n:"Administración de sede", para:"Administración de una sede",
  intro:"Este instructivo explica cómo coordinar tu sede en la plataforma: cuentas del personal, expedientes, terapeutas y documentación de los psicólogos de tu sede.",
  caps:[
   {t:"Tu cuenta y tu perfil", p:[
    "Solicita tu cuenta eligiendo «Administración de sede»; la autoriza la Dirección.",
    "En «Mi perfil» escribe tu nombre, sube tu firma y cambia tu contraseña si te asignaron una."]},
   {t:"Autorizar y administrar cuentas de tu sede", p:[
    "En «Usuarios y permisos» → «Altas y datos de cuentas», sección «Solicitudes pendientes», revisa que el nombre y la cédula correspondan a personal real de tu sede.",
    "Elige el rol y pulsa «Autorizar» (o «Rechazar»).",
    "Con «Editar cuenta» corriges nombre, cédula y teléfono, cambias rol o estado y asignas una contraseña («Generar segura»). Entrégala por un canal distinto al correo.",
    "Usa el buscador y los filtros de la tabla para encontrar a una persona."]},
   {t:"Expedientes de tu sede", p:[
    "Pulsa «Nuevo expediente»: escribe solo iniciales, fecha de nacimiento y fecha de primera sesión, y asigna al terapeuta.",
    "Descarga la «Hoja administrativa» en Word para los datos de contacto; se resguarda aparte y no se envía por mensajería.",
    "En Inicio, «Avisos» te muestra los expedientes de tu sede sin terapeuta o sin fecha de nacimiento."]},
   {t:"Terapeutas de tu sede", p:[
    "En «Terapeutas» mantén al día el directorio de tu sede: nombre completo y cédula, que se usan en la firma de los documentos."]},
   {t:"Notas y documentos clínicos", p:[
    "Puedes ver y editar las notas y documentos de los expedientes de tu sede. Hazlo solo cuando sea necesario para la atención o la coordinación, por confidencialidad.",
    "Los documentos se emiten con «Emitir documento» y quedan bloqueados; las correcciones se hacen como nueva versión."]},
   {t:"Documentación de los psicólogos", p:[
    "En «Documentación» abre a cada psicólogo de tu sede, pulsa «Ver PDF» y cotéjalo con el original.",
    "Pulsa «Verificar». Un documento verificado ya no lo puede borrar su titular.",
    "El filtro «Con documentos faltantes» te dice a quién pedirle documentos."]},
   {t:"Tu propio contrato, documentación y reglamento", p:[
    "En «Mi contrato» captura tus datos; la Dirección registra alta y salario y después firmas.",
    "Sube tus documentos en «Documentación» y confirma el «Reglamento»."]},
   {t:"Reglas de privacidad", p:[
    "Del consultante: folio, iniciales y fecha de nacimiento; el nombre completo solo en la ficha de identidad protegida. Por mensajería solo folio e iniciales. La IA nunca recibe el nombre ni las iniciales.",
    "Activa el modo privado si compartes pantalla. No compartas tu contraseña."]}
  ]},
 administrativo: { n:"Administrativo(a)", para:"Personal administrativo",
  intro:"Este instructivo explica lo que haces en la plataforma como trabajador(a) administrativo(a): tu contrato, tu documentación y el reglamento. Por confidencialidad, no tienes acceso a expedientes ni notas clínicas.",
  caps:[
   {t:"Tu cuenta y tu perfil", p:[
    "En la pantalla de entrada pulsa «Solicita tu cuenta», elige «Administrativo» y llena tus datos. Tu cuenta queda pendiente hasta que la autorice tu administración de sede o la Dirección.",
    "Al entrar, ve a «Mi perfil»: revisa tu nombre, sube o dibuja tu firma y, si te asignaron contraseña, cámbiala por una que solo tú conozcas (mínimo 10 caracteres)."]},
   {t:"Mi contrato", p:[
    "Entra a «Mi contrato» y pulsa «Comenzar mi contrato».",
    "Captura tus datos personales y tus beneficiarios y pulsa «Guardar mis datos».",
    "La Dirección registra tu fecha de alta ante el IMSS y tu salario.",
    "Cuando aparezca el aviso «Tu contrato está listo para firmar», pulsa «Firmar mi contrato». Al final firma el representante legal de CEMEPI.",
    "Puedes descargar tu contrato en Word. Si cambian tus datos, las firmas se anulan y se vuelve a firmar."]},
   {t:"Mis documentos", p:[
    "Entra a «Mis documentos», elige el tipo de documento y sube el PDF (máximo 10 MB). En cursos y diplomados escribe la descripción.",
    "Las etiquetas «Falta» y «✓» te indican qué documentos obligatorios te faltan: identificación, CURP, acta de nacimiento, comprobante de domicilio, constancia de situación fiscal y comprobante de estudios.",
    "El comprobante de domicilio debe tener menos de 3 meses; la app te avisará cuando haya que renovarlo.",
    "Si eliminas un documento, pasa a la papelera y la Dirección puede restaurarlo durante 30 días. Un documento ya verificado no lo puedes borrar."]},
   {t:"Reglamento Interior de Trabajo", p:[
    "Entra a «Reglamento», léelo (tiene índice y buscador) y pulsa «Confirmo que lo recibí y lo leí». Queda registrada la fecha y hora."]},
   {t:"Usar la app en el celular", p:[
    "Puedes instalar la app: en Android pulsa «Instalar app»; en iPhone, «Compartir → Agregar a pantalla de inicio».",
    "Si tienes dudas, entra a «Ayuda»."]},
   {t:"Reglas", p:[
    "No compartas tu contraseña.",
    "Tus documentos solo los ven tú, la Dirección y quien administra el personal."]}
  ]},
 direccion: { n:"Directivo(a)", para:"Directivos y Dirección General",
  intro:"Este instructivo resume lo que la Dirección hace en la plataforma: autorizar al personal, supervisar la atención, completar contratos, cuidar la documentación y revisar indicadores. Tienes acceso a toda la plataforma; cada acción importante queda en la bitácora.",
  caps:[
   {t:"Tu cuenta", p:[
    "Solicita tu cuenta eligiendo «Directivo»; solo la autoriza el superusuario.",
    "En «Mi perfil» completa tu nombre, tu firma y tu contraseña."]},
   {t:"Inicio: pendientes y avisos", p:[
    "Revisa cada día «Lo que te toca hoy», en Inicio: solicitudes de cuenta, contratos por completar y documentos por verificar.",
    "En «Avisos» atiende el respaldo de la documentación (más de 30 días), la papelera con plazo cumplido, los comprobantes de domicilio vencidos y los expedientes sin terapeuta o sin fecha de nacimiento."]},
   {t:"Usuarios y sedes", p:[
    "En «Usuarios y permisos» → «Altas y datos de cuentas» autoriza a administrativos, administraciones de sede y psicólogos de cualquier sede, después de verificar nombre y cédula.",
    "Con «Editar cuenta» cambias rol, sede, estado, modalidad del psicólogo (base o independiente) y asignas contraseñas.",
    "En «Sedes» das de alta o editas sedes y su clave de 3 letras para el folio."]},
   {t:"Supervisión de la atención", p:[
    "Puedes abrir cualquier expediente, sus notas y documentos. Usa el buscador (Ctrl K) para encontrarlo.",
    "Los documentos de riesgo alto requieren revisión humana especializada antes de emitirse.",
    "Las notas NOM-004 con indicadores de riesgo deben activar la valoración y las medidas de protección que correspondan.",
    "Solo la Dirección de la sede puede eliminar un expediente completo, y solo cuando su último registro tiene más de 5 años (NOM-004). Antes de ese plazo el expediente se conserva."]},
   {t:"Contratos del personal", p:[
    "En «Contratos» abre el contrato de cada persona y registra la fecha de alta ante el IMSS, el salario diario y, si cambian, los datos del empleador (RFC, razón social y registro patronal).",
    "Cuando la persona firme, el superusuario firma por CEMEPI. Cualquier cambio posterior anula las firmas.",
    "Usa los filtros por sede y estado para ver qué contratos faltan."]},
   {t:"Documentación del personal", p:[
    "En «Documentación» abre a cada persona, coteja los PDF con el original y pulsa «Verificar».",
    "Al menos una vez al mes pulsa «Descargar respaldo (ZIP)» y guárdalo en un lugar seguro de CEMEPI: los respaldos automáticos no incluyen los PDF.",
    "En la «Papelera» puedes restaurar lo que se borró por error; después de 30 días puedes eliminarlo definitivamente."]},
   {t:"Solicitudes de autoridad y exportación", p:[
    "Ante una solicitud de juzgado, fiscalía u otra autoridad: verifica autenticidad y competencia, identifica exactamente qué se pide y entrega solo lo procedente.",
    "Usa «Expediente completo (PDF)» eligiendo la finalidad «Solicitud de autoridad»; la exportación queda en la bitácora. Nunca se modifican notas para adaptarlas a una controversia."]},
   {t:"Indicadores y reglamento", p:[
    "En «Tablero» revisa por sede y periodo: expedientes, sesiones, documentos emitidos y su revisión, notas con riesgo, cumplimiento del personal y portal.",
    "En «Reglamento» puedes editar la leyenda de vigencia y los datos del empleador. Cambiar el texto requiere una nueva versión aprobada por la Comisión Mixta."]},
   {t:"Privacidad", p:[
    "Activa el modo privado al compartir pantalla.",
    "Por mensajería solo folio e iniciales. La hoja administrativa llena no se envía por mensajería."]}
  ]}
};
/* ===== P37 · Etapas de continuidad (sección «¿En qué etapa necesitamos fortalecer la continuidad?»).
   Factores tomados del prompt P37 §5 y §10. Son HIPÓTESIS DE EXPLORACIÓN, no causas comprobadas por los indicadores. ===== */
const RD_COHORTE_ETAPAS = {
  A: {t:"Etapa A · Antes de la primera sesión", c:"De la primera cita agendada a la primera sesión", f:["Confirmación de citas","Comunicación administrativa","Disponibilidad de horarios","Facilidad de acceso","Información proporcionada al consultante","Cancelaciones","Inasistencias"]},
  B: {t:"Etapa B · De la primera a la tercera sesión", c:"De la primera a la tercera sesión", f:["Experiencia de bienvenida","Comprensión del motivo de consulta","Escucha","Construcción de confianza","Claridad del encuadre","Acuerdos de continuidad","Posibilidad de solicitar retroalimentación","Barreras de asistencia"]},
  C: {t:"Etapa C · De la tercera a la quinta sesión", c:"De la tercera a la quinta sesión", f:["Calidad del contacto","Relación terapéutica","Aceptación positiva incondicional","Calidez profesional","Comprensión de expectativas","Revisión conjunta del proceso","Dificultades relacionales que puedan explorarse respetuosamente"]},
  D: {t:"Etapa D · De la quinta a la décima sesión", c:"De la quinta a la décima sesión", f:["Evolución de objetivos","Experiencia subjetiva del consultante","Continuidad de los acuerdos","Barreras contextuales","Pertinencia de las intervenciones","Participación del consultante"]},
  E: {t:"Etapa E · Después de la décima sesión", c:"De la décima a más de diez sesiones", f:["Necesidades de continuidad","Objetivos alcanzados","Cambios en las necesidades","Autonomía","Pertinencia de profundización","Posibilidad de cierre clínico acordado"]}
};
const RD_COHORTE_RECOMIENDA = {
  clinicas:["Relación terapéutica","Conexión humana","Atención genuina","Escucha profunda","Calidez","Empatía","Aceptación positiva incondicional","Reconocimiento de prejuicios","Construcción de confianza","Reparación de dificultades del vínculo","Trabajo personal del terapeuta","Supervisión profesional","Preparación académica"],
  organizacionales:["Factores administrativos: confirmación de citas, asignación y comunicación con el consultante","Factores económicos: costo y formas de pago","Factores organizacionales: horarios disponibles, sede y continuidad del mismo terapeuta"],
  frase:"Una interrupción no se atribuye automáticamente al desempeño del psicólogo: la continuidad depende también del consultante, de sus circunstancias y de condiciones administrativas, económicas y organizacionales."
};
/* ===== T-03 · Continuidad terapéutica: pautas y mensajes de ejemplo (propuesta 29/11/2026; la Dirección puede ajustarlos) =====
   Los datos entre corchetes los llena quien contacta desde la AGENDA OFICIAL: el sistema no tiene nombres ni datos de contacto. */
const CONT_PAUTAS = [
  "Solo por canales oficiales de CEMEPI: el teléfono o el WhatsApp institucional de la sede (o el institucional asignado). Nunca desde números o cuentas personales.",
  "Discreción: otra persona puede ver el mensaje o contestar la llamada. No se menciona el motivo de consulta, diagnósticos, temas de las sesiones ni la palabra «terapia»; basta con «CEMEPI» y «su cita».",
  "Si contesta otra persona, solo se dice que llaman de CEMEPI para confirmar una cita y se pide que la persona se comunique. Ningún otro dato.",
  "Si el consultante es menor de edad, el contacto es con su madre, padre o tutor, adaptando el mensaje.",
  "Máximo dos intentos, en horario de 9:00 a 20:00. Si la persona pide no ser contactada o no desea continuar, se respeta, se registra «No desea continuar» y no se insiste.",
  "Si durante el contacto aparece cualquier señal de riesgo, se avisa de inmediato al psicólogo(a) responsable o a Coordinación clínica conforme al protocolo. Administración no hace contención clínica.",
  "Sin mensajes automáticos ni masivos. Cada contacto se registra en la app con su canal."
];
const CONT_MENSAJES = [
  {t:"WhatsApp · primer contacto", quien:"Administración de la sede", canal:"whatsapp",
   txt:"Hola, [nombre]. Le saludamos de CEMEPI, sede [sede]. Notamos que su última cita fue el [fecha] y queremos saber cómo se encuentra. Si desea agendar su próxima cita, con gusto le compartimos los horarios disponibles con [nombre del psicólogo(a)]. Si prefiere hacer una pausa, también lo respetamos; solo díganos para tenerlo presente. Quedamos atentos."},
  {t:"Llamada · guion breve", quien:"Administración o psicólogo(a)", canal:"llamada",
   txt:"Buenos días (buenas tardes). ¿Hablo con [nombre]? Le llamo de CEMEPI, sede [sede]. No hemos coincidido desde su cita del [fecha] y queríamos saber cómo se encuentra. ¿Le gustaría que agendáramos su siguiente cita? [Si dice que sí: ofrecer dos opciones de horario.] [Si dice que por ahora no: «Lo entendemos. Si más adelante desea retomar, puede comunicarse a este mismo número.»] Gracias por su tiempo. [Si contesta otra persona: «Le llamo de CEMEPI para confirmar una cita. ¿Podría pedirle que se comunique con nosotros cuando le sea posible? Gracias.» Ningún otro dato.]"},
  {t:"WhatsApp · segundo y último mensaje", quien:"Psicólogo(a), desde el canal institucional", canal:"whatsapp",
   txt:"Hola, [nombre]. Soy [nombre del psicólogo(a)], de CEMEPI. Le escribo para recordarle que su espacio sigue disponible cuando usted lo decida. Si desea retomar, responda a este mensaje y buscamos un horario que le acomode. Si prefiere no continuar por ahora, también está bien; le agradecemos su confianza. Que tenga un buen día."}
];

/* ===== P59 · Revisión Tonalli (sin IA): reglas de calidad clínico-documental. FUENTE ÚNICA de las reglas (la app y las pruebas
   las leen de aquí). Solo datos. Las reglas PREGUNTAN y SEÑALAN; nunca clasifican el riesgo ni bloquean una referencia urgente.
   Fundamento y casos: diseno/EXPEDIENTES-CALIDAD-CLINICA-P59.md (§3, §11–§14). Catálogo de instrumentos: solo metadatos públicos,
   pendiente de revisión por un profesional de evaluación (decisión D-2). ===== */
const REV_TONALLI = {
  niveles: {
    seguridad:     {t:"Prioritario para la seguridad", ic:"🔴", orden:0},
    requisito:     {t:"Requisito documental",          ic:"🟠", orden:1},
    aclaracion:    {t:"Requiere aclaración",           ic:"🟡", orden:2},
    recomendacion: {t:"Recomendación clínica",         ic:"🔵", orden:3},
    redaccion:     {t:"Mejora de redacción",           ic:"✏️", orden:4},
    info:          {t:"Informativo",                   ic:"⚪", orden:5}
  },
  veredictos: {
    seguridad: "Requiere valoración clínica prioritaria",
    requisito: "Requiere correcciones documentales",
    aclaracion: "Requiere aclaraciones",
    ninguno: "Sin observaciones del revisor automático. Falta tu revisión profesional final."
  },
  instrumentos: [
    {id:"ASRS-v1.1", re:"\\bASRS(-?v?1\\.1)?\\b", largo:"Autoinforme de TDAH en Adultos|Adult ADHD Self-Report", nombre:"Escala de Autoinforme del TDAH en Adultos, versión 1.1 (ASRS-v1.1, Organización Mundial de la Salud)", edadMin:18, autoinforme:true, tamizaje:true,
      nota:"Fue desarrollada para adultos de 18 años o más (Kessler y colaboradores, 2005). No hay versión oficial para adolescentes ni para que otra persona responda."},
    {id:"SNAP-IV", re:"\\bSNAP-?IV\\b", largo:"Swanson", nombre:"Escala SNAP-IV de Swanson, Nolan y Pelham", edadMin:6, edadMax:18, tamizaje:true,
      nota:"Diseñada para niñas, niños y adolescentes de 6 a 18 años; la responden madre, padre o docentes."},
    {id:"BDI-II", re:"\\bBDI(-?II)?\\b", largo:"Beck", nombre:"Inventario de Depresión de Beck, segunda edición (BDI-II)", edadMin:13, autoinforme:true, tamizaje:true,
      nota:"Diseñado para personas de 13 a 80 años."},
    {id:"BAI", re:"\\bBAI\\b", largo:"Beck", nombre:"Inventario de Ansiedad de Beck (BAI)", edadMin:17, autoinforme:true, tamizaje:true,
      nota:"Diseñado para personas de 17 a 80 años."},
    {id:"PCL-5", re:"\\bPCL-?5\\b", largo:"Lista de verificación|PTSD Checklist", nombre:"Lista de verificación del trastorno de estrés postraumático para el DSM-5 (PCL-5)", edadMin:18, autoinforme:true, tamizaje:true,
      nota:"Pensada para personas adultas; la versión en español no tiene validación oficial."},
    {id:"HTP", re:"\\bHTP\\b|casa[- ]árbol[- ]persona", largo:"Casa-Árbol-Persona|Casa, Árbol, Persona", nombre:"Técnica proyectiva Casa-Árbol-Persona (HTP)", proyectiva:true,
      nota:"Las técnicas proyectivas de dibujo no sustentan por sí solas conclusiones diagnósticas (Lilienfeld, Wood y Garb, 2000)."},
    {id:"VAK", re:"\\bVAK\\b|estilos? de aprendizaje", largo:"visual, auditivo|visual-auditivo", nombre:"Cuestionario de estilos de aprendizaje visual, auditivo y kinestésico (VAK)", noClinico:true,
      nota:"No es un instrumento clínico y la idea de enseñar según el «estilo» no tiene respaldo empírico (Pashler y colaboradores, 2008)."}
  ],
  clasificaciones: {
    "DSM-5-TR": "Manual diagnóstico y estadístico de los trastornos mentales, quinta edición, texto revisado",
    "DSM-5": "Manual diagnóstico y estadístico de los trastornos mentales, quinta edición",
    "CIE-11": "Clasificación Internacional de Enfermedades, undécima revisión",
    "CIE-10": "Clasificación Internacional de Enfermedades, décima revisión"
  },
  abreviaturas: {"Ej.":"por ejemplo", "p. ej.":"por ejemplo", "aprox.":"aproximadamente", "CDMX":"Ciudad de México",
    "Edo. Méx.":"Estado de México", "Edomex":"Estado de México", "TDAH":"trastorno por déficit de atención e hiperactividad", "TEPT":"trastorno de estrés postraumático", "Tx":"tratamiento", "Dx":"diagnóstico"},
  siglasInternas: ["PSI","ATI","TZML"],
  siglasPermitidas: ["CEMEPI","PRESENTE","NOM","SSA","DIF","IMSS","ISSSTE","UNAM","OMS","COFEPRIS","COPRISEM","AGEPSA","PDF","DSM","CIE","II","III","IV","VI","VII","VIII","IX","XI","XII","S.C","SC","A.C"],
  riesgoSuicida: "suicid|autolesi|quitarse la vida|hacerse daño|deseos? de morir|ideación de muerte|sobredosis",
  violencia: "violencia|abuso sexual|maltrato|agresión sexual|tocamientos|golpes?\\b",
  medico: ["apnea","hipertrofia","epilepsia","convulsion","diabetes","hipotiroid","hipertiroid","asma","migraña","traumatismo craneo","cirugía","hospitaliz","cardiopat"],
  medicamento: "medicamento|fármaco|farmacológic|metilfenidato|atomoxetina|sertralina|fluoxetina|escitalopram|risperidona|aripiprazol|clonazepam|\\d+\\s?mg\\b",
  prescribe: "(recomienda|sugiere|indica|conviene)[^.]{0,40}(iniciar|suspender|aumentar|disminuir|tomar|ajustar|cambiar)[^.]{0,50}(medicamento|fármaco|dosis|tratamiento farmacológico)",
  emPredeterminado: ["orientad[oa] en (las )?tres esferas","orientad[oa] en tiempo, espacio y persona","juicio conservado","sin alteraciones (sensoperceptivas|perceptivas)","pensamiento lógico y coherente"],
  estigma: [
    {re:"\\bes (un |una )?(manipulador|manipuladora|mentiros[oa]|problemátic[oa]|flojo|floja|berrinchud[oa])\\b", por:"Etiqueta a la persona. Describe la conducta observada o referida y su contexto, sin atribuir intenciones no exploradas."},
    {re:"\\b(loc[oa]|demente|trastornad[oa])\\b", por:"Es un término estigmatizante. Describe la experiencia o la conducta."},
    {re:"\\bdisfuncional\\b", por:"Es un término impreciso. Precisa qué ocurre y quién lo refiere."},
    {re:"\\b(sin duda|evidentemente|claramente|definitivamente) (presenta|tiene|padece|es)\\b", por:"Es una conclusión absoluta. Indica la fuente y el grado de certeza."}
  ],
  terceros: {
    rel: "la madre|el padre|la mamá|el papá|el padrastro|la madrastra|la tutora|el tutor|la abuela|el abuelo|la pareja|el hermano|la hermana|la tía|el tío",
    dx: "(presenta|tiene|padece|sufre) (un |una )?(trastorno|psicopatía|narcisismo|esquizofrenia|bipolaridad)",
    viol: "(ejerce|ejerció|ejercía) (violencia|maltrato|abuso)",
    fuente: "refier|relat|report|mencion|según|describ|identific|expres"
  },
  apoyo: "apoyo|protector|acompaña|contención|red de apoyo",
  tension: "conflict|tensión|violencia|discusi|distante|rechazo|agresi|maltrato",
  /* Secciones que el revisor busca por título, por tipo de documento (estructura de 15 secciones del P59 §24) */
  secciones: {
    referencia_psiquiatria: [
      {k:"examen mental|estado mental|observaci", t:"Examen mental y observación clínica", nivel:"requisito", por:"Quien recibe la referencia necesita saber qué se observó directamente y qué no se exploró. Si no se exploró, dilo así; no escribas resultados normales que no se exploraron."},
      {k:"riesgo", t:"Valoración de riesgo", nivel:"requisito", soloConRiesgo:true, por:"El documento menciona riesgo suicida o autolesiones: separa los antecedentes de la situación actual explorada."},
      {k:"medidas|acciones", t:"Medidas adoptadas", nivel:"recomendacion", por:"Registra qué se hizo: orientación, plan de seguridad, contacto con apoyos o derivación."},
      {k:"impacto|funcion", t:"Impacto funcional", nivel:"recomendacion", por:"Cómo afecta la situación a la escuela, el trabajo, el descanso o las relaciones."},
      {k:"limitaci", t:"Limitaciones de la información", nivel:"recomendacion", por:"Indica lo que no se exploró o no se corroboró, para que quien recibe no lo dé por hecho."},
      {k:"solicitud|se solicita", t:"Solicitud concreta al especialista", nivel:"requisito", por:"Formula qué se pide al especialista: valoración, diagnóstico diferencial, necesidad de tratamiento farmacológico o medidas de seguridad."}
    ]
  },
  destMedico: ["referencia_psiquiatria"],
  urgencias: {
    emergencia: "911",
    linea: "Línea de la Vida 800 911 2000",
    lineaNota: "orientación gratuita las 24 horas, de la CONASAMA; no sustituye a los servicios de emergencia",
    noUrgencias: "CEMEPI ofrece atención ambulatoria: no es un servicio de urgencias."
  }
};

/* P59 F2b · Firma de los documentos clínicos (decisión del Director, 03/12/2026): «Lic. Psicología» solo cuando el terapeuta
   tiene cédula profesional registrada (la registran la Dirección o RR. HH. en el directorio o en la cuenta). Sin cédula, la
   firma no lleva rótulo profesional y la Revisión Tonalli lo marca. Nunca se firma con los datos de quien usa la app. */
const FIRMA_PROF = { denominacion: "Lic. Psicología" };
/* P122: grados de la segunda cédula; la principal siempre es la de licenciatura */
const CED_GRADOS = { especialidad: "Especialidad", maestria: "Maestría", doctorado: "Doctorado" };

/* ===== P65 · IMPULSO CEMEPI: banco de mensajes (solo datos; diseño en diseno/IMPULSO-CEMEPI-P65.md) =====
   Formato: [id, categoría, niveles ("*" o "a-b"), contexto ("" o etiqueta), título, cuerpo].
   Variables que la app calcula con datos reales: {h} horas de esta semana, {pct} porcentaje, {obj} «tu meta semanal» o «tu referencia
   semanal», {objc} «meta» o «referencia», {faltan} horas para el siguiente nivel, {sig} nombre del siguiente nivel, {umbral} % del siguiente
   nivel, {delta} puntos ganados, {dh} horas ganadas, {mejor} mejor semana cerrada, {ant} semana cerrada anterior, {prom} promedio personal.
   Si una variable no tiene dato, el mensaje no se usa. Nunca comparan con otras personas ni prometen efectos químicos o garantizados. */
const IMPULSO_NIVELES = [null,
  {n:1, nombre:"Activación", de:0, a:20},
  {n:2, nombre:"Construcción", de:20, a:40},
  {n:3, nombre:"Impulso", de:40, a:50},
  {n:4, nombre:"Proximidad al logro", de:50, a:60},
  {n:5, nombre:"Reconocimiento especial", de:60, a:75},
  {n:6, nombre:"Consolidación", de:75, a:90},
  {n:7, nombre:"Excelencia operativa", de:90, a:100},
  {n:8, nombre:"Meta alcanzada", de:100, a:null}];
const IMPULSO_BOTON = {
  1:["🌱 ¡DESCUBRE TU POTENCIAL!","🚀 ¡TU SIGUIENTE LOGRO COMIENZA HOY!","✨ ¡DESCUBRE TU PROGRESO!","🌱 ¡MIRA DÓNDE EMPIEZA TU AVANCE!"],
  2:["⚡ ¡ESTÁS AVANZANDO!","🔥 ¡MIRA LO QUE ESTÁS LOGRANDO!","💪 ¡MIRA LO QUE YA CONSEGUISTE!","✨ ¡DESCUBRE TU PROGRESO!"],
  3:["⚡ ¡ESTÁS CONSTRUYENDO ALGO IMPORTANTE!","🎯 ¡CADA VEZ MÁS CERCA!","🔥 ¡MIRA LO QUE ESTÁS LOGRANDO!","👏 ¡RECONOCE TU ESFUERZO!"],
  4:["🚀 ¡TU SIGUIENTE NIVEL TE ESPERA!","🎯 ¡CADA VEZ MÁS CERCA!","🔥 ¡DESCUBRE CUÁNTO TE FALTA!","⚡ ¡ESTÁS A UN PASO!"],
  5:["🎉 ¡TU CONTRIBUCIÓN CUENTA!","🌱 ¡MIRA LO QUE ESTÁS LOGRANDO!","🏆 ¡ESTÁS HACIENDO HISTORIA EN TU PROPIO CAMINO!","👏 ¡RECONOCE TU ESFUERZO!"],
  6:["🏆 ¡ESTÁS CONSTRUYENDO UNA GRAN SEMANA!","💪 ¡SUPERA TU PROPIA MARCA!","🔥 ¡MIRA TODO LO QUE HAS CONSEGUIDO!","✨ ¡DESCUBRE TU PROGRESO!"],
  7:["🥇 ¡ESTÁS MUY CERCA DE {OBJ}!","✨ ¡TU CONSTANCIA MERECE SER RECONOCIDA!","🎯 ¡CADA VEZ MÁS CERCA!","🚀 ¡TU SIGUIENTE NIVEL TE ESPERA!"],
  8:["🏆 ¡LO CONSEGUISTE!","👏 ¡FELICIDADES POR TU LOGRO!","❤️ ¡GRACIAS POR TU CONTRIBUCIÓN!","🌿 ¡MIRA LO QUE CONSTRUISTE!"],
  marca:["🏆 ¡NUEVA MARCA PERSONAL!"], baja:["🌿 ¡MIRA TU SEMANA CON CALMA!","🌱 ¡DESCUBRE TUS POSIBILIDADES!"], sin:["🌱 ¡DESCUBRE TU POTENCIAL!"]};
const IMPULSO_BANCO = [
  /* —— Encabezado por nivel (niv) —— */
  ["n1a","niv","1","","🌱 TODO GRAN AVANCE COMIENZA CON UN PEQUEÑO PASO.","Cada cita realizada representa una nueva oportunidad para construir tu propio crecimiento."],
  ["n1b","niv","1","","🚀 TU SIGUIENTE LOGRO COMIENZA HOY.","No necesitas alcanzar toda {obj} de una sola vez. Concéntrate en tu siguiente avance."],
  ["n1c","niv","1","inicio","☀️ UNA SEMANA NUEVA, UNA PÁGINA EN BLANCO.","Llevas {h} h esta semana. Lo que construyas a partir de aquí cuenta desde la primera sesión."],
  ["n1d","niv","1","","🌱 EL PRIMER TRAMO TAMBIÉN ES CAMINO.","Con {faltan} h más llegas a {sig}. Un paso concreto vale más que una meta lejana."],
  ["n1e","niv","1","cierre","🌙 CADA SEMANA ENSEÑA ALGO.","Esta semana llevas {h} h. Lo que observes de ella te ayuda a planear la siguiente con más claridad."],
  ["n2a","niv","2","","🔥 ¡YA ESTÁS CONSTRUYENDO TU PROPIO IMPULSO!","Cada avance demuestra que existen nuevas posibilidades para mejorar tus resultados."],
  ["n2b","niv","2","","💪 ¡MIRA LO QUE YA HAS CONSEGUIDO!","Tu progreso merece ser reconocido. Llevas {h} h: continúa construyendo sobre lo que has logrado."],
  ["n2c","niv","2","","⚡ TU AVANCE YA TIENE FORMA.","Vas en {pct} % de {obj}. Con {faltan} h más llegas a {sig}."],
  ["n2d","niv","2","mitad","🌿 LA SEMANA AÚN TIENE ESPACIO.","A mitad de semana llevas {h} h. Lo que ya hiciste es la base de lo que sigue."],
  ["n2e","niv","2","","✨ CONSTRUIR TAMBIÉN ES AVANZAR.","{h} h realizadas son {h} encuentros que sí ocurrieron. Eso ya es contribución."],
  ["n3a","niv","3","","⚡ ¡ESTÁS CONSTRUYENDO ALGO IMPORTANTE!","Tus avances comienzan a reflejarse en tus resultados: {pct} % de {obj}."],
  ["n3b","niv","3","","🎯 ¡ESTÁS CADA VEZ MÁS CERCA!","Descubre cuánto necesitas para tu siguiente nivel: {faltan} h para llegar a {sig}."],
  ["n3c","niv","3","","🔥 YA CRUZASTE EL 40 %.","Pasaste del rojo al naranja con {h} h. Ese cambio es tuyo."],
  ["n3d","niv","3","mitad","💪 TU SEMANA VA TOMANDO RITMO.","A mitad de semana ya estás en {pct} %. Cada sesión realizada suma a tu propio camino."],
  ["n3e","niv","3","","🌿 TU ESFUERZO SE ESTÁ VIENDO.","{h} h esta semana. La constancia de hoy es la competencia de mañana."],
  ["n4a","niv","4","","🚀 ¡TU SIGUIENTE LOGRO ESTÁ CADA VEZ MÁS CERCA!","Has recorrido una parte importante del camino. Te faltan {faltan} h para superar el 60 %."],
  ["n4b","niv","4","","🔥 ¡ESTÁS A PUNTO DE DESCUBRIR TU SIGUIENTE NIVEL!","Con {faltan} h de sesiones realizadas superas el 60 % y llegas a {sig}."],
  ["n4c","niv","4","","🎯 EL VERDE ESTÁ A {faltan} H.","Vas en {pct} %. Lo que ya construiste te dejó muy cerca."],
  ["n4d","niv","4","cierre","🌙 CIERRE DE SEMANA CON BUEN AVANCE.","Llegaste a {pct} %. Si se da con naturalidad, {faltan} h te separan del siguiente nivel; si no, esta semana ya fue valiosa."],
  ["n4e","niv","4","","⚡ MÁS DE LA MITAD DEL CAMINO.","Superaste el 50 % de {obj}. Reconoce lo que ya estás construyendo."],
  ["n5a","niv","5","","🎉 ¡FELICIDADES! TU CONTRIBUCIÓN CUENTA…","Superaste el 60 % de {obj}: {pct} %. Si tu mes cierra arriba del 60 %, podrás pedir tu Reconocimiento Tonalli."],
  ["n5b","niv","5","","🌱 ¡ESTÁS EN VERDE!","{h} h esta semana. Reconocemos tu constancia y tu contribución al crecimiento de nuestro proyecto."],
  ["n5c","niv","5","","🏆 ¡ESTÁS HACIENDO HISTORIA EN TU PROPIO CAMINO!","Pasaste el 60 %. Con {faltan} h más llegas a {sig}."],
  ["n5d","niv","5","","✨ TU SEMANA YA ES UN LOGRO.","Vas en {pct} %. El Reconocimiento Tonalli del mes se pide cuando el mes cierra arriba del 60 %; no tiene valor económico: es la gratitud de la comunidad CEMEPI."],
  ["n5e","niv","5","mitad","🔥 VERDE A MITAD DE SEMANA.","Ya estás en {pct} %. Disfruta este avance sin perder tu equilibrio."],
  ["n6a","niv","6","","🏆 ¡ESTÁS CONSTRUYENDO UNA GRAN SEMANA!","Reconoce el esfuerzo, la constancia y las acciones que te han permitido llegar hasta aquí: {pct} %."],
  ["n6b","niv","6","","🔥 ¡MIRA TODO LO QUE HAS CONSEGUIDO!","Estás acercándote a {obj}: te faltan {faltan} h para {sig}."],
  ["n6c","niv","6","","💪 TRES CUARTAS PARTES DEL CAMINO.","Superaste el 75 % con {h} h. Tu trabajo se nota."],
  ["n6d","niv","6","","🌿 CONSOLIDAR ES SOSTENER.","Vas en {pct} %. Sostener este ritmo con descanso suficiente también es parte de tu logro."],
  ["n6e","niv","6","cierre","🌙 UNA SEMANA PARA RECORDAR.","Cierras la semana en {pct} %. Llévate lo que funcionó."],
  ["n7a","niv","7","","🥇 ¡ESTÁS MUY CERCA DE {OBJ}!","Has construido un avance significativo durante esta semana. Te faltan {faltan} h."],
  ["n7b","niv","7","","✨ ¡TU CONSTANCIA MERECE SER RECONOCIDA!","Vas en {pct} % de {obj}. Lo que falta son {faltan} h."],
  ["n7c","niv","7","","🎯 EL ÚLTIMO TRAMO.","Más del 90 % con {h} h. Si se da dentro de tu horario, estás a {faltan} h; si no, esta semana ya es sobresaliente."],
  ["n7d","niv","7","","🔥 EXCELENCIA OPERATIVA.","Tu semana está en {pct} %. Tu dedicación sostiene parte de lo que CEMEPI puede ofrecer."],
  ["n7e","niv","7","cierre","🌙 CERCA DE COMPLETAR TU SEMANA.","Llegaste a {pct} %. Descansa: lo construido ya es muy valioso."],
  ["n8a","niv","8","","🏆 ¡LO CONSEGUISTE!","Has alcanzado {obj} de rendimiento operativo: {pct} %."],
  ["n8b","niv","8","","👏 ¡FELICIDADES POR TU LOGRO!","Reconocemos tu contribución al proyecto CEMEPI. ❤️ Gracias por formar parte de lo que estamos construyendo juntos."],
  ["n8c","niv","8","","🌟 {OBJC} ALCANZADA.","{h} h esta semana. Ahora lo importante es sostenerlo con equilibrio y descanso."],
  ["n8d","niv","8","","❤️ GRACIAS POR TU CONSTANCIA.","Llegaste al 100 %. No hace falta ir más allá de tu jornada: cuidarte también es cuidar tu trabajo."],
  ["n8e","niv","8","cierre","🌙 SEMANA COMPLETA.","Cierras con {pct} %. Que tu descanso sea tan pleno como tu trabajo."],
  /* —— Reconocimiento (rec) —— */
  ["r01","rec","*","","👏 TU ESFUERZO SE VE.","{h} h de sesiones realizadas esta semana. Cada una fue un encuentro real con alguien que confió en ti."],
  ["r02","rec","*","","✨ LO QUE HACES IMPORTA.","Tus {h} h de esta semana son trabajo profesional cuidadoso, y lo reconocemos."],
  ["r03","rec","2-8","","👏 RECONOCE TU ESFUERZO.","Llegar a {pct} % implicó presencia, puntualidad y escucha. Date un momento para notarlo."],
  ["r04","rec","*","","🌿 GRACIAS POR ESTAR.","Detrás de cada hora hay una persona acompañada. Eso tiene valor más allá de la cifra."],
  ["r05","rec","3-8","","🙌 TU CONSTANCIA SE NOTA.","Has sostenido un buen ritmo: {pct} % esta semana."],
  ["r06","rec","*","","❤️ TU TRABAJO TIENE SENTIDO.","Cada sesión realizada es un espacio de cuidado que tú hiciste posible."],
  ["r07","rec","1-4","","🌱 LO QUE LLEVAS CUENTA.","{h} h no son poco: son el punto de partida de lo que sigue."],
  ["r08","rec","5-8","","🏅 UN AVANCE QUE MERECE CELEBRARSE.","Estás en verde. Tu dedicación de esta semana es visible."],
  ["r09","rec","*","sube","📈 SE NOTA TU AVANCE.","Tu última semana cerrada superó a la anterior. Ese cambio es tuyo."],
  ["r10","rec","*","","👏 TU PRESENCIA SOSTIENE PROCESOS.","Cada sesión realizada da continuidad a un proceso terapéutico."],
  ["r11","rec","*","","✨ TU TRABAJO NO SE MIDE SOLO EN HORAS.","Este indicador cuenta sesiones; tu calidad profesional, tu escucha y tu ética valen por sí mismas."],
  ["r12","rec","6-8","","🏆 UN RITMO SOBRESALIENTE.","{pct} % de {obj}. Reconocemos lo que esto implica."],
  /* —— Orgullo personal (org) —— */
  ["o01","org","3-8","","🔥 PUEDES SENTIR ORGULLO.","Llegaste a {pct} % con tu propio trabajo. Ese logro es tuyo."],
  ["o02","org","*","","💪 LO CONSTRUISTE TÚ.","Cada una de tus {h} h es resultado de tus decisiones y tu compromiso."],
  ["o03","org","5-8","","🏆 ESTA SEMANA HABLA BIEN DE TI.","Superaste el 60 %. Tómate un momento para reconocerlo."],
  ["o04","org","*","","🌟 TU FORMA DE TRABAJAR DEJA HUELLA.","Las personas que acompañas se llevan algo de tu cuidado profesional."],
  ["o05","org","4-8","","🔥 YA ESTÁS DONDE MUCHAS SEMANAS QUISIERON ESTAR.","{pct} % de {obj}. Este avance es un orgullo legítimo."],
  ["o06","org","*","marca","🏆 TU MEJOR SEMANA HASTA AHORA.","Superaste tu marca anterior. Ese crecimiento te pertenece."],
  ["o07","org","2-8","","💪 MIRA HASTA DÓNDE LLEGASTE.","De 0 a {h} h en esta semana. Cada hora fue un paso real."],
  ["o08","org","*","","✨ EL ORGULLO SANO TAMBIÉN MOTIVA.","Reconocer lo que haces bien te ayuda a sostenerlo."],
  ["o09","org","6-8","","🥇 TU COMPETENCIA SE NOTA.","Mantener {pct} % habla de organización y oficio."],
  ["o10","org","*","","🌿 TU ESFUERZO ES TUYO.","No necesitas compararte con nadie: tu avance se mide contigo."],
  ["o11","org","3-8","sube","📈 MEJORASTE TU PROPIO RESULTADO.","Tu última semana cerrada superó a la anterior. Ese crecimiento lo construiste tú."],
  ["o12","org","5-8","","🎉 ESTÁS DONDE QUERÍAS LLEGAR.","Superar el 60 % es un logro que vale la pena celebrar."],
  /* —— Autoeficacia (aut) —— */
  ["a01","aut","*","","💡 TIENES CON QUÉ.","Ya lograste {h} h esta semana: la evidencia de tu capacidad está en tus propios datos."],
  ["a02","aut","1-4","","🎯 UN OBJETIVO A TU ALCANCE.","Tu siguiente nivel está a {faltan} h. Es una meta concreta y posible."],
  ["a03","aut","*","","🧭 SABES CÓMO HACERLO.","Las semanas en que avanzaste te enseñaron qué funciona. Úsalo a tu favor."],
  ["a04","aut","1-3","","🌱 PASO A PASO TAMBIÉN SE LLEGA.","No necesitas resolver toda la semana hoy. Solo la siguiente sesión."],
  ["a05","aut","*","","💪 TU EXPERIENCIA ES TU RECURSO.","Cada proceso que sostienes fortalece tu oficio y tu confianza."],
  ["a06","aut","2-7","","🎯 YA LO HICISTE ANTES.","Tu mejor semana cerrada fue de {mejor} %. Sabes que puedes acercarte a ella."],
  ["a07","aut","*","","⚡ PEQUEÑAS ACCIONES, GRANDES DIFERENCIAS.","Revisar tu agenda o retomar un seguimiento pendiente puede abrir nuevas posibilidades."],
  ["a08","aut","3-7","","🔥 ESTÁS DEMOSTRANDO TU CAPACIDAD.","{pct} % esta semana es prueba de lo que puedes construir."],
  ["a09","aut","1-4","","🌿 LO QUE DEPENDE DE TI.","Concéntrate en lo que está en tus manos; lo demás también influye y no es culpa tuya."],
  ["a10","aut","*","","🎯 UNA DECISIÓN A LA VEZ.","Elegir con claridad tu siguiente paso ya es avanzar."],
  ["a11","aut","4-7","","🚀 ESTÁS EN CONDICIONES DE LOGRARLO.","Con {faltan} h llegas a {sig}. Está a tu alcance."],
  ["a12","aut","*","","💡 TU CRITERIO CLÍNICO VA PRIMERO.","Mejorar tu rendimiento nunca exige sacrificar la pertinencia de un proceso."],
  /* —— Superación (sup) —— */
  ["s01","sup","*","","💪 SUPERA TU PROPIA MARCA.","Tu mejor semana cerrada fue de {mejor} %. Tu único punto de comparación eres tú."],
  ["s02","sup","*","sube","🚀 ¡ESTÁS SUPERANDO TUS PROPIOS RESULTADOS!","Tu última semana cerrada superó a la anterior."],
  ["s03","sup","2-7","","🔥 TU SIGUIENTE NIVEL TE ESPERA.","{sig} está a {faltan} h."],
  ["s04","sup","*","","📈 CRECER ES COMPARARTE CONTIGO.","Tu promedio de las últimas semanas cerradas es {prom} %. Cada semana es una oportunidad de moverlo."],
  ["s05","sup","*","marca","🏆 ROMPISTE TU PROPIO RÉCORD.","Tu última semana cerrada es tu mejor marca personal."],
  ["s06","sup","3-7","","⚡ UN NIVEL MÁS ES POSIBLE.","Vas en {pct} %. El siguiente escalón está a {faltan} h."],
  ["s07","sup","*","","🌱 SUPERARSE NO ES EXIGIRSE DE MÁS.","Es aprender de cada semana y cuidar tu equilibrio."],
  ["s08","sup","5-7","","🚀 YA ESTÁS ARRIBA DEL 60 %.","Lo siguiente es {sig}, a {faltan} h, siempre dentro de tu horario."],
  ["s09","sup","*","","💪 TU MEJOR VERSIÓN NO COMPITE.","No hay rankings: solo tu propio camino."],
  ["s10","sup","2-6","","🎯 ACÉRCATE A TU MEJOR MARCA.","Tu mejor semana cerrada: {mejor} %. Esta semana vas en {pct} %."],
  ["s11","sup","*","constancia","✨ ¡TU CONSTANCIA ESTÁ DANDO FRUTOS!","Tu promedio reciente es mejor que el de las semanas anteriores."],
  ["s12","sup","*","","🔥 CADA SEMANA ES UNA NUEVA OPORTUNIDAD.","Lo que aprendiste en las anteriores es tu ventaja."],
  /* —— Progreso (pro) —— */
  ["p01","pro","*","","📈 ESTÁS AVANZANDO.","{h} h esta semana, {pct} % de {obj}."],
  ["p02","pro","1-4","","🌱 CADA HORA SUMA.","Una sesión realizada más es una hora más hacia {sig}."],
  ["p03","pro","*","sube","🚀 TU RENDIMIENTO CONTINÚA CRECIENDO.","Tu última semana cerrada superó a la anterior."],
  ["p04","pro","*","","✨ TU PROGRESO EN CIFRAS.","Esta semana: {pct} %. Semana anterior cerrada: {ant} %."],
  ["p05","pro","2-7","","🎯 TU BARRA SE ESTÁ LLENANDO.","Estás en {pct} %; el siguiente nivel empieza en {umbral} %."],
  ["p06","pro","*","","🌿 EL PROGRESO TAMBIÉN ES PROCESO.","No todas las semanas son iguales, y eso es parte del camino."],
  ["p07","pro","1-3","","🌱 YA EMPEZASTE.","{h} h esta semana. Lo difícil suele ser el primer tramo."],
  ["p08","pro","*","","📊 TU HISTORIA RECIENTE.","Tu promedio de las últimas semanas cerradas es {prom} %."],
  ["p09","pro","3-7","","🔥 EL AVANCE SE ACUMULA.","Cada sesión de esta semana te acercó a {sig}."],
  ["p10","pro","*","","⚡ PEQUEÑOS AVANCES, GRANDES RESULTADOS.","El progreso sostenido pesa más que una semana aislada."],
  ["p11","pro","4-7","","🚀 YA CASI.","Te faltan {faltan} h para {sig}."],
  ["p12","pro","*","","✨ TU AVANCE ES REAL.","Estas cifras vienen de tus sesiones realizadas, registradas en EODIN."],
  /* —— Curiosidad (cur) —— */
  ["c01","cur","*","","🔍 ¿QUÉ HIZO DIFERENTE TU MEJOR SEMANA?","Tu mejor semana cerrada fue de {mejor} %. Explorar qué funcionó puede darte ideas."],
  ["c02","cur","1-4","","🌱 DESCUBRE TU POTENCIAL.","Abre tu detalle y mira cuánto falta para {sig}."],
  ["c03","cur","*","","✨ DESCUBRE TU PROGRESO.","Compara esta semana con tus semanas anteriores en el detalle."],
  ["c04","cur","*","","🔍 TU SEMANA EN DATOS.","Sesiones, cancelaciones e inasistencias: todo está en tu detalle para que lo leas a tu modo."],
  ["c05","cur","2-6","","🎯 ¿CUÁL ES TU SIGUIENTE NIVEL?","{sig} empieza en {umbral} %."],
  ["c06","cur","*","","💡 ¿QUÉ PUEDE ABRIR ESPACIO?","A veces una cita cancelada puede reagendarse si el consultante lo desea."],
  ["c07","cur","*","","🌿 OBSERVA SIN JUZGARTE.","Mira tus semanas como información, no como calificación."],
  ["c08","cur","3-7","","🔍 ¿Y SI ESTA SEMANA FUERA TU MEJOR MARCA?","Tu mejor semana cerrada: {mejor} %. Hoy vas en {pct} %."],
  /* —— Anticipación (ant) —— */
  ["t01","ant","4","","🚀 EL VERDE TE ESPERA.","Te faltan {faltan} h para superar el 60 %."],
  ["t02","ant","3-7","","🎯 TU SIGUIENTE LOGRO ESTÁ CERCA.","{sig} está a {faltan} h."],
  ["t03","ant","4-5","","🎉 UN RECONOCIMIENTO TE ESPERA.","Si tu mes cierra arriba del 60 %, podrás pedir tu Reconocimiento Tonalli."],
  ["t04","ant","6-7","","🥇 {OBJ} ESTÁ A LA VISTA.","Te faltan {faltan} h."],
  ["t05","ant","*","inicio","☀️ TODA LA SEMANA POR DELANTE.","Lo que construyas desde hoy contará."],
  ["t06","ant","2-4","","⚡ IMAGINA TU SEMANA EN NARANJA.","El naranja empieza en 40 %. Vas en {pct} %."],
  ["t07","ant","*","mitad","🌿 AÚN HAY SEMANA.","Estás a la mitad: todavía hay espacio para lo que tenías planeado."],
  ["t08","ant","5-7","","🔥 LO QUE SIGUE ES {SIG}.","A {faltan} h, dentro de tu horario autorizado."],
  ["t09","ant","1-3","","🌱 TU PRÓXIMO PASO YA TIENE NOMBRE.","{sig}: {faltan} h de distancia."],
  ["t10","ant","*","cierre","🌙 LA SIGUIENTE SEMANA TAMBIÉN TE ESPERA.","Lo que no se dio esta semana puede darse en la próxima."],
  /* —— Constancia (con) —— */
  ["k01","con","*","constancia","✨ TU CONSTANCIA ESTÁ DANDO FRUTOS.","Tu promedio de las últimas cuatro semanas cerradas supera al de las cuatro anteriores."],
  ["k02","con","*","","🌿 LA CONSTANCIA SE CONSTRUYE.","Semana a semana, tu trabajo va formando un camino."],
  ["k03","con","3-8","","💪 SOSTENER ES UN LOGRO.","Mantener {pct} % requiere organización y compromiso."],
  ["k04","con","*","estable","📊 UN RITMO ESTABLE.","Tu semana está cerca de tu promedio ({prom} %). La estabilidad también es valiosa."],
  ["k05","con","*","","🌱 LO QUE SE REPITE, SE FORTALECE.","Las buenas prácticas de tus semanas sólidas pueden volverse hábito."],
  ["k06","con","5-8","","🏆 VERDE OTRA VEZ.","Cada semana arriba del 60 % confirma tu forma de trabajar."],
  ["k07","con","*","","🙌 TU CONSTANCIA MERECE SER RECONOCIDA.","Presentarte semana tras semana sostiene procesos y vínculos terapéuticos."],
  ["k08","con","*","","🌿 PASO FIRME, NO APRESURADO.","La constancia sostenible vale más que un esfuerzo que agota."],
  ["k09","con","2-6","","💡 TU RUTINA ES TU ALIADA.","Planear tu semana con anticipación ayuda a sostener tu ritmo."],
  ["k10","con","*","sube","📈 VAS EN BUENA DIRECCIÓN.","Tu tendencia reciente es favorable."],
  /* —— Pertenencia (per) —— */
  ["e01","per","*","","❤️ TU CONTRIBUCIÓN CUENTA.","Cada sesión realizada forma parte del trabajo colectivo que permite sostener nuestro proyecto."],
  ["e02","per","*","","🤝 CEMEPI TAMBIÉN SE CONSTRUYE CONTIGO.","Tus acciones forman parte de una comunidad comprometida con el bienestar psicológico."],
  ["e03","per","*","","🌿 LO QUE HACEMOS JUNTOS TIENE SENTIDO.","Cada encuentro representa una oportunidad de acompañamiento humano."],
  ["e04","per","*","","🌱 CEMEPI SOMOS NOSOTROS.","Tu trabajo es parte de lo que hace posible esta comunidad."],
  ["e05","per","*","","❤️ GRACIAS POR SER PARTE.","Lo que construyes también lo construimos juntos."],
  ["e06","per","*","","🤝 TU PALABRA TAMBIÉN ES CONTRIBUCIÓN.","Compartir lo que te funciona fortalece a toda la comunidad."],
  ["e07","per","*","","🌿 CUIDAR LO QUE CONSTRUIMOS.","Cuidarte a ti también es cuidar el proyecto que compartimos."],
  ["e08","per","5-8","","❤️ TU AVANCE TAMBIÉN ES NUESTRO.","Esta semana sumaste {h} h al trabajo colectivo. Gracias."],
  ["e09","per","*","","🤝 NO ESTÁS SOLA NI SOLO.","Si algo dificulta tu semana, la coordinación de tu sede puede ayudarte."],
  ["e10","per","*","","🌱 UN PROYECTO QUE TAMBIÉN ES TUYO.","Cada persona acompañada es parte de lo que CEMEPI significa."],
  ["e11","per","*","","❤️ GRACIAS POR TU COMPROMISO.","Tu presencia sostiene la continuidad de muchos procesos."],
  ["e12","per","*","","🌿 JUNTOS LLEGAMOS MÁS LEJOS.","Lo que logra cada quien suma al cuidado que ofrecemos."],
  /* —— Identidad profesional (ide) —— */
  ["i01","ide","*","","🧠 ERES PSICÓLOGA O PSICÓLOGO EN ACCIÓN.","Cada sesión pone en práctica tu formación y tu criterio."],
  ["i02","ide","*","","🌿 TU OFICIO TIENE VALOR.","Escuchar, comprender y acompañar es un trabajo que transforma."],
  ["i03","ide","*","","💡 TU ÉTICA TE DISTINGUE.","El mejor rendimiento es el que respeta los tiempos de cada proceso."],
  ["i04","ide","*","","🧭 TU CRITERIO CLÍNICO MANDA.","Este indicador es operativo: nunca sustituye tu juicio profesional."],
  ["i05","ide","3-8","","🏅 PROFESIONAL EN CRECIMIENTO.","Tu práctica de esta semana ({pct} %) refleja oficio y constancia."],
  ["i06","ide","*","","🌱 CADA SESIÓN TE FORMA.","Cada encuentro también te enseña algo como profesional."],
  ["i07","ide","*","","❤️ ACOMPAÑAR ES UN PRIVILEGIO.","Las personas te confían su historia; eso merece reconocimiento."],
  ["i08","ide","*","","🧠 TU FORMACIÓN SE NOTA.","Tu manera de sostener procesos habla de tu preparación."],
  ["i09","ide","*","","🌿 RENDIMIENTO Y CALIDAD SON DISTINTOS.","Tu valor profesional no depende de una cifra semanal."],
  ["i10","ide","5-8","","🏆 TU PRÁCTICA ES SÓLIDA.","Sostener el verde habla de una práctica organizada y presente."],
  /* —— Proximidad a la meta (prox) —— */
  ["x01","prox","4","","🎯 TU SIGUIENTE OBJETIVO.","Te faltan {faltan} h para superar el 60 %."],
  ["x02","prox","7","","🥇 ESTÁS MUY CERCA.","Te faltan {faltan} h para {obj}."],
  ["x03","prox","1-3","","🎯 UN PEQUEÑO AVANCE MÁS.","{faltan} h te llevan a {sig}."],
  ["x04","prox","5-6","","🚀 EL SIGUIENTE ESCALÓN.","{faltan} h para {sig}."],
  ["x05","prox","2-7","","📏 LO QUE FALTA, SIN ADORNOS.","Para {sig} faltan exactamente {faltan} h de sesiones realizadas."],
  ["x06","prox","3-4","","🔥 YA SE VE EL VERDE.","El 60 % está a {faltan} h."],
  ["x07","prox","6-7","","⚡ EL 100 % ESTÁ CERCA.","{faltan} h para {sig}."],
  ["x08","prox","*","","🧭 REVISA TUS POSIBILIDADES.","Mira tu calendario y tus seguimientos; elige solo lo clínicamente pertinente."],
  ["x09","prox","4-7","","🎯 CASI LLEGAS.","Estás a {faltan} h de {sig}."],
  ["x10","prox","1-2","","🌱 TU PRIMERA META CERCANA.","{sig} empieza en {umbral} %: a {faltan} h."],
  ["x11","prox","2-7","","🔍 CONOCE CUÁNTO NECESITAS.","{faltan} h para tu siguiente nivel."],
  ["x12","prox","2-7","","🚀 UN PASO CONCRETO.","Tu siguiente objetivo cabe en {faltan} h."],
  /* —— Nuevas marcas personales (marca) —— */
  ["m01","marca","*","marca","🏆 ¡NUEVA MARCA PERSONAL!","Has superado tu mejor rendimiento anterior: tu última semana cerrada es la mejor de tu historia reciente."],
  ["m02","marca","*","marca","🚀 ¡TE SUPERASTE!","Tu última semana cerrada rompió tu marca anterior ({mejor} %)."],
  ["m03","marca","*","marca","✨ UN RÉCORD QUE ES SOLO TUYO.","No compites con nadie: superaste tu propia marca."],
  ["m04","marca","*","marca","🎉 TU MEJOR SEMANA.","Tu historia reciente tiene un nuevo punto alto."],
  ["m05","marca","*","marca","💪 CRECISTE.","Tu nueva marca personal es evidencia de lo que puedes lograr."],
  ["m06","marca","*","marca","🏅 UNA NUEVA REFERENCIA PARA TI.","Tu marca anterior era {mejor} %. Ahora tienes una nueva."],
  ["m07","marca","*","marca","🔥 SUPERASTE TU PROPIA HISTORIA.","Esta es la semana cerrada más alta que has registrado aquí."],
  ["m08","marca","*","marca","🌟 ORGULLO AUTÉNTICO.","Lo lograste comparándote solo contigo."],
  /* —— Cumplimiento de objetivos (meta) —— */
  ["g01","meta","8","","🏆 ¡LO CONSEGUISTE!","Alcanzaste {obj}."],
  ["g02","meta","8","","👏 ¡FELICIDADES POR TU LOGRO!","{h} h de sesiones realizadas esta semana."],
  ["g03","meta","8","","❤️ GRACIAS POR TU CONTRIBUCIÓN.","Reconocemos tu contribución al proyecto CEMEPI."],
  ["g04","meta","8","","🌟 SEMANA CUMPLIDA.","Llegaste al 100 %. Ahora, equilibrio."],
  ["g05","meta","8","","🎉 OBJETIVO ALCANZADO.","Tu trabajo de esta semana completó {obj}."],
  ["g06","meta","5","","🎉 SUPERASTE EL 60 %.","Llegaste al verde. Es un logro real."],
  ["g07","meta","8","","🏅 META OPERATIVA CUMPLIDA.","Recuerda: esta cifra no mide todo tu trabajo ni tu valor profesional."],
  ["g08","meta","8","","❤️ LO CONSTRUIMOS JUNTOS.","Gracias por formar parte de lo que estamos construyendo."],
  /* —— Comprensión: baja, cancelaciones, circunstancias (comp) —— */
  ["u01","comp","*","baja","🌿 LAS SEMANAS NO SON IGUALES.","Tu última semana cerrada quedó por debajo de la anterior. La demanda, las cancelaciones y tus circunstancias también influyen."],
  ["u02","comp","*","cancel","🌿 LAS CANCELACIONES NO DEPENDEN SOLO DE TI.","Si alguna puede reagendarse y el consultante lo desea, puedes revisarla con calma."],
  ["u03","comp","*","baja","💡 OBSERVAR PARA COMPRENDER.","¿Qué fue distinto la semana pasada? Entenderlo ayuda más que exigirse."],
  ["u04","comp","1-3","","🌿 SIN PRESIÓN.","Si estuviste de descanso, vacaciones o incapacidad, este indicador no lo refleja. Cuídate primero."],
  ["u05","comp","*","cancel","🤝 HAY APOYO.","Si las cancelaciones se repiten, la administración de tu sede puede ayudarte a revisar opciones."],
  ["u06","comp","*","baja","🌱 UNA SEMANA NO DEFINE TU CAMINO.","Tu promedio reciente es {prom} %. Mira el conjunto, no un solo punto."],
  ["u07","comp","1-2","","🌿 ESTE INDICADOR NO TE CALIFICA.","Es una referencia operativa; no mide tu calidad ni tu valor."],
  ["u08","comp","*","cancel","💡 LO QUE SÍ ESTÁ EN TUS MANOS.","Revisar seguimientos o disponibilidad puede abrir opciones, siempre respetando la decisión del consultante."],
  ["u09","comp","*","baja","🧭 EXPLORA POSIBILIDADES.","Tu calendario y tus seguimientos pueden mostrarte opciones; tú decides qué es pertinente."],
  ["u10","comp","*","sin","🌿 TODAVÍA NO HAY DATOS DE ESTA SEMANA.","Se actualizan con cada importación de EODIN."],
  ["u11","comp","1-3","inicio","☀️ LA SEMANA APENAS EMPIEZA.","Es natural que el porcentaje esté bajo al inicio."],
  ["u12","comp","*","baja","❤️ CUIDARTE TAMBIÉN CUENTA.","Si algo personal está pesando, buscar apoyo es una decisión profesional."],
  /* —— Equilibrio y sostenibilidad (equi) —— */
  ["q01","equi","8","","🌿 AHORA, EQUILIBRIO.","Ya llegaste: no hace falta trabajar fuera de tu horario ni en tus descansos."],
  ["q02","equi","8","","🌙 DESCANSAR TAMBIÉN ES PARTE DEL LOGRO.","Tu bienestar sostiene la calidad de tu trabajo."],
  ["q03","equi","6-8","","🌿 SOSTENIBLE ES MEJOR QUE INTENSO.","Un buen ritmo que puedes mantener vale más que una semana agotadora."],
  ["q04","equi","8","","❤️ CUÍDATE COMO CUIDAS.","El mismo cuidado que das a otras personas también te corresponde."],
  ["q05","equi","8","","🌱 LO IMPORTANTE YA ESTÁ HECHO.","Disfruta tu semana cumplida."],
  ["q06","equi","7-8","","🌿 RESPETA TUS DESCANSOS.","Tu horario autorizado es el marco; dentro de él, tu avance ya es sobresaliente."],
  ["q07","equi","8","","🌙 SEMANA LLENA, MENTE TRANQUILA.","Date permiso de bajar el ritmo."],
  ["q08","equi","6-8","","💡 LA CALIDAD PRIMERO.","Más horas no siempre significan mejor atención. Tu criterio manda."],
  /* —— Microinteracciones de avance (avance) —— */
  ["v01","avance","*","","✨ ¡Una hora más hacia tu objetivo!",""],
  ["v02","avance","*","","🔥 ¡AVANZASTE {delta} PUNTOS PORCENTUALES!",""],
  ["v03","avance","*","","👏 ¡Un nuevo avance! Ahora vas en {pct} %.",""],
  ["v04","avance","*","","🌱 ¡Estás construyendo mejores resultados! +{dh} h esta semana.",""],
  ["v05","avance","*","","🚀 ¡Cada vez más cerca de {sig}!",""],
  ["v06","avance","*","","💪 ¡Tu progreso merece ser reconocido! +{delta} puntos.",""],
  ["v07","avance","*","","📈 ¡Tu rendimiento continúa creciendo! {pct} %.",""],
  ["v08","avance","*","","🎯 ¡Subiste a {pct} %! Te faltan {faltan} h para {sig}.",""],
  ["v09","avance","*","","✨ ¡{dh} h más desde la última vez que lo viste!",""],
  ["v10","avance","*","","🌿 ¡Nuevo avance registrado! {pct} % de {obj}.",""],
  ["v11","avance","*","","⚡ ¡Nuevo nivel: {nivel}!",""],
  ["v12","avance","*","","🏆 ¡Nueva marca personal!",""]
];

/* CUENTOS:inicio */
/* P120 · Cuentos para conversar (D-P120-3). Generado por catalogos/lectura/cuentos_a_contenidos.py: no editar aquí. */
const CUENTOS_INICIO = "2026-12-27";
const CUENTOS = [
 {
  "id": 1,
  "t": "El papelito doblado",
  "tema": "Trabajo que casi no se ve",
  "p": [
   "Esa noche éramos catorce alrededor de la mesa de mi abuela. Había sopa, había ruido y había un niño escondido debajo, jugando a la cueva.",
   "—¡Aquí hay un papel! —gritó.",
   "Nadie le hizo caso. Seguimos pasando el pan.",
   "Entonces lo jaló. Y la mesa, que en treinta años no se había movido, se inclinó apenas… lo suficiente para que catorce manos corrieran a detener catorce vasos.",
   "Se hizo un silencio raro.",
   "Mi tía Lucha, la que siempre llegaba primero y siempre decía «ahorita me siento», levantó la mano, apenada.",
   "—Soy yo. Lo cambio cada diciembre. Es que se aplasta.",
   "Treinta años llevábamos diciendo qué buena mesa.",
   "—¿Y por qué nunca nos dijiste? —preguntó mi abuelo.",
   "—Porque no se notaba. —Lo pensó un momento—. Bueno… a veces sí quería que se notara.",
   "Mi abuelo, que cada Navidad brindaba por esa mesa, dejó su copa. Se hincó con trabajo, pidió una hoja y la miró sin saber por dónde empezar.",
   "—Enséñame. ¿Cuántos dobleces?",
   "—Cuatro.",
   "Esa noche mi tía cenó sentada. La sopa todavía estaba caliente.",
   "Desde entonces, cuando algo a mi alrededor se siente firme, me asomo abajo. Casi siempre hay alguien."
  ]
 },
 {
  "id": 2,
  "t": "Pasajeros: uno",
  "tema": "Una sola cita",
  "p": [
   "Manejo la ruta 12. El 25 de diciembre, a las ocho de la mañana, el camión va vacío y uno va pensando en su casa.",
   "Ese día subió un señor. Contó sus monedas dos veces y se sentó hasta adelante, con las manos en las rodillas.",
   "Sonó el radio.",
   "—¿Cuántos traes?",
   "—Uno.",
   "—Si quieres, córtale en la glorieta. Que espere el otro.",
   "La glorieta estaba a dos cuadras. Miré por el espejo. El señor ya se había puesto de pie, agarrado del tubo, como se paran los que tienen miedo de pasarse.",
   "—¿Hasta dónde va? —le pregunté.",
   "—Hasta el final. —Y luego, más bajito—: Llevo tres domingos llegando nada más a la parada. Hoy sí me subí.",
   "No me dijo a qué iba. Yo tampoco pregunté.",
   "Tomé el radio.",
   "—Me sigo.",
   "—¿Por uno?",
   "—Por uno.",
   "Se oyó un rato la pura estática.",
   "—Está bien —contestaron—. Síguete. Yo te cubro la que viene, para que descanses.",
   "En la última parada, el señor bajó despacio. Se acomodó el cuello de la camisa, miró la calle y volteó.",
   "—¿A qué hora pasa de regreso?",
   "—A la una.",
   "—Aquí voy a estar.",
   "En mi hoja de ese día, donde dice «pasajeros», hay un número uno. Se ve chiquito en esa casilla tan grande.",
   "Y es que ahí no cabe todo lo que venía sentado."
  ]
 },
 {
  "id": 3,
  "t": "Las piezas blancas",
  "tema": "El tiempo de los demás",
  "p": [
   "Los sábados a las cuatro juego ajedrez con Nacho en el parque. Bueno, él llega a las cuatro. Yo llego.",
   "—Perdón, el tráfico —le digo.",
   "—No te preocupes —me dice. Y me deja las blancas.",
   "Así, once años.",
   "Un sábado nos dejaron salir temprano y llegué media hora antes. Me senté lejos, detrás de los columpios, a comerme una naranja. Entonces lo vi venir.",
   "Nacho sacó un trapito y limpió la banca. Los dos lados. Acomodó las piezas una por una, primero las mías. Miró la esquina. Se peinó con la mano.",
   "A las cuatro se enderezó.",
   "A las cuatro y diez pasó un señor con mi misma gorra, y Nacho alcanzó a levantar el brazo. Lo bajó despacito, como si nada más se estuviera estirando.",
   "A las cuatro y cuarto volvió a acomodar un caballo que ya estaba derecho.",
   "Yo tenía la naranja a la mitad, y ya no me sabía a nada. Nunca había visto esa parte del juego. La que él jugaba solo.",
   "Crucé el parque.",
   "—Perdón —le dije. Y por primera vez no le eché la culpa al tráfico.",
   "Nacho me miró raro.",
   "—¿Todo bien?",
   "—Salgo de trabajar a las cuatro. No sé por qué llevo once años diciéndote que a las cuatro llego. ¿Te parece a las cuatro y media?",
   "Se quedó pensando.",
   "—Me parece —dijo—. Así duermo la siesta.",
   "Volteé el tablero. Ese día le tocaron las blancas."
  ]
 },
 {
  "id": 4,
  "t": "Dos conchas",
  "tema": "Dar seguimiento",
  "p": [
   "El señor Ávila compraba dos conchas todos los martes. Una de chocolate y una de vainilla. Se las teníamos apartadas en una bolsita, con su nombre.",
   "Un martes no vino.",
   "—Ha de andar de viaje —dijo la patrona.",
   "Al martes siguiente apartamos otra bolsita. Tampoco vino.",
   "—Seguro ya le habló Martín —pensé yo.",
   "—Seguro ya le habló Rosi —pensó Martín.",
   "Rosi pensaba que era cosa de la patrona. Y la patrona, que nosotros le avisaríamos si pasaba algo.",
   "A la tercera semana, mientras yo doblaba la bolsita, me di cuenta de una cosa: éramos cuatro personas preocupadas por el señor Ávila… y él no lo sabía.",
   "Busqué en la libreta de pedidos. Ahí estaba el número, el que él mismo nos había dejado.",
   "—¿Señor Ávila? Hablo de la panadería. No es por el pan. Es que no lo hemos visto.",
   "Se quedó callado tanto rato que creí que se había cortado.",
   "—Me vine a vivir con mi hija —dijo al fin—. Estoy bien. Pensé que nadie lo iba a notar.",
   "—Pues aquí se nota los martes.",
   "Se rio. Me contó de sus nietos. No va a volver, le queda muy lejos.",
   "Esa tarde la patrona pegó una hoja junto a la libreta. Decía «¿Quién pregunta esta semana?», y abajo, nuestros nombres. El de ella iba primero.",
   "Las conchas nos las comimos entre los cuatro."
  ]
 },
 {
  "id": 5,
  "t": "El pozo de mi papá",
  "tema": "Escuchar",
  "p": [
   "De niño, mi papá me llevaba al pozo del rancho. Él dejaba caer una piedrita y yo tenía que decirle cuándo llegaba al agua.",
   "—¡Ya! —gritaba yo.",
   "—Ese fuiste tú —me decía.",
   "Otra piedrita.",
   "—¡Ya!",
   "—Otra vez tú.",
   "Me daba coraje. Yo decía que ese pozo no tenía fondo. Él se recargaba en el brocal, sin prisa, hasta que se me acababan los gritos. Y entonces, allá abajito, se oía: *plic*.",
   "Me acordé el otro día, en mi cocina.",
   "Vino Toño, mi compadre. Le dio dos vueltas a la taza y dijo:",
   "—Vendí el taller.",
   "Yo ya tenía lista la frase: «¡Qué bueno, compadre, ya te tocaba descansar!». Era una buena frase. La traía en la mera punta de la lengua.",
   "Me la tragué.",
   "Se oía el refrigerador. Pasó el del gas. Toño miraba la taza y yo sentía unas ganas enormes de decir algo, lo que fuera.",
   "—Era de mi hermano —dijo al fin.",
   "*Plic.*",
   "No tenía nada que ver con descansar. Y yo que casi lo felicito.",
   "Se quedó hasta que oscureció. Habló del hermano, de una bicicleta verde, de un pleito que nunca arreglaron. Yo habré dicho unas diez palabras en toda la tarde.",
   "En la puerta me dio un abrazo.",
   "—Gracias por la plática, compadre."
  ]
 },
 {
  "id": 6,
  "t": "El hombro mojado",
  "tema": "Cuidar a quien cuida",
  "p": [
   "Doña Queta cruza a los niños frente a la escuela. Cuando llueve, los tapa con su paraguas.",
   "Todos la admiramos. El año pasado le dimos un diploma: «Por su entrega». Lo recibió estornudando.",
   "Yo soy la directora. Yo lo firmé.",
   "Una mañana de agosto la estaba viendo desde mi ventana. Llovía parejo. Iba y venía con el paraguas siempre inclinado hacia los niños, y ella tenía el hombro izquierdo oscuro, empapado, como si fuera de otra tela.",
   "Me acordé del diploma y me dio pena.",
   "Bajé.",
   "—Doña Queta, se está mojando.",
   "—Es que no alcanza para todos.",
   "—¿Desde cuándo?",
   "—Pues desde que es uno.",
   "No me lo reclamó. Me lo dijo como quien da la hora.",
   "Yo creía que lo de ese hombro era puro cariño. Y sí era cariño. Pero también era que en seis años nadie había comprado otro paraguas.",
   "Compramos tres. Don Beto aprendió a cruzar niños, y ahora se turnan. Adentro hay una silla, y café.",
   "Lo del café le costó trabajo. El primer día se levantó cuatro veces a asomarse.",
   "—¿Y si me necesitan?",
   "—La necesitamos —le dije—. Por eso.",
   "Hoy llovió otra vez. Pasaron treinta y dos niños. Cuando doña Queta entró, colgó el impermeable y se sentó, sin que yo le dijera nada.",
   "Le miré los hombros. Los dos.",
   "Secos."
  ]
 },
 {
  "id": 7,
  "t": "El frasco de chiles",
  "tema": "Pedir ayuda",
  "p": [
   "En la cocina del comedor, la que sabe soy yo. Veintidós años. Me preguntan de la sal, del gas y de la vida.",
   "Por eso nadie supo lo del frasco.",
   "Era de chiles en vinagre, de los grandes, y no lo pude abrir. Le hice con un trapo, con agua caliente, con una cuchara y con dos malas palabras. Cuando oí pasos, lo escondí detrás del arroz.",
   "Tres semanas servimos sin chiles.",
   "—¿Ya no hay? —preguntaban.",
   "—No han llegado —decía yo.",
   "Rubén, el nuevo, pedía ayuda para todo. «¿Me sostiene aquí?». «¿Así va?». Yo pensaba: a este le falta. Luego me fijé en que nunca se le quemaba nada.",
   "Un jueves fui por el arroz y ahí seguía el frasco, como esperándome.",
   "Lo puse en la mesa, a media cocina.",
   "—No puedo —dije.",
   "Se callaron hasta las ollas.",
   "Rubén le dio media vuelta. *Pop.*",
   "—Ya lo traía flojito —me dijo.",
   "No era cierto. Se lo agradecí igual.",
   "Entonces Lidia dejó el cuchillo.",
   "—Yo no le entiendo al horno nuevo —confesó—. Desde octubre.",
   "—Yo tampoco —dijo alguien atrás.",
   "Nos dio una risa de esas que se contagian. Sacamos el instructivo, que seguía en su bolsa, y nos juntamos los cinco alrededor del horno.",
   "Ese día hubo chiles. Y a mí, no sé por qué, la comida me supo distinta."
  ]
 },
 {
  "id": 8,
  "t": "El patio cerrado",
  "tema": "Confianza con quien dirige",
  "p": [
   "Administro una vecindad. Un lunes puse una cinta amarilla en el patio y un papel: «Cerrado hasta nuevo aviso».",
   "Para el martes, según la del 4, iban a vender el terreno. Para el miércoles, según el del 9, ya estaba vendido. El jueves nadie me contestó el saludo.",
   "—Qué gente —le dije a mi esposa—. Uno trabajando para ellos, y mira.",
   "El viernes me encontré a doña Elvia empacando sus macetas.",
   "—¿A dónde va?",
   "—Pues usted dirá.",
   "Tardé en entender.",
   "—Doña Elvia, es una tubería. Se está hundiendo el piso junto al lavadero. Cerré para que nadie se cayera.",
   "Ella se sentó en una caja.",
   "—¿Y por qué no lo puso?",
   "—No quise preocuparlos.",
   "—Pues nos preocupamos solos —me dijo—. Y nos salió peor.",
   "Esa tarde quité el papel. Puse otro: qué pasó, qué sé, qué no sé todavía. Y al final: «El viernes a las seis les digo cómo vamos».",
   "Llegó el viernes y no había nada nuevo. El plomero ni siquiera había venido. Estuve a punto de no bajar. ¿A qué, a dar lástima?",
   "Bajé.",
   "—Todavía no sé —les dije.",
   "Pensé que se iban a enojar. Alguno sí. Pero la del 4 me acercó una silla, y el del 9 dijo que tenía un primo plomero.",
   "El patio se abrió en noviembre.",
   "Los viernes a las seis los seguimos haciendo."
  ]
 },
 {
  "id": 9,
  "t": "El ropero",
  "tema": "Derechos y compromisos",
  "p": [
   "Mi hermano y yo subimos el ropero de mi mamá por tres pisos de escalera. Él iba arriba. Yo, abajo.",
   "—¡Carga parejo! —me gritaba.",
   "—¡Si lo traigo todo yo!",
   "—¡Tú nada más empujas!",
   "En el primer descanso ya no nos hablábamos. Cada quien se sobaba lo suyo.",
   "—Te cambio —me dijo, muy digno.",
   "—Órale.",
   "Subí tres escalones caminando para atrás. No veía nada. El ropero se me venía encima y el filo me cortaba los dedos.",
   "—Oye —le dije—, esto está horrible.",
   "Desde abajo salió una voz apachurrada:",
   "—No, pues aquí también.",
   "Lo bajamos tantito. Nos dio risa, de esa que da cuando uno ya no puede.",
   "Entonces sí nos pusimos de acuerdo. El de arriba avisa cuántos escalones faltan. El de abajo dice cuándo puede. Y el que diga «descanso», descansamos, sin poner caras.",
   "—¿Aunque falte poquito? —preguntó.",
   "—Aunque falte poquito.",
   "Pidió descanso él. Luego yo. Luego él otra vez, y me tuve que morder la lengua, porque habíamos quedado.",
   "Llegamos. Mi mamá abrió la puerta, vio el ropero, nos vio a nosotros.",
   "—¿Quién cargó más? —preguntó.",
   "Mi hermano me miró. Yo lo miré a él.",
   "—Está pesado, mamá —dijimos."
  ]
 },
 {
  "id": 10,
  "t": "El crucigrama",
  "tema": "Aprender juntos",
  "p": [
   "Alguien pegó un crucigrama enorme en la pared del comedor del trabajo. Sin nombre. Con una pluma colgada de un hilo.",
   "Yo soy bueno para eso. El lunes llené once palabras y me fui muy contento.",
   "El martes me atoré en la siete vertical. El miércoles también.",
   "El jueves encontré una letra que no era mía. «Cardamomo», había puesto la señora de la cocina. Luego don Chuy, el vigilante, puso un río de Chiapas, porque de allá es. La muchacha de sistemas se supo una de cumbias.",
   "Y la siete vertical, nada.",
   "El viernes éramos seis frente a la pared, con el café en la mano.",
   "—Es que no puede empezar con «r» —dijo don Chuy, quedito.",
   "—Tiene que —dije yo—. La uno horizontal es «rumbo».",
   "—¿Y si no es «rumbo»?",
   "Se hizo un silencio incómodo. «Rumbo» era mía. La había puesto el lunes, con pluma, sin dudar.",
   "La volví a leer. Conté los cuadritos.",
   "—Es «lugar» —dijo la señora de la cocina.",
   "Era «lugar».",
   "Taché la mía. Me quedó un manchón horrible, a la vista de todos, y nadie dijo nada. Alguien ya estaba escribiendo la siete vertical, y luego la doce, y de pronto todas se dejaban.",
   "El lunes amaneció otro crucigrama en la pared.",
   "Junto a la pluma, colgué un lápiz."
  ]
 }
];
/* CUENTOS:fin */
