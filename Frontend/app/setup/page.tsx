import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import SetupClient from './setup-client';

interface SetupPageProps {
  searchParams: Promise<{ device_id?: string }>;
}

export default async function SetupPage({ searchParams }: SetupPageProps) {
  const params = await searchParams;
  const deviceId = params.device_id;

  // Se não há device_id, mostrar erro
  if (!deviceId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-900 to-black px-4">
        <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center">
          <h1 className="text-2xl font-bold text-red-400">QR Code Inválido</h1>
          <p className="mt-4 text-white/70">
            Este link não contém um identificador de dispositivo válido. Por favor, digitalize
            novamente o QR Code na caixa do seu dispositivo EmpatIA.
          </p>
        </div>
      </div>
    );
  }

  // Verificar autenticação
  const session = await auth();

  // Se não autenticado, redirecionar para login com callback para esta página
  if (!session?.user?.email) {
    const callbackUrl = encodeURIComponent(`/setup?device_id=${deviceId}`);
    redirect(`/login?callbackUrl=${callbackUrl}`);
  }

  // Utilizador autenticado - mostrar interface de setup
  return (
    <SetupClient
      deviceId={deviceId}
      userEmail={session.user.email}
      userName={session.user.name || 'Utilizador'}
    />
  );
}
