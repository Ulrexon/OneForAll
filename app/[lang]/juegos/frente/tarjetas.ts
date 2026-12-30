export type Tarjeta = { texto: string; tema: 'biblia' | 'iglesia' };

// Palabras cortas que conoce todo el mundo, también quien viene a la iglesia por primera vez
const BIBLIA = [
  'Noé', 'El arca', 'El arcoíris', 'La paloma', 'Adán', 'Eva', 'La serpiente', 'La fruta prohibida', 'La torre de Babel', 'Abraham',
  'Moisés', 'El faraón', 'El mar Rojo', 'Las ranas', 'Los diez mandamientos', 'El desierto', 'Sansón', 'David', 'Goliat', 'La honda',
  'El rey Salomón', 'La reina Ester', 'Daniel', 'El león', 'Jonás', 'La ballena', 'María', 'José', 'El ángel', 'La estrella de Belén',
  'El pesebre', 'Los pastores', 'Los Reyes Magos', 'El camello', 'El burro', 'La oveja', 'El cordero', 'Juan el Bautista', 'Pedro', 'Judas',
  'El gallo', 'La barca', 'El pescador', 'Los panes y los peces', 'Zaqueo', 'Lázaro', 'El ciego', 'El hijo pródigo', 'El soldado romano', 'La corona de espinas',
  'La cruz', 'La tumba vacía',
];
const IGLESIA = [
  'La Biblia', 'El pastor', 'El micrófono', 'La guitarra', 'La batería', 'El piano', 'El coro', 'Los aplausos', 'La ofrenda', 'La oración',
  'El bautismo', 'La Santa Cena', 'La boda', 'El campamento', 'Un abrazo', 'El café', 'La siesta', 'Llegar tarde', 'El móvil', 'La foto de grupo',
  'Las uvas', 'Las campanadas', 'El turrón', 'El villancico', 'Los regalos', 'Los fuegos artificiales',
];

export const TARJETAS: Tarjeta[] = [
  ...BIBLIA.map((texto): Tarjeta => ({ texto, tema: 'biblia' })),
  ...IGLESIA.map((texto): Tarjeta => ({ texto, tema: 'iglesia' })),
];
