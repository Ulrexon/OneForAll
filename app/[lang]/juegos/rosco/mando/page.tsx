import { redirect } from 'next/navigation';

// El navegador conserva el código que va detrás de la almohadilla
export default async function MandoRoscoPage({ params }: { params: Promise<{ lang: string }> }) {
  redirect(`/${(await params).lang}/juegos/mando`);
}
