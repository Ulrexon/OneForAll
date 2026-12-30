import Link from 'next/link';

const JUEGOS = [
  {
    ruta: 'rosco',
    nombre: 'El Rosco Bíblico',
    texto: 'Dos participantes, un rosco de la A a la Z para cada uno y un presentador que lo lleva todo desde el móvil.',
  },
];

export default async function JuegosPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#0a1030] text-white">
      <div className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="text-5xl font-extrabold tracking-tight [font-stretch:115%]">Juegos</h1>
        <ul className="mt-10 grid gap-4">
          {JUEGOS.map(j => (
            <li key={j.ruta}>
              <Link href={`/${lang}/juegos/${j.ruta}`} className="block rounded-2xl bg-[#16205a] p-6 outline-none transition-colors hover:bg-[#1d2a72] focus-visible:ring-4 focus-visible:ring-[#ff9f1c]">
                <h2 className="text-2xl font-bold">{j.nombre}</h2>
                <p className="mt-2 max-w-prose text-[#c5ceff]">{j.texto}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
