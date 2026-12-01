// Aviso de nova versão do PWA: detecta o service worker atualizado e mostra
// um banner "Nova versão disponível — atualizar". Substitui o autoUpdate,
// que trocava o app sozinho e deixava a versão velha presa no cache.

import { useEffect, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'

export function UpdateBanner() {
  const [updateReady, setUpdateReady] = useState(false)
  const [applying, setApplying] = useState(false)
  const updateRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null)

  useEffect(() => {
    updateRef.current = registerSW({
      immediate: true,
      onNeedRefresh: () => setUpdateReady(true),
    })
  }, [])

  if (!updateReady) return null

  return (
    <div className="update-banner" role="status">
      <span>🔄 Nova versão disponível</span>
      <div className="row" style={{ flex: 'none', gap: 8 }}>
        <button
          className="btn small primary"
          disabled={applying}
          onClick={() => {
            setApplying(true)
            // ativa o SW novo (SKIP_WAITING) e recarrega a página
            void updateRef.current?.(true)
          }}
        >
          {applying ? 'Atualizando…' : 'Atualizar'}
        </button>
        <button className="btn small" onClick={() => setUpdateReady(false)}>
          Depois
        </button>
      </div>
    </div>
  )
}
