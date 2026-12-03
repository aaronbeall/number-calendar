import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import './styles/swipe-animations.css'
import App from './App.tsx'
import { ThemeProvider } from './components/ThemeProvider'
import { UiPrefsEffects } from './components/UiPrefsEffects'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initInstallPrompt } from './features/pwa/install'

initInstallPrompt()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60 * 24 * 365, // 1 year
      gcTime: 1000 * 60 * 60 * 24, // 1 day
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchInterval: false,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <UiPrefsEffects />
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)
