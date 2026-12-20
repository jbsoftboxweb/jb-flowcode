import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // This must match your GitHub repository name.
  // For a repository named jb-flowcode, use /jb-flowcode/
  base: '/jb-flowcode/'
})
