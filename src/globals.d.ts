// Tipos das globais definidas no build (vite.config.ts → define)

declare const __APP_VERSION__: string
declare const __BUILD_TIME__: string

// Módulo virtual do vite-plugin-pwa (registro do service worker)
declare module 'virtual:pwa-register' {
  export interface RegisterSWOptions {
    immediate?: boolean
    onNeedRefresh?: () => void
    onOfflineReady?: () => void
    onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void
    onRegisterError?: (error: unknown) => void
  }
  export function registerSW(options?: RegisterSWOptions): (reloadPage?: boolean) => Promise<void>
}
