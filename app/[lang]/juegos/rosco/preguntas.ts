// Los dos roscos, letra a letra. En cada letra, las dos preguntas son del mismo tipo
// (empieza por / contiene) y de la misma dificultad (1 = muy conocida, 2 = hay que saber algo más),
// para que ninguno de los dos participantes salga con ventaja.
// Citas según la Reina-Valera 1960.

export type Pregunta = {
  texto: string;
  respuesta: string;
  cita: string;
  // Otras respuestas que también se pueden dar por buenas
  acepta?: string;
};

export type ParDePreguntas = {
  letra: string;
  tipo: 'empieza' | 'contiene';
  nivel: 1 | 2;
  roscos: [Pregunta, Pregunta];
};

export const PREGUNTAS: ParDePreguntas[] = [
  {
    letra: 'A', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Hermano de Moisés y primer sumo sacerdote de Israel.', respuesta: 'Aarón', cita: 'Éxodo 28:1' },
      { texto: 'Patriarca al que Dios prometió una descendencia tan numerosa como las estrellas.', respuesta: 'Abraham', cita: 'Génesis 15:5', acepta: 'Abram' },
    ],
  },
  {
    letra: 'B', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Preso al que el pueblo pidió soltar en lugar de Jesús.', respuesta: 'Barrabás', cita: 'Juan 18:40' },
      { texto: 'Ciudad cuya torre quedó sin terminar porque Dios confundió las lenguas.', respuesta: 'Babel', cita: 'Génesis 11:9' },
    ],
  },
  {
    letra: 'C', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Centurión de Cesarea que recibió el evangelio junto con los de su casa.', respuesta: 'Cornelio', cita: 'Hechos 10' },
      { texto: 'Espía de la tribu de Judá que animó al pueblo a conquistar la tierra prometida.', respuesta: 'Caleb', cita: 'Números 13:6, 30' },
    ],
  },
  {
    letra: 'D', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Profeta que pasó una noche en el foso de los leones.', respuesta: 'Daniel', cita: 'Daniel 6:16-23' },
      { texto: 'Pastor de ovejas que derribó a un gigante con una honda y una piedra.', respuesta: 'David', cita: '1 Samuel 17:49-50' },
    ],
  },
  {
    letra: 'E', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Reina judía que arriesgó su vida para salvar a su pueblo del plan de Amán.', respuesta: 'Ester', cita: 'Ester 4:16' },
      { texto: 'Hermano gemelo de Jacob que vendió su primogenitura por un guiso.', respuesta: 'Esaú', cita: 'Génesis 25:29-34' },
    ],
  },
  {
    letra: 'F', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Título del rey de Egipto que no quería dejar salir a Israel.', respuesta: 'Faraón', cita: 'Éxodo 5:2' },
      { texto: 'Según Hebreos, es «la certeza de lo que se espera, la convicción de lo que no se ve».', respuesta: 'Fe', cita: 'Hebreos 11:1' },
    ],
  },
  {
    letra: 'G', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Juez que venció a los madianitas con solo trescientos hombres.', respuesta: 'Gedeón', cita: 'Jueces 7:7' },
      { texto: 'Nombre hebreo del Lugar de la Calavera, donde crucificaron a Jesús.', respuesta: 'Gólgota', cita: 'Juan 19:17' },
    ],
  },
  {
    letra: 'H', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Rey que mandó matar a los niños de Belén.', respuesta: 'Herodes', cita: 'Mateo 2:16' },
      { texto: 'Libro del Nuevo Testamento que narra los primeros años de la iglesia.', respuesta: 'Hechos', cita: 'Hechos 1:1-8', acepta: 'Hechos de los Apóstoles' },
    ],
  },
  {
    letra: 'I', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Hijo de Agar, la sierva egipcia de Sara.', respuesta: 'Ismael', cita: 'Génesis 16:15' },
      { texto: 'Profeta que escribió: «Mas él herido fue por nuestras rebeliones».', respuesta: 'Isaías', cita: 'Isaías 53:5' },
    ],
  },
  {
    letra: 'J', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Profeta que estuvo tres días y tres noches en el vientre de un gran pez.', respuesta: 'Jonás', cita: 'Jonás 1:17' },
      { texto: 'Sucesor de Moisés que guio al pueblo en la conquista de Jericó.', respuesta: 'Josué', cita: 'Josué 6' },
    ],
  },
  {
    letra: 'L', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Amigo de Jesús que llevaba cuatro días en el sepulcro cuando Él lo resucitó.', respuesta: 'Lázaro', cita: 'Juan 11:39-44' },
      { texto: 'Médico amado que escribió el tercer evangelio.', respuesta: 'Lucas', cita: 'Colosenses 4:14' },
    ],
  },
  {
    letra: 'M', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Discípulo elegido por suertes para ocupar el lugar de Judas Iscariote.', respuesta: 'Matías', cita: 'Hechos 1:26' },
      { texto: 'Profeta que anunció que el Mesías saldría de Belén.', respuesta: 'Miqueas', cita: 'Miqueas 5:2' },
    ],
  },
  {
    letra: 'N', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Fariseo que visitó a Jesús de noche.', respuesta: 'Nicodemo', cita: 'Juan 3:1-2' },
      { texto: 'Suegra que volvió de Moab a Belén y pidió que la llamaran Mara.', respuesta: 'Noemí', cita: 'Rut 1:20' },
    ],
  },
  {
    letra: 'Ñ', tipo: 'contiene', nivel: 1, roscos: [
      { texto: 'Mala hierba que el enemigo sembró entre el trigo, en una parábola de Jesús.', respuesta: 'Cizaña', cita: 'Mateo 13:25' },
      { texto: 'Con ellos envolvieron a Jesús recién nacido antes de acostarlo en el pesebre.', respuesta: 'Pañales', cita: 'Lucas 2:7' },
    ],
  },
  {
    letra: 'O', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Esclavo por el que Pablo intercedió en su carta a Filemón.', respuesta: 'Onésimo', cita: 'Filemón 10' },
      { texto: 'Profeta que se casó con Gomer, una mujer infiel, por mandato de Dios.', respuesta: 'Oseas', cita: 'Oseas 1:2-3' },
    ],
  },
  {
    letra: 'P', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Gobernador romano que se lavó las manos ante la multitud.', respuesta: 'Pilato', cita: 'Mateo 27:24', acepta: 'Poncio Pilato' },
      { texto: 'Apóstol que negó a Jesús tres veces antes de que cantara el gallo.', respuesta: 'Pedro', cita: 'Lucas 22:61' },
    ],
  },
  {
    letra: 'Q', tipo: 'contiene', nivel: 2, roscos: [
      { texto: 'Rey de Salem y sacerdote del Dios Altísimo.', respuesta: 'Melquisedec', cita: 'Génesis 14:18' },
      { texto: 'Profeta que vio un valle lleno de huesos secos.', respuesta: 'Ezequiel', cita: 'Ezequiel 37:1-2' },
    ],
  },
  {
    letra: 'R', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Mujer de Jericó que escondió a los espías de Israel.', respuesta: 'Rahab', cita: 'Josué 2:1-4' },
      { texto: 'Hija menor de Labán, por la que Jacob trabajó catorce años.', respuesta: 'Raquel', cita: 'Génesis 29:18-30' },
    ],
  },
  {
    letra: 'S', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Juez que perdió su gran fuerza cuando le raparon el cabello.', respuesta: 'Sansón', cita: 'Jueces 16:19' },
      { texto: 'Rey sabio que construyó el templo de Jerusalén.', respuesta: 'Salomón', cita: '1 Reyes 6:1' },
    ],
  },
  {
    letra: 'T', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Joven colaborador de Pablo, hijo de Eunice y nieto de Loida.', respuesta: 'Timoteo', cita: '2 Timoteo 1:5' },
      { texto: 'Ciudad de Cilicia donde nació el apóstol Pablo.', respuesta: 'Tarso', cita: 'Hechos 22:3' },
    ],
  },
  {
    letra: 'U', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Ciudad de los caldeos de la que salieron Taré y su familia hacia Canaán.', respuesta: 'Ur', cita: 'Génesis 11:31' },
      { texto: 'Soldado heteo, marido de Betsabé.', respuesta: 'Urías', cita: '2 Samuel 11:3' },
    ],
  },
  {
    letra: 'V', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Completa el evangelio de Juan: «En el principio era el…».', respuesta: 'Verbo', cita: 'Juan 1:1' },
      { texto: 'Se rasgó en dos en el templo cuando Jesús murió.', respuesta: 'Velo', cita: 'Mateo 27:51' },
    ],
  },
  {
    letra: 'X', tipo: 'contiene', nivel: 1, roscos: [
      { texto: 'Forma de ejecución romana con la que murió Jesús.', respuesta: 'Crucifixión', cita: 'Marcos 15:24-25' },
      { texto: 'Segundo libro de la Biblia.', respuesta: 'Éxodo', cita: 'Éxodo 1:1' },
    ],
  },
  {
    letra: 'Y', tipo: 'empieza', nivel: 1, roscos: [
      { texto: 'Jesús dijo que el suyo es fácil, y ligera su carga.', respuesta: 'Yugo', cita: 'Mateo 11:30' },
      { texto: 'Nombre con el que Dios se presentó desde la zarza ardiente. Son dos palabras.', respuesta: 'Yo soy', cita: 'Éxodo 3:14', acepta: 'Yo soy el que soy' },
    ],
  },
  {
    letra: 'Z', tipo: 'empieza', nivel: 2, roscos: [
      { texto: 'Sacerdote que quedó mudo hasta que nació su hijo, Juan el Bautista.', respuesta: 'Zacarías', cita: 'Lucas 1:13-20' },
      { texto: 'Pescador, padre de los apóstoles Jacobo y Juan.', respuesta: 'Zebedeo', cita: 'Mateo 4:21' },
    ],
  },
];

export const LETRAS = PREGUNTAS.map(p => p.letra);
