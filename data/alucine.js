(function (root) {
  "use strict";

  /**
   * Guion estructurado completo de las escenas de Rafa en "ALUCINE"
   * (TEATRADOS · Grupo Adultos Almedinilla, curso 2026/2027).
   * Incluye:
   *  - PSICOSIS (págs. 8-13): 38 intervenciones de NORMAN BATES
   *  - TITANIC (págs. 30-36): 56 intervenciones de JACK DAWSON
   */
  const ALUCINE_SCRIPT = {
    id: "alucine-almedinilla",
    title: "ALUCINE",
    subtitle: "TEATRADOS · Grupo Adultos Almedinilla",
    builtIn: true,
    myCharacters: ["NORMAN", "JACK"],
    characters: [
      { id: "NORMAN", name: "Norman Bates", actor: "Rafa", sceneLabel: "Psicosis", color: "rose", voiceGender: "male" },
      { id: "JACK", name: "Jack Dawson", actor: "Rafa", sceneLabel: "Titanic", color: "sky", voiceGender: "male" },
      { id: "MARION", name: "Marion", actor: "Loli", color: "violet", voiceGender: "female" },
      { id: "REPARTIDOR", name: "Repartidor", actor: "Jesús V.", color: "amber", voiceGender: "male" },
      { id: "MARY", name: "Mary Poppins", actor: "Rocío", color: "teal", voiceGender: "female" },
      { id: "ROSE", name: "Rose", actor: "Silvia", color: "pink", voiceGender: "female" },
      { id: "LOS DOS", name: "Los dos", actor: "Loli y Rafa", color: "amber", voiceGender: "neutral" }
    ],
    scenes: [
      {
        id: "psicosis",
        title: "Psicosis",
        beats: [
          { id: "psi-1", title: "Llegada al Motel Bates", subtitle: "Bienvenida, gazpacho, playback y Rodilla" },
          { id: "psi-2", title: "La Mecedora y la Despedida", subtitle: "Norman Bates y la sábana" },
          { id: "psi-3", title: "La Ducha: ¡Disfrazado de Vieja!", subtitle: "Cuchillo Made in China y TripAdvisor" },
          { id: "psi-4", title: "El Repartidor de Glovo", subtitle: "Sándwiches fríos y autónomos" },
          { id: "psi-5", title: "Mary Poppins y el Gran Final", subtitle: "Sin disfraz y cierre vestido de mujer" }
        ],
        turns: [
          {
            id: "psi-stage-1",
            type: "stage",
            speaker: "ACOTACIÓN",
            text: "(Se abre el telón y vemos a ambos lados una mecedora y una bañera con su cortina. En el centro un biombo. Se oyen voces desde fuera)",
            beatId: "psi-1"
          },
          {
            id: "norman-1",
            type: "line",
            speaker: "NORMAN",
            text: "(Entrando) Bueno señorita Marion, bienvenida al Motel Bates. Esta es su habitación, aquí se resguardará de la lluvia.",
            beatId: "psi-1"
          },
          {
            id: "psi-marion-1",
            type: "line",
            speaker: "MARION",
            text: "Me he puesto como una sopa. (Mintiendo) La habitación parece muy… confortable. Estoy deseando quitarme esta ropa mojada y darme una ducha bien calentita.",
            beatId: "psi-1"
          },
          {
            id: "norman-2",
            type: "line",
            speaker: "NORMAN",
            text: "(Sonriendo) Es una idea maravillosa. Dúchese y descanse, que después del viaje, estará agotada. Lo bueno es que no la va a molestar nadie. No hay más huéspedes alojados y solo estamos mi madre y yo.",
            beatId: "psi-1"
          },
          {
            id: "psi-marion-2",
            type: "line",
            speaker: "MARION",
            text: "Ah, pues genial. ¿Viven los dos en el Motel?",
            beatId: "psi-1"
          },
          {
            id: "norman-3",
            type: "line",
            speaker: "NORMAN",
            text: "No, vivimos en la casa que hay al lado. Ella está muy enferma y yo me encargo de todo.",
            beatId: "psi-1"
          },
          {
            id: "psi-marion-3",
            type: "line",
            speaker: "MARION",
            text: "Qué buen hijo ocupándose de su madre y llevando el negocio adelante. ¡Debe estar muy orgullosa!",
            beatId: "psi-1"
          },
          {
            id: "norman-4",
            type: "line",
            speaker: "NORMAN",
            text: "(Con intención) Bueno, mi madre no se queja. (Se lo inventa.) Ella… me ayuda en la cocina. Hoy ha hecho gazpacho.",
            beatId: "psi-1"
          },
          {
            id: "psi-marion-4",
            type: "line",
            speaker: "MARION",
            text: "No me gusta. ¿No tienen otra cosa para cenar? No he comido nada desde que salí huyen… (rectificando) desde que salí esta mañana de casa. (Hambrienta.) ¡Uhmm, es que a mí me gusta comer, comer!",
            beatId: "psi-1"
          },
          {
            id: "psi-stage-2",
            type: "stage",
            speaker: "ACOTACIÓN",
            text: "(Suena la canción \"Comer, comer\" hacen playback. Hasta que Norman se detiene.)",
            beatId: "psi-1"
          },
          {
            id: "psi-marion-5",
            type: "line",
            speaker: "MARION",
            text: "\"Quiero comerme un bocata de queso, aceitunas sin hueso, sandia y melón, Quiero comerme 14 filetes, castañas, chanquetes y 1 kilo de arroz Quiero comerme fabada,lentejas, tortilla, salchichas con pan, Quiero comer chocolate y bizcocho y pastel de borracho y de postre un buen flan, de postre un buen flan, de postre un buen flan, de postre un buen flan.",
            beatId: "psi-1"
          },
          {
            id: "psi-losdos-1",
            type: "line",
            speaker: "LOS DOS",
            text: "Ñam, Ñam,Ñam, comer comer comer comer es lo mejor para poder crecer Comer, comer, comer, comer y ya veréis que grandes os haréis.",
            beatId: "psi-1"
          },
          {
            id: "norman-5",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Canción playback",
            cueContext: "Suena la canción \"Comer, comer\" y hacen playback tras el estribillo conjunto",
            text: "[Canción playback] Quiero comer salchichón de Pamplona, turrón de Jijona y bolitas de anís, sopa de pipas, merengue de chicle, rosquillas de plátano con regaliz. Quiero comerme 200 jamones, 10 melocotones y un pavo con miel, Quiero comerme judías, pimientos, buñuelos de viento y ciruelas sin piel, Quiero comerme judías, pimientos, buñuelos de viento y ciruelas sin piel, ciruelas sin piel, ciruelas sin piel, ciruelas sin piel 1.2.3 Comer comer comer comer es lo mejor para poder crecer Comer, comer, comer, comer y ya veréis que grandes os haréis.\"",
            beatId: "psi-1"
          },
          {
            id: "norman-6",
            type: "line",
            speaker: "NORMAN",
            cueContext: "Justo al terminar la canción \"Comer, comer\" (cortas la escena)",
            text: "(Cortando) ¡No! Lo siento mucho, pero hoy, no tenemos carne fresca. Hemos encargado un Glovo con sándwiches del “Rodilla”.",
            beatId: "psi-1"
          },
          {
            id: "psi-marion-6",
            type: "line",
            speaker: "MARION",
            text: "¿De la “Rodilla” de quién? ¿De una vaca?",
            beatId: "psi-1"
          },
          {
            id: "norman-7",
            type: "line",
            speaker: "NORMAN",
            text: "No, de vaca no, de la cadena de comida rápida “Rodilla”. Unos Sándwiches que son una mierda, pero que valen un pastón.",
            beatId: "psi-1"
          },
          {
            id: "psi-marion-7",
            type: "line",
            speaker: "MARION",
            text: "¡Ah, pues si son caros, me gustan! Ahora que soy rica, me los puedo permitir.",
            beatId: "psi-2"
          },
          {
            id: "norman-8",
            type: "line",
            speaker: "NORMAN",
            text: "Genial, pues entonces la dejo a solas que se duche y se ponga cómoda, y en el momento que llegue el repartidor le traigo la cena.",
            beatId: "psi-2"
          },
          {
            id: "psi-marion-8",
            type: "line",
            speaker: "MARION",
            text: "Estupendo, ¿su nombre?",
            beatId: "psi-2"
          },
          {
            id: "norman-9",
            type: "line",
            speaker: "NORMAN",
            text: "Norman Bates.",
            beatId: "psi-2"
          },
          {
            id: "psi-marion-9",
            type: "line",
            speaker: "MARION",
            text: "Muy bien Norman, pues ahora dentro de un rato te veo.",
            beatId: "psi-2"
          },
          {
            id: "norman-10",
            type: "line",
            speaker: "NORMAN",
            text: "Por cierto, la mecedora está rota, no la vaya a usar. No quiero que le pase nada malo.",
            beatId: "psi-2"
          },
          {
            id: "psi-marion-10",
            type: "line",
            speaker: "MARION",
            text: "¿Qué mecedora?",
            beatId: "psi-2"
          },
          {
            id: "norman-11",
            type: "line",
            speaker: "NORMAN",
            text: "(Señalando) Esa de ahí.",
            beatId: "psi-2"
          },
          {
            id: "psi-marion-11",
            type: "line",
            speaker: "MARION",
            text: "¡Ah! No me había dado cuenta, parece que hay alguien debajo de la sábana, ¿no?",
            beatId: "psi-2"
          },
          {
            id: "norman-12",
            type: "line",
            speaker: "NORMAN",
            text: "(Se le ocurre.) ¡No! Le puse cosas encima y la tapé para que nadie la usara. (Riéndose) No creerá usted que tengo ahí a mi madre, ¿no?",
            beatId: "psi-2"
          },
          {
            id: "psi-marion-12",
            type: "line",
            speaker: "MARION",
            text: "(Flipando) ¿Su madre?",
            beatId: "psi-2"
          },
          {
            id: "norman-13",
            type: "line",
            speaker: "NORMAN",
            text: "No se preocupe. En seguida le traigo la cena. (Sale de escena)",
            beatId: "psi-2"
          },
          {
            id: "psi-marion-13",
            type: "line",
            speaker: "MARION",
            text: "(Va a la mecedora, le da un escalofrío y se aparta. Habla para sí misma) Bueno Marion, tú a lo tuyo. Será mejor que esconda bien el dinero que he robado, y me dé una ducha calentita que, si no, voy a pillar un buen resfriado… (Estornuda) ¡Achist! (La mecedora dice ¡Jesús!) Gracias. (Mira a la mecedora, se asusta, pero le quita importancia, va detrás del biombo y se cambia mientras canta la canción de Salomé.) \"Desde que llegaste ya no vivo llorando\" (La mecedora responde \"HE\". Marion se asoma asustada, pero sigue cantando.) \"Vivo cantando\" (Responde la mecedora \"HE\". Marion hace lo mismo.) \"Vivo soñando…\" (Marion se asoma para pillar la respuesta, pero la mecedora no dice nada. Se termina de poner el albornoz y sale) ¡Uy! Del cansancio tengo alucinaciones. Voy a darme la ducha de una vez y a meterme en la cama del tirón.",
            beatId: "psi-3"
          },
          {
            id: "psi-stage-3",
            type: "stage",
            speaker: "ACOTACIÓN",
            text: "(Cuando se va a meter en la ducha, llega Norman disfrazado de vieja con un cuchillo en la mano)",
            beatId: "psi-3"
          },
          {
            id: "norman-14",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            cueContext: "Escena de la ducha · Entras disfrazado de vieja con cuchillo",
            text: "[Disfrazado de vieja] ¡Dúchate cacho guarra!",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-14",
            type: "line",
            speaker: "MARION",
            text: "(Sorprendida) ¿Quién es usted? ¿La madre de Norman?",
            beatId: "psi-3"
          },
          {
            id: "norman-15",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] Deja en paz a mi hijo. Ninguna buscona me lo quitará.",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-15",
            type: "line",
            speaker: "MARION",
            text: "Pero, ¿qué dice, señora? Yo no soy ninguna buscona y mucho menos pretendo quitarle a su hijo. (Le da repelús) Ni harta de vino me lio yo con Norman, ¡qué fatiga!",
            beatId: "psi-3"
          },
          {
            id: "norman-16",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] ¿Qué mi hijo no es guapo? ¿Qué mi hijo no es guapo? Pero, ¿qué está usted diciendo? Mi hijo es el hombre más apuesto que he conocido.",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-16",
            type: "line",
            speaker: "MARION",
            text: "Entonces habrá conocido usted a pocos hombres.",
            beatId: "psi-3"
          },
          {
            id: "norman-17",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] ¡Te voy a matar! (Enseñando el cuchillo)",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-17",
            type: "line",
            speaker: "MARION",
            text: "¡Espere, espere! ¿Ese cuchillo es de Albacete de la marca Arcos?",
            beatId: "psi-3"
          },
          {
            id: "norman-18",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] (Se detiene y mira la hoja del cuchillo) Eh… no. Made in China.",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-18",
            type: "line",
            speaker: "MARION",
            text: "¡Ah, pues entonces no me mate usted con eso! Las cuchilladas no van a ser limpias, me dolería mucho y me desgarraría tendones y demás. Para eso, coja un cuchillo de mantequilla, que hace lo mismo.",
            beatId: "psi-3"
          },
          {
            id: "norman-19",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] ¡Voy a acabar contigo!",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-19",
            type: "line",
            speaker: "MARION",
            text: "¡Esta usted loca! (Intenta escabullirse) ¡Déjeme en paz! Solo quería ducharme y descansar.",
            beatId: "psi-3"
          },
          {
            id: "norman-20",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] Y comer de “Rodilla”, que me lo ha dicho mi hijo.",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-20",
            type: "line",
            speaker: "MARION",
            text: "(Indignada.) Señora, yo no me iba a comer nada de rodillas. Eso sería el rarito de su hijo que habrá pensado cosas raras.",
            beatId: "psi-3"
          },
          {
            id: "norman-21",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] ¡Que te calles! (Le empieza a dar puñaladas) Mala, víbora, pelandusca…",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-21",
            type: "line",
            speaker: "MARION",
            text: "¡Ah, ah, ah…! (Cae muerta al suelo por un instante. Se incorpora) Que zapatos más horribles lleva, señora. ¿Qué son de Marypaz?",
            beatId: "psi-3"
          },
          {
            id: "norman-22",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] (Gritando, la vuelve a apuñalar) ¡Son del mercadillo, estúpida!",
            beatId: "psi-3"
          },
          {
            id: "psi-marion-22",
            type: "line",
            speaker: "MARION",
            text: "(Se queda inmóvil, pero vuelve a incorporarse.) ¡Vaya hospitalidad le dais a los huéspedes! Que sepas que os voy a poner una reseña MUY negativa en TripAdvisor.",
            beatId: "psi-3"
          },
          {
            id: "norman-23",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] (Sigue apuñalándola) ¡Muérete ya! (Se ensaña con ella y muere definitivamente) ¡Que dura era la jodía!",
            beatId: "psi-3"
          },
          {
            id: "psi-rep-1",
            type: "line",
            speaker: "REPARTIDOR",
            text: "(Entra.) ¿Norman Bates? Soy el de Glovo, que le traigo la cena… (Asombrándose de lo que ve.) ¡Ostia! Pero, ¿qué es todo esto?",
            beatId: "psi-4"
          },
          {
            id: "norman-24",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            cueContext: "Entra el repartidor de Glovo (sigues disfrazado de vieja)",
            text: "[Disfrazado de vieja] Vaya, ¡qué oportuno! (Levantándose y yendo hacia él) En la aplicación ponía que tardabas 25 minutos.",
            beatId: "psi-4"
          },
          {
            id: "psi-rep-2",
            type: "line",
            speaker: "REPARTIDOR",
            text: "Sí, pero como soy tan buena gente, he venido muy rápido para que no se enfríe su cena.",
            beatId: "psi-4"
          },
          {
            id: "norman-25",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] Pero si son sándwiches fríos…",
            beatId: "psi-4"
          },
          {
            id: "psi-rep-3",
            type: "line",
            speaker: "REPARTIDOR",
            text: "Yo qué sé señora, solo quería hacer bien mi trabajo.",
            beatId: "psi-4"
          },
          {
            id: "norman-26",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] Pues esto habrá que solucionarlo a mi manera.",
            beatId: "psi-4"
          },
          {
            id: "psi-rep-4",
            type: "line",
            speaker: "REPARTIDOR",
            text: "¿A qué se refiere?",
            beatId: "psi-4"
          },
          {
            id: "norman-27",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] Te vas a quedar más frío que la cena. (Enseña el cuchillo.)",
            beatId: "psi-4"
          },
          {
            id: "psi-rep-5",
            type: "line",
            speaker: "REPARTIDOR",
            text: "(Huyendo) No señora, por favor. Yo me voy y como si no hubiera visto nada.",
            beatId: "psi-4"
          },
          {
            id: "norman-28",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] ¡Si, claro! ¿Quién me dice que no vas a ir a la policía a contárselo todo?",
            beatId: "psi-4"
          },
          {
            id: "psi-rep-6",
            type: "line",
            speaker: "REPARTIDOR",
            text: "Le aseguro que no, señora. Soy un hombre de palabra. Además, si me mata, ¿qué va a ser de mi familia? Tengo mujer, cinco hijos, dos perros, tres canarios y una iguana… ¡Ah!, y a mi suegra también la tengo emperchada. ¡Mi sueldo es lo único que entra en casa!",
            beatId: "psi-4"
          },
          {
            id: "norman-29",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] (Parando en seco) ¡Coño! ¿Para tanto da el trabajo de Glovo? Me voy a plantear vender el Motel... Pero bueno, que esa no es la cuestión. La cuestión es que lo has visto y tengo que acabar con tu vida.",
            beatId: "psi-4"
          },
          {
            id: "psi-rep-7",
            type: "line",
            speaker: "REPARTIDOR",
            text: "Señora, si me deja marchar le juro que le traeré todos los días la cena gratis, o algo del supermercado, o de la farmacia, o lo que usted quiera. ¡Pero se lo suplico, no me mate!",
            beatId: "psi-4"
          },
          {
            id: "norman-30",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] (Mientras lo apuñala) ¡Descansa ya! Te libro de tu familia, del autónomo y de pegar bicicletazos de un lado para otro. ¡Se acabó!",
            beatId: "psi-4"
          },
          {
            id: "psi-rep-8",
            type: "line",
            speaker: "REPARTIDOR",
            text: "(Quedándose quieto.) ¡Ah! Pues tiene razón, gracias. (Cae al suelo mientras se retuerce de dolor. Durante un rato sigue quejándose, Norman se mira el reloj impaciente) ¡Muero! ¡Ya! (Definitivamente muere)",
            beatId: "psi-4"
          },
          {
            id: "norman-31",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] ¡Ains, menos mal!",
            beatId: "psi-4"
          },
          {
            id: "psi-marion-23",
            type: "line",
            speaker: "MARION",
            text: "(Levanta la cabeza.) ¡Ha tardado más que yo…! (Muere.)",
            beatId: "psi-4"
          },
          {
            id: "norman-32",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Disfrazado de vieja",
            text: "[Disfrazado de vieja] Estos autónomos están hechos de otra pasta… Voy a quitarme esta ropa, que como no la meta ya en la lavadora, no hay quien le quite las manchas. (Sale de escena, dejando los cadáveres.)",
            beatId: "psi-4"
          },
          {
            id: "psi-mary-1",
            type: "line",
            speaker: "MARY",
            text: "(Entra tarareando. Cuando se da cuenta de la escena da un grito) ¡Hola! ¿Hay alguien? ¡Ah! Pero, ¿qué es todo esto? (Acercándose a los cadáveres) ¿Jane? ¿Maikel? No, no tienen pinta de ser ellos. ¡Qué sucio está todo y cuánta sangre por todas partes!",
            beatId: "psi-5"
          },
          {
            id: "norman-33",
            type: "line",
            speaker: "NORMAN",
            cueContext: "Entras ya sin el disfraz de vieja",
            text: "(Entra sin el disfraz) ¿Otra? (Resopla) ¿Qué hace usted aquí?",
            beatId: "psi-5"
          },
          {
            id: "psi-mary-2",
            type: "line",
            speaker: "MARY",
            text: "Quería descansar esta noche en el motel. Estoy buscando la calle del cerezo número 17, y se me ha hecho de noche.",
            beatId: "psi-5"
          },
          {
            id: "norman-34",
            type: "line",
            speaker: "NORMAN",
            text: "No hay habitaciones disponibles. ¿Usted sabe cómo tengo yo la casa?",
            beatId: "psi-5"
          },
          {
            id: "psi-mary-3",
            type: "line",
            speaker: "MARY",
            text: "(Enfrentándolo sin miramientos) Desde luego… ¿Te parece bonito cómo tienes todo esto? Te voy a dar tras-tras por detrás.",
            beatId: "psi-5"
          },
          {
            id: "norman-35",
            type: "line",
            speaker: "NORMAN",
            text: "(Acobardado, saliendo del problema) Mi madre, fíjese, la que ha liado porque no le gusta que las mujeres hablen conmigo.",
            beatId: "psi-5"
          },
          {
            id: "psi-mary-4",
            type: "line",
            speaker: "MARY",
            text: "Pero ese de ahí es un hombre. (Señalando al repartidor.)",
            beatId: "psi-5"
          },
          {
            id: "norman-36",
            type: "line",
            speaker: "NORMAN",
            text: "Bueno, a ese se lo ha cargado para ayudarlo. Tenía un problemón con la familia y la cuota de autónomo… en fin. Yo creo que es mejor que se vaya corriendo de aquí y no le cuente a nadie lo que ha visto. Porque como venga mi madre… no quiero ni imaginarme lo que le haría… (Norman sale corriendo y desaparece)",
            beatId: "psi-5"
          },
          {
            id: "psi-mary-5",
            type: "line",
            speaker: "MARY",
            text: "Oye, yo no quiero problemas con nadie, ¡eh! Yo estoy buscando a dos niños que han solicitado mis servicios de nany. (Se mueve la mecedora) ¡Uy! ¿Esa mecedora se ha movido sola? ¿Quién está ahí debajo? ¿Otro muerto?",
            beatId: "psi-5"
          },
          {
            id: "psi-stage-4",
            type: "stage",
            speaker: "ACOTACIÓN",
            text: "(Cuando va a tirar de la sábana vuelve a entrar Norman vestido de mujer)",
            beatId: "psi-5"
          },
          {
            id: "norman-37",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Vestido de mujer",
            cueContext: "Vuelves a entrar vestido de mujer cuando Mary va a tirar de la sábana",
            text: "[Vestido de mujer] ¡Fuera de aquí!",
            beatId: "psi-5"
          },
          {
            id: "psi-mary-6",
            type: "line",
            speaker: "MARY",
            text: "¡Ahhh! Pero ¿que eres transformista? Se ha puesto muy de moda eso de ser Drag Queen. Yo soy Fan de Carmen Farala, aunque también me gusta mucho Paquita La Virgen.",
            beatId: "psi-5"
          },
          {
            id: "norman-38",
            type: "line",
            speaker: "NORMAN",
            costumeTag: "Vestido de mujer",
            text: "[Vestido de mujer] ¡Que no soy Drag Queen! ¡Soy Travesti! Ven aquí que te matooo… (Corre detrás de Mary y ambos salen de escena.)",
            beatId: "psi-5"
          }
        ]
      },
      {
        id: "titanic",
        title: "Titanic",
        beats: [
          { id: "tit-1", title: "En el Agua Helada", subtitle: "El barquito, telas y silbato" },
          { id: "tit-2", title: "Veo-Veo I y Comida", subtitle: "Mar, comida china y ajo de Santaella" },
          { id: "tit-3", title: "Veo-Veo II: Letra H", subtitle: "Hospital, helicóptero, hielo y pies" },
          { id: "tit-4", title: "Okupas y las 4 de la Mañana", subtitle: "Chabola, tu madre y Mary nadando" },
          { id: "tit-5", title: "La Tabla y los Chistes", subtitle: "Cabemos los dos, coche y barra de pan" },
          { id: "tit-6", title: "Fresquibiris y Gran Final", subtitle: "Hijos, tetillas para abajo y cierre" }
        ],
        turns: [
          {
            id: "tit-stage-1",
            type: "stage",
            speaker: "ACOTACIÓN",
            text: "(Comienza a sonar la música y se abre el telón poco a poco. Está todo oscuro. Sube la luz y vemos a Rose encima de una tabla y Jack en el agua. El Titanic se ha hundido. Todo tiene un tono trágico)",
            beatId: "tit-1"
          },
          {
            id: "tit-rose-1",
            type: "line",
            speaker: "ROSE",
            text: "¡Jack, sube a la tabla!",
            beatId: "tit-1"
          },
          {
            id: "jack-1",
            type: "line",
            speaker: "JACK",
            cueContext: "Inicio de escena · Rose encima de la tabla y Jack en el agua",
            text: "Lo he intentado, pero si subo nos hundiremos los dos, y ya hemos tenido bastante con el barquito de los cojones… Sí, lo sé, no gano esa partida de cartas. ¡Joder que fría está el agua, Rose!",
            beatId: "tit-1"
          },
          {
            id: "tit-rose-2",
            type: "line",
            speaker: "ROSE",
            text: "(Saliéndose un poco del personaje) ¿Qué dices? ¡Pero si no hay agua, son sólo telas! (Hablándole al público) Es que, ¿a ver como pensaban que íbamos a poder recrear esta escena? ¡El presupuesto no da para tanto!",
            beatId: "tit-1"
          },
          {
            id: "jack-2",
            type: "line",
            speaker: "JACK",
            text: "¡Calla! ¡Qué jodes la escena! ¡El público está entregadísimo! Estamos en el océano Atlántico con el agua a 10 grados bajo 0 y es lo que hay…",
            beatId: "tit-1"
          },
          {
            id: "tit-stage-2",
            type: "stage",
            speaker: "ACOTACIÓN",
            text: "(Se oye un silbato a lo lejos. Vuelven los personajes al melodrama.)",
            beatId: "tit-1"
          },
          {
            id: "tit-rose-3",
            type: "line",
            speaker: "ROSE",
            text: "Allí hay un marinero en el agua que está tocando el silbato, nos oirán y volverán a por nosotros. ¡Aguanta Jack, pronto nos rescatarán!",
            beatId: "tit-1"
          },
          {
            id: "jack-3",
            type: "line",
            speaker: "JACK",
            text: "Pero, si los botes estaban llenos, Rose…, No creo que vengan a buscarnos.",
            beatId: "tit-1"
          },
          {
            id: "tit-rose-4",
            type: "line",
            speaker: "ROSE",
            text: "¡Sí, Jack! No hay que perder la esperanza. Además, tampoco se está tan mal, ¿no?",
            beatId: "tit-1"
          },
          {
            id: "jack-4",
            type: "line",
            speaker: "JACK",
            text: "(Cambia el tono trágico) ¡Mira qué lista! Eso lo dirás por ti, porque lo que es yo… muy bien no estoy, (Vuelve el tono trágico) pero aguantaré hasta mi último aliento.",
            beatId: "tit-1"
          },
          {
            id: "tit-rose-5",
            type: "line",
            speaker: "ROSE",
            text: "Jack, no pienses en lo que está pasando, vamos a intentar pensar en otra cosa…",
            beatId: "tit-1"
          },
          {
            id: "jack-5",
            type: "line",
            speaker: "JACK",
            text: "Tienes razón, pensemos en otra cosa.",
            beatId: "tit-1"
          },
          {
            id: "tit-rose-6",
            type: "line",
            speaker: "ROSE",
            text: "(Cambia a tono alegre) ¡Juguemos al veo-veo!",
            beatId: "tit-1"
          },
          {
            id: "jack-6",
            type: "line",
            speaker: "JACK",
            text: "¿Jugar al veo-veo? (Sin muchas ganas de jugar) ¡Venga empieza!",
            beatId: "tit-1"
          },
          {
            id: "tit-rose-7",
            type: "line",
            speaker: "ROSE",
            text: "Veo-veo…",
            beatId: "tit-2"
          },
          {
            id: "jack-7",
            type: "line",
            speaker: "JACK",
            cueContext: "1ª Ronda del Veo-Veo (Empieza Rose buscando la letra \"M\")",
            text: "Que ves…",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-8",
            type: "line",
            speaker: "ROSE",
            text: "Una cosita…",
            beatId: "tit-2"
          },
          {
            id: "jack-8",
            type: "line",
            speaker: "JACK",
            cueContext: "1ª Ronda del Veo-Veo (Rose: \"Veo-veo...\" / Jack: \"Que ves...\")",
            text: "Y que cosita es…",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-9",
            type: "line",
            speaker: "ROSE",
            text: "Empieza por la letrita… “M”.",
            beatId: "tit-2"
          },
          {
            id: "jack-9",
            type: "line",
            speaker: "JACK",
            cueContext: "1ª Ronda del Veo-Veo (Turno de adivinar Jack)",
            text: "Umm… ¡Mar!",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-10",
            type: "line",
            speaker: "ROSE",
            text: "(Como una niña chica canturreando) Sí, sí, sí, eso sí si si, eso sí, si si, es así. Muy bien. Con la uña voy a ir marcando en la tabla los puntos. 1 punto para Jack. ¡Qué divertido, Jack! Es una velada maravillosa. Tú, yo, las estrellas, el mar (suena otra vez el silbato), el señor del silbato, 1.500 cadáveres flotando en el agua, en fin… ¡Qué más podemos pedir…!",
            beatId: "tit-2"
          },
          {
            id: "jack-10",
            type: "line",
            speaker: "JACK",
            text: "¿Comida china?",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-11",
            type: "line",
            speaker: "ROSE",
            text: "¿Comida china? ¡Anda ya! Como vamos a pedir comida china en medio del océano.",
            beatId: "tit-2"
          },
          {
            id: "jack-11",
            type: "line",
            speaker: "JACK",
            text: "¡Los chinos están por todas partes…! Aunque, yo prefiero un gazpacho… ¡Ojalá! Tuviéramos un vasito de gazpacho…",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-12",
            type: "line",
            speaker: "ROSE",
            text: "Ay, sí. Bien fresquito… que rico…",
            beatId: "tit-2"
          },
          {
            id: "jack-12",
            type: "line",
            speaker: "JACK",
            text: "Bueno, ahora que lo dices… fresquito… ahora mismo no me apetece. En ese caso, preferiría una sopita de ajo bien calentita.",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-13",
            type: "line",
            speaker: "ROSE",
            text: "¿Ajo? ¿Te gusta el ajo? ¡Qué asco!",
            beatId: "tit-2"
          },
          {
            id: "jack-13",
            type: "line",
            speaker: "JACK",
            text: "¡Que dices! Si el ajo es lo mejor. Y, como el ajo de Santaella…, ningún otro.",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-14",
            type: "line",
            speaker: "ROSE",
            text: "¡Ay! ¡Venga Jack, déjate de pegos y sigamos jugando! ¡Te toca a ti!",
            beatId: "tit-2"
          },
          {
            id: "jack-14",
            type: "line",
            speaker: "JACK",
            text: "Vale… (Sin ganas) Veo- veo…",
            beatId: "tit-2"
          },
          {
            id: "tit-rose-15",
            type: "line",
            speaker: "ROSE",
            text: "Que ves…",
            beatId: "tit-3"
          },
          {
            id: "jack-15",
            type: "line",
            speaker: "JACK",
            cueContext: "2ª Ronda del Veo-Veo (Empieza Jack: \"Vale... Veo-veo...\")",
            text: "Una cosita…",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-16",
            type: "line",
            speaker: "ROSE",
            text: "Y que cosita es…",
            beatId: "tit-3"
          },
          {
            id: "jack-16",
            type: "line",
            speaker: "JACK",
            cueContext: "2ª Ronda del Veo-Veo (Jack: \"Una cosita...\" / Rose pregunta qué es)",
            text: "Empieza por la letrita… “H”.",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-17",
            type: "line",
            speaker: "ROSE",
            text: "(Piensa) Umm… ¡Hospital!",
            beatId: "tit-3"
          },
          {
            id: "jack-17",
            type: "line",
            speaker: "JACK",
            cueContext: "2ª Ronda del Veo-Veo (1er intento de Rose con la \"H\")",
            text: "¿Tú ves por aquí algún hospital?",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-18",
            type: "line",
            speaker: "ROSE",
            text: "¡Ah! ¡Claro, tienes razón! Umm… ¡Helicóptero!",
            beatId: "tit-3"
          },
          {
            id: "jack-18",
            type: "line",
            speaker: "JACK",
            text: "¿Helic… qué?",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-19",
            type: "line",
            speaker: "ROSE",
            text: "¡Helicóptero!",
            beatId: "tit-3"
          },
          {
            id: "jack-19",
            type: "line",
            speaker: "JACK",
            cueContext: "2ª Ronda del Veo-Veo (Rose repite \"Helicóptero\")",
            text: "¡Eso no se ha inventado todavía!",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-20",
            type: "line",
            speaker: "ROSE",
            text: "¡Es verdad! Jo, pues ahora mismo no caigo.",
            beatId: "tit-3"
          },
          {
            id: "jack-20",
            type: "line",
            speaker: "JACK",
            text: "¿Te quedas por tonta?",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-21",
            type: "line",
            speaker: "ROSE",
            text: "¡No, no, no! Espera, que seguro que la sé. (Piensa de nuevo) Umm… ¿Hielo?",
            beatId: "tit-3"
          },
          {
            id: "jack-21",
            type: "line",
            speaker: "JACK",
            text: "¡Sí! ¡Por fin!",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-22",
            type: "line",
            speaker: "ROSE",
            text: "¡Bien! Puntito para la nena. (Raya con la uña en la madera)",
            beatId: "tit-3"
          },
          {
            id: "jack-22",
            type: "line",
            speaker: "JACK",
            text: "Cariño, creo que no me apetece seguir jugando, se me están congelando los dedos de los pies, y mira que yo soy de los que les sudan mucho los pies, pero claro en estas condiciones…",
            beatId: "tit-3"
          },
          {
            id: "tit-rose-23",
            type: "line",
            speaker: "ROSE",
            text: "No pienses en eso. Patalea, muévelos.",
            beatId: "tit-4"
          },
          {
            id: "jack-23",
            type: "line",
            speaker: "JACK",
            text: "Con las botas es difícil.",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-24",
            type: "line",
            speaker: "ROSE",
            text: "¡Quítatelas! Estarás muchísimo mejor. (Fantaseando) ¡Ay! Cuando lleguemos a casa, nos daremos…",
            beatId: "tit-4"
          },
          {
            id: "jack-24",
            type: "line",
            speaker: "JACK",
            text: "(Cortándola) ¿Qué casa? Porque yo no tengo casa. No sé si te lo había dicho. Vivo con dos colegas de okupas en una chabola. No tenemos ni agua ni luz, porque vendimos todas las tuberías y el cableado de la instalación eléctrica.",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-25",
            type: "line",
            speaker: "ROSE",
            text: "¡Ah! (Con recelo) No, no me lo habías dicho, (ilusionada) pero no te preocupes, iremos a casa de mi madre.",
            beatId: "tit-4"
          },
          {
            id: "jack-25",
            type: "line",
            speaker: "JACK",
            text: "¿Con tu madre? Prefiero ahogarme.",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-26",
            type: "line",
            speaker: "ROSE",
            text: "¡Jack!",
            beatId: "tit-4"
          },
          {
            id: "jack-26",
            type: "line",
            speaker: "JACK",
            cueContext: "Justo después de decir Jack: \"¿Con tu madre? Prefiero ahogarme.\"",
            text: "¡Es verdad! Tu madre me odia. Es que, no soy lo suficientemente bueno para su hija.",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-27",
            type: "line",
            speaker: "ROSE",
            text: "¡No digas tonterías! Mi madre es muy exigente, pero cuando te conozca, ya verás cómo cambia de opinión. Bueno, pues eso, que cuando lleguemos a casa, nos daremos un baño calentito, tan caliente, que nos dolerá el cuerpo.",
            beatId: "tit-4"
          },
          {
            id: "jack-27",
            type: "line",
            speaker: "JACK",
            text: "Es decir, como ahora, pero al revés, ¿no?",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-28",
            type: "line",
            speaker: "ROSE",
            text: "¡No! ¡Será mucho mejor!",
            beatId: "tit-4"
          },
          {
            id: "jack-28",
            type: "line",
            speaker: "JACK",
            text: "Yo, la verdad, es que ahora mismo, no puedo pensar en otra cosa, que no sea en el frío.",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-29",
            type: "line",
            speaker: "ROSE",
            text: "¡No te quejes tanto, Jack! Por lo menos, nosotros seguimos vivos, no puede decir lo mismo toda esa gente (señalando al público. Se oye el silbato de nuevo, pero cada vez más débil) Bueno, él también sigue vivo (señalando a un lateral) ¡Que tío más cansino! (A voces) ¡Eh! ¡El del silbato! ¡Muérete ya, pesao!",
            beatId: "tit-4"
          },
          {
            id: "jack-29",
            type: "line",
            speaker: "JACK",
            text: "¿Qué hora será, Rose?",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-30",
            type: "line",
            speaker: "ROSE",
            text: "¡Pues ni idea!",
            beatId: "tit-4"
          },
          {
            id: "tit-stage-3",
            type: "stage",
            speaker: "ACOTACIÓN",
            text: "(Entra Mary nadando cruzando el escenario)",
            beatId: "tit-4"
          },
          {
            id: "tit-mary-1",
            type: "line",
            speaker: "MARY",
            text: "¡Las 4 de la mañana!",
            beatId: "tit-4"
          },
          {
            id: "jack-30",
            type: "line",
            speaker: "JACK",
            text: "¿Todavía? ¡qué noche más larga! Gracias.",
            beatId: "tit-4"
          },
          {
            id: "tit-mary-2",
            type: "line",
            speaker: "MARY",
            text: "¡De nada! (sale)",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-31",
            type: "line",
            speaker: "ROSE",
            text: "¿Por qué preguntas? ¿Qué te pasa?",
            beatId: "tit-4"
          },
          {
            id: "jack-31",
            type: "line",
            speaker: "JACK",
            text: "¡Que sigo tiritando del frío! A ver si amanece y, con los rayos del sol, entro un poco en calor.",
            beatId: "tit-4"
          },
          {
            id: "tit-rose-32",
            type: "line",
            speaker: "ROSE",
            text: "¡Ya te lo he dicho, piensa en otra cosa!",
            beatId: "tit-5"
          },
          {
            id: "jack-32",
            type: "line",
            speaker: "JACK",
            text: "¡Cucha la tía! (A Rose) ¡Claro, como tú no estás dentro del agua…! ¡Nos ha jodío…! Déjame que me suba a la tabla. Ahí cabemos los dos.",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-33",
            type: "line",
            speaker: "ROSE",
            text: "(Mintiendo descaradamente) ¡No, Jack! Esto es muy pequeño y no cabemos los dos.",
            beatId: "tit-5"
          },
          {
            id: "jack-33",
            type: "line",
            speaker: "JACK",
            text: "¡Sí que cabemos!",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-34",
            type: "line",
            speaker: "ROSE",
            text: "¡No, Jack! Y quiero que sepas, que esto me duele más que a ti…",
            beatId: "tit-5"
          },
          {
            id: "jack-34",
            type: "line",
            speaker: "JACK",
            text: "(Cortándola) ¡Ya, ya, ya…!",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-35",
            type: "line",
            speaker: "ROSE",
            text: "¡Fuiste tú, el que te empeñaste en que me subiera a la tabla, así que ahora…!",
            beatId: "tit-5"
          },
          {
            id: "jack-35",
            type: "line",
            speaker: "JACK",
            text: "¡Bueno, déjalo! Tampoco vamos a estar ahora discutiendo… pero que en la tabla cabemos los dos, y lo sabe todo el mundo.",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-36",
            type: "line",
            speaker: "ROSE",
            text: "No te enfades cariño. Tú eres fuerte, además… ¿quién va a hacerme lo mismo que en la escena del coche cuando lleguemos a casa? ¿Quién? ¿Eh? ¿Quién?",
            beatId: "tit-5"
          },
          {
            id: "jack-36",
            type: "line",
            speaker: "JACK",
            text: "(Sonriendo de medio lado) ¡Yo tonta!",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-37",
            type: "line",
            speaker: "ROSE",
            text: "(Como a un bebé) ¡Ay mi niño bonito, madre mía! ¿Quién se lo va comer? ¿Quién?",
            beatId: "tit-5"
          },
          {
            id: "jack-37",
            type: "line",
            speaker: "JACK",
            text: "(Envalentonado) ¡Yo te lo voy a comer! ¡YO!",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-38",
            type: "line",
            speaker: "ROSE",
            text: "(Sonrojándose) ¡Jack! Que puede oírte alguien (Suena por última vez el silbato, pero muy flojito) El del silbato, por ejemplo.",
            beatId: "tit-5"
          },
          {
            id: "jack-38",
            type: "line",
            speaker: "JACK",
            text: "(Tiritando mucho) ¡Rose tengo frío, mucho frío!",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-39",
            type: "line",
            speaker: "ROSE",
            text: "Jack, ¿qué le dice una barra de pan a otra barra?",
            beatId: "tit-5"
          },
          {
            id: "jack-39",
            type: "line",
            speaker: "JACK",
            text: "Pues no sé…",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-40",
            type: "line",
            speaker: "ROSE",
            text: "¡Te presento a una amiga!",
            beatId: "tit-5"
          },
          {
            id: "jack-40",
            type: "line",
            speaker: "JACK",
            text: "Rose no tiene ninguna gracia.",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-41",
            type: "line",
            speaker: "ROSE",
            text: "¡Pues yo me meo!",
            beatId: "tit-5"
          },
          {
            id: "jack-41",
            type: "line",
            speaker: "JACK",
            text: "¡Ay! ¡Sí! ¡Mea encima de mí! ¡Qué entre en calor!",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-42",
            type: "line",
            speaker: "ROSE",
            text: "¡Qué asco, Jack! ¡Lluvias doradas en esta película, no! ¿¡Eh!?",
            beatId: "tit-5"
          },
          {
            id: "jack-42",
            type: "line",
            speaker: "JACK",
            text: "Ya he dejado de sentir las piernas. Pronto me llegará al corazón… y…",
            beatId: "tit-5"
          },
          {
            id: "tit-rose-43",
            type: "line",
            speaker: "ROSE",
            text: "(Cantando) “Corazón, congeladooooo. Colorante, estabilizantes, azúcar, sal y vinagre. Corazón, congeladooooo. Colorante, estabilizantes…”",
            beatId: "tit-6"
          },
          {
            id: "jack-43",
            type: "line",
            speaker: "JACK",
            text: "(Algo mosqueado) ¡Eres tan graciosa…!",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-44",
            type: "line",
            speaker: "ROSE",
            text: "Es por pasar el tiempo entretenidos… No te lo tomes a mal. Seguro que muy pronto vienen a buscarnos.",
            beatId: "tit-6"
          },
          {
            id: "jack-44",
            type: "line",
            speaker: "JACK",
            text: "(Mosqueado de verdad) Llevas repitiendo eso desde que comenzamos la escena. ¡Que no va a venir nadie a por nosotros! Además, el silbato ya no se oye.",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-45",
            type: "line",
            speaker: "ROSE",
            text: "Habrá muerto.",
            beatId: "tit-6"
          },
          {
            id: "jack-45",
            type: "line",
            speaker: "JACK",
            text: "¡Era nuestra salvación!",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-46",
            type: "line",
            speaker: "ROSE",
            text: "Habrá que pensar alguna manera de hacernos oír… (Piensa)",
            beatId: "tit-6"
          },
          {
            id: "jack-46",
            type: "line",
            speaker: "JACK",
            text: "Pues…",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-47",
            type: "line",
            speaker: "ROSE",
            text: "¡Ya lo tengo! Cuando los escuchemos, lo único que tenemos que hacer es cantar.",
            beatId: "tit-6"
          },
          {
            id: "jack-47",
            type: "line",
            speaker: "JACK",
            text: "¿Cantar?",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-48",
            type: "line",
            speaker: "ROSE",
            text: "¡Sí! (Suena la canción del fresquibiris. En un momento de la canción aparecen disfrazas de pescados dos niños) “La mar está fresquibiris, fresquibiris, fresquibiris. Y da muchos gustibiris, gustibiris nadar. Si se sabe el truquibiris, truquibiris, truquibiris. El truco tan sencillo de flotar. Nos mete en las olibilis, olibilis, olibilis, Y en ello está el pusibilis, pusibilis verdad. Pues buscan las cosquibiris, cosquibiris, cosquibiris. Y dan la sensación de acariciar.” (Se repite otra vez las dos estrofas)",
            beatId: "tit-6"
          },
          {
            id: "jack-48",
            type: "line",
            speaker: "JACK",
            cueContext: "Suena la canción del \"fresquibiris\" con dos niños disfrazados de pescados",
            text: "¡Bravo! ¡Bravo! (Jack aplaude, mientras se hunde y sale a flote) ¡Qué bien cantas! ¿Haces todo igual de bien?",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-49",
            type: "line",
            speaker: "ROSE",
            text: "¡Todo, todo, no! Cocinar se me da de pena, pero puedo aprender a cocinar para ti.",
            beatId: "tit-6"
          },
          {
            id: "jack-49",
            type: "line",
            speaker: "JACK",
            text: "¡Me encantaría!",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-50",
            type: "line",
            speaker: "ROSE",
            text: "¡Ya me lo estoy imaginando, Jack! “Yo, en casa, preparando la comida, limpiando la casa y planchando las camisas de mi maridito en…”",
            beatId: "tit-6"
          },
          {
            id: "jack-50",
            type: "line",
            speaker: "JACK",
            text: "(cortándola) …En ropa interior, ¿no?",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-51",
            type: "line",
            speaker: "ROSE",
            text: "¿En ropa interior? ¡No, no, no! ¿Qué dirían nuestros hijos al ver a su madre en paños menores…?",
            beatId: "tit-6"
          },
          {
            id: "jack-51",
            type: "line",
            speaker: "JACK",
            text: "¿Hijos?",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-52",
            type: "line",
            speaker: "ROSE",
            text: "¡Sí, hijos! 4 o 5. Me encantan los niños y sé, que seré una gran madre.",
            beatId: "tit-6"
          },
          {
            id: "jack-52",
            type: "line",
            speaker: "JACK",
            text: "Pues entonces… tenemos un problema.",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-53",
            type: "line",
            speaker: "ROSE",
            text: "¿Qué problema? ¡Jack, no me asustes!",
            beatId: "tit-6"
          },
          {
            id: "jack-53",
            type: "line",
            speaker: "JACK",
            text: "¡Pues que, no siento nada de tetillas para abajo! ¡No sé si mi cuerpo sigue ahí o ha sido devorado por los tiburones! ¡NO SIENTO NADA ROSE!",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-54",
            type: "line",
            speaker: "ROSE",
            text: "(Muy asustada) ¿Cómo? (Se asoma un poco y ve el cuerpo) ¡Ay! Sí, lo tienes, lo tienes. No te ha devorado nadie.",
            beatId: "tit-6"
          },
          {
            id: "jack-54",
            type: "line",
            speaker: "JACK",
            text: "¡Menos mal!",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-55",
            type: "line",
            speaker: "ROSE",
            text: "¿Tampoco sientes la… la… pichurrilla?",
            beatId: "tit-6"
          },
          {
            id: "jack-55",
            type: "line",
            speaker: "JACK",
            text: "¡Tampoco!",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-56",
            type: "line",
            speaker: "ROSE",
            text: "¡Ay Dios mío!",
            beatId: "tit-6"
          },
          {
            id: "jack-56",
            type: "line",
            speaker: "JACK",
            cueContext: "Final de la escena · Después Rose te empuja la cabeza hacia abajo",
            text: "¡No creo que…!",
            beatId: "tit-6"
          },
          {
            id: "tit-rose-57",
            type: "line",
            speaker: "ROSE",
            text: "¡Pues mira! ¿Sabes lo que te digo? ¡Que si no te funciona el chisme… a tomar por culo! (Le quita las manos de la tabla y lo ahoga empujándole la cabeza para abajo) (A voces) ¡Hola! ¡Me oye alguien! ¡Eooooo! ¡Que yo en la película sobrevivo! (Se tumba bocarriba en la tabla y se escucha un silbato) ¡Menos mal! (Apagón y telón)",
            beatId: "tit-6"
          }
        ]
      }
    ]
  };

  root.ALUCINE_SCRIPT = ALUCINE_SCRIPT;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = ALUCINE_SCRIPT;
  }
})(typeof window !== "undefined" ? window : globalThis);
