import { useEffect, useRef } from 'react';
import { loadGoogleScript } from './loadGoogleScript';

/** Largura do botão no cartão de login de desktop. */
const BUTTON_MAX_WIDTH = 370;

type GoogleLoginButtonProps = {
  onSuccess: (idToken: string) => void;
  onError: () => void;
};

export function GoogleLoginButton({ onSuccess, onError }: GoogleLoginButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) {
      onError();
      return;
    }

    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) {
              onSuccess(response.credential);
            } else {
              onError();
            }
          },
        });

        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          // O Google desenha o botão com largura fixa: em telas estreitas, ela
          // acompanha o cartão para o botão não passar da borda.
          width: Math.min(BUTTON_MAX_WIDTH, containerRef.current.offsetWidth || BUTTON_MAX_WIDTH),
        });
      })
      .catch(() => {
        if (!cancelled) onError();
      });

    return () => {
      cancelled = true;
    };
  }, [onSuccess, onError]);

  return <div ref={containerRef} className="w-full" />;
}
