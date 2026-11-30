import type { Page } from '@playwright/test';

/** Texto do botão do Google no protótipo (frame "S01 Padrão"). */
export const GOOGLE_BUTTON = 'Entrar com Google';

/** Credencial que o stub devolve, como o Google faz depois da escolha da conta. */
export const GOOGLE_CREDENTIAL = 'credencial-google-e2e';

const GOOGLE_STUB = `
  window.google = {
    accounts: {
      id: {
        initialize: (config) => { window.googleCallback = config.callback; },
        renderButton: (parent) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = ${JSON.stringify(GOOGLE_BUTTON)};
          button.onclick = () =>
            window.googleCallback({ credential: ${JSON.stringify(GOOGLE_CREDENTIAL)} });
          parent.append(button);
        },
        prompt: () => {},
      },
    },
  };
`;

/**
 * Troca o script do Google Identity Services por um stub: um botão que devolve
 * uma credencial de teste. Toda página com a tela de login precisa dele, porque
 * com o client ID de teste o app baixaria o script de verdade, e o teste passaria
 * a depender da rede e do Google.
 */
export async function stubGoogleLogin(page: Page) {
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: GOOGLE_STUB }),
  );
}
