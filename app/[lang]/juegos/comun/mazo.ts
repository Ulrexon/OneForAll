export const barajar = <T,>(lista: readonly T[]): T[] => {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [l[i], l[k]] = [l[k], l[i]];
  }
  return l;
};

// Saca `cuantas` al azar sin repetir las de partidas anteriores mientras queden nuevas
export const sacar = (candidatas: readonly number[], usadas: readonly number[], cuantas: number): number[] => {
  const nuevas = barajar(candidatas.filter(i => !usadas.includes(i)));
  const repetidas = barajar(candidatas.filter(i => usadas.includes(i)));
  return [...nuevas, ...repetidas].slice(0, cuantas);
};
