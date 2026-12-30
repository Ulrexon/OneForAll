import { redirect } from 'next/navigation';

// Dirección de cuando el rosco era el único juego
export default async function RoscoPage({ params }: { params: Promise<{ lang: string }> }) {
  redirect(`/${(await params).lang}/juegos`);
}
