import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
    plugins: [react()],
    build: {
        assetsDir: 'static',
        rollupOptions: {
            output: {
                manualChunks: {
                    react: ['react', 'react-dom', 'react-router-dom']
                }
            }
        }
    },
    server: {
        proxy: {
            '/api': 'http://localhost:5000',
            '/uploads': 'http://localhost:5000'
        }
    }
})
