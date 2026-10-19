import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.SUMAD_API_TARGET || 'https://sumad.devmais.com'

  return {
    plugins: [react()],
    server: {
      // Em dev, /api vai para o backend Django pelo próprio Vite. Para o navegador
      // tudo é mesma origem (localhost), então o cookie de sessão e o csrftoken
      // funcionam sem CORS. Em produção o front é servido no mesmo domínio da API.
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          secure: true,
          cookieDomainRewrite: { '*': '' },
          configure: (proxy) => {
            // O CsrfViewMiddleware do Django compara Origin/Referer com o host em HTTPS.
            proxy.on('proxyReq', (req) => {
              if (req.getHeader('origin')) req.setHeader('origin', target)
              req.setHeader('referer', `${target}/`)
            })
          },
        },
      },
    },
  }
})
