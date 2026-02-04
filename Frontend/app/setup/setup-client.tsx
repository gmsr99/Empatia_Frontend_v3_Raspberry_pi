'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Check, CheckCircle, Copy, Loader2, Wifi } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SetupClientProps {
  deviceId: string;
  userEmail: string;
  userName: string;
}

type SetupStep = 'registering' | 'registered' | 'instructions' | 'connecting' | 'error';

export default function SetupClient({ deviceId, userEmail, userName }: SetupClientProps) {
  const [step, setStep] = useState<SetupStep>('registering');
  const [userToken, setUserToken] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const registerDevice = useCallback(async () => {
    try {
      const response = await fetch('/api/devices/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device_id: deviceId }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Erro ao registar dispositivo');
        setStep('error');
        return;
      }

      setUserToken(data.user_token);
      setStep('registered');
    } catch {
      setError('Erro de ligação. Por favor tente novamente.');
      setStep('error');
    }
  }, [deviceId]);

  // Registar dispositivo automaticamente ao carregar
  useEffect(() => {
    registerDevice();
  }, [registerDevice]);

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // URL para redirecionar para a Raspberry Pi
  const piConfigUrl = `http://192.168.4.1/?token=${encodeURIComponent(userToken)}&user_id=${encodeURIComponent(userEmail)}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black px-4 py-8">
      <div className="mx-auto max-w-lg">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="bg-brand-signature/20 border-brand-signature/30 mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border">
            <Wifi className="text-brand-signature h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">Configurar EmpatIA</h1>
          <p className="mt-2 text-white/60">Olá {userName}, vamos configurar o seu dispositivo</p>
        </div>

        {/* Device Info */}
        <div className="mb-6 rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-white/40">ID do Dispositivo</span>
            <code className="rounded bg-white/10 px-2 py-1 font-mono text-sm text-white/80">
              {deviceId}
            </code>
          </div>
        </div>

        {/* Step: Registering */}
        {step === 'registering' && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-white/40" />
            <h2 className="mt-4 text-lg font-semibold text-white">A registar dispositivo...</h2>
            <p className="mt-2 text-sm text-white/60">A associar este dispositivo à sua conta</p>
          </div>
        )}

        {/* Step: Error */}
        {step === 'error' && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
            <h2 className="mt-4 text-lg font-semibold text-red-400">Erro no Registo</h2>
            <p className="mt-2 text-sm text-white/60">{error}</p>
            <Button
              onClick={registerDevice}
              className="bg-brand-signature hover:bg-brand-signature/90 mt-6 text-white"
            >
              Tentar Novamente
            </Button>
          </div>
        )}

        {/* Step: Registered */}
        {step === 'registered' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-green-500/20 bg-green-500/10 p-6 text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-green-400" />
              <h2 className="mt-4 text-lg font-semibold text-green-400">Dispositivo Registado!</h2>
              <p className="mt-2 text-sm text-white/60">
                O seu dispositivo EmpatIA foi associado à sua conta com sucesso.
              </p>
            </div>

            <Button
              onClick={() => setStep('instructions')}
              className="bg-brand-signature hover:bg-brand-signature/90 w-full text-white"
            >
              Continuar Configuração
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Step: Instructions */}
        {step === 'instructions' && (
          <div className="space-y-6">
            {/* Important Notice */}
            <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-yellow-400" />
                <div>
                  <h3 className="font-semibold text-yellow-400">Importante</h3>
                  <p className="mt-1 text-sm text-white/70">
                    Ao mudar para a rede Wi-Fi do dispositivo, vai perder temporariamente a ligação
                    à internet. <strong>Guarde estas instruções</strong> antes de continuar.
                  </p>
                </div>
              </div>
            </div>

            {/* Step by Step Instructions */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h2 className="mb-6 text-lg font-semibold text-white">Próximos Passos</h2>

              <div className="space-y-6">
                {/* Step 1 */}
                <div className="flex gap-4">
                  <div className="bg-brand-signature flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
                    1
                  </div>
                  <div>
                    <h3 className="font-medium text-white">Ligue o dispositivo EmpatIA</h3>
                    <p className="mt-1 text-sm text-white/60">
                      Conecte o dispositivo à corrente e aguarde cerca de 30 segundos até a luz
                      indicadora ficar estável.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4">
                  <div className="bg-brand-signature flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
                    2
                  </div>
                  <div>
                    <h3 className="font-medium text-white">
                      Conecte-se à rede Wi-Fi do dispositivo
                    </h3>
                    <p className="mt-1 text-sm text-white/60">
                      Abra as definições de Wi-Fi do seu telemóvel e conecte-se a:
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <code className="flex-1 rounded-lg bg-white/10 px-4 py-3 font-mono text-lg font-semibold text-white">
                        EmpatIA_Setup
                      </code>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard('EmpatIA_Setup')}
                        className="shrink-0"
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-white/40">
                      Palavra-passe: <strong>empatia123</strong> (se pedida)
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4">
                  <div className="bg-brand-signature flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
                    3
                  </div>
                  <div>
                    <h3 className="font-medium text-white">Aceda à página de configuração</h3>
                    <p className="mt-1 text-sm text-white/60">
                      Depois de conectar ao Wi-Fi, abra o browser e aceda a:
                    </p>
                    <div className="mt-3 space-y-2">
                      <code className="block rounded-lg bg-white/10 px-4 py-3 font-mono text-sm break-all text-white/80">
                        {piConfigUrl}
                      </code>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(piConfigUrl)}
                        className="w-full"
                      >
                        {copied ? (
                          <Check className="mr-2 h-4 w-4" />
                        ) : (
                          <Copy className="mr-2 h-4 w-4" />
                        )}
                        Copiar Link Completo
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="flex gap-4">
                  <div className="bg-brand-signature flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
                    4
                  </div>
                  <div>
                    <h3 className="font-medium text-white">Configure a sua rede Wi-Fi</h3>
                    <p className="mt-1 text-sm text-white/60">
                      Na página que abrir, selecione a sua rede Wi-Fi doméstica e introduza a
                      palavra-passe. O dispositivo vai reiniciar automaticamente e conectar-se.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Access Section */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="mb-4 font-semibold text-white">Acesso Rápido</h3>
              <p className="mb-4 text-sm text-white/60">
                Se já está conectado à rede <strong>EmpatIA_Setup</strong>, clique no botão abaixo:
              </p>
              <a
                href={piConfigUrl}
                className="bg-brand-signature hover:bg-brand-signature/90 flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold tracking-wider text-white uppercase transition-colors"
              >
                <Wifi className="h-4 w-4" />
                Abrir Configuração do Dispositivo
              </a>
            </div>

            {/* Token Info (for debugging/support) */}
            <details className="rounded-xl border border-white/10 bg-white/5">
              <summary className="cursor-pointer px-4 py-3 text-sm text-white/40">
                Informação técnica (para suporte)
              </summary>
              <div className="border-t border-white/10 px-4 py-3">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-white/40">Device ID:</span>
                    <code className="text-white/60">{deviceId}</code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">User ID:</span>
                    <code className="text-white/60">{userEmail}</code>
                  </div>
                  <div>
                    <span className="text-white/40">Token:</span>
                    <code className="mt-1 block break-all text-white/60">
                      {userToken.slice(0, 50)}...
                    </code>
                  </div>
                </div>
              </div>
            </details>
          </div>
        )}

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-white/30">
          Precisa de ajuda? Contacte-nos em suporte@empatia-portugal.pt
        </p>
      </div>
    </div>
  );
}
