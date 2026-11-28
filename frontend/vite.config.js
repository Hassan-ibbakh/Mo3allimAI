import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/app/',
  server: {
    // Ecoute sur toutes les interfaces (pas seulement 127.0.0.1) pour que le
    // tunnel ngrok puisse relayer le trafic vers ce serveur de dev.
    host: true,
    // Vite bloque par defaut les requetes dont le header "Host" n'est pas
    // localhost (protection anti DNS-rebinding). On autorise donc les
    // domaines ngrok, sinon le tunnel affiche "Blocked request".
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.io'],
  },
})