// Valores de resgate do cartão Xbox (Microsoft Rewards BR, consulta em 03/11/2026)
// Usados no conversor da página Resgates e nas metas de resgate por conta.

export const GIFT_CARDS = [
  { label: 'Cartão R$ 5', reais: 5, points: 1120 },
  { label: 'Cartão R$ 15', reais: 15, points: 2840 },
  { label: 'Cartão R$ 30', reais: 30, points: 5680 },
]

// Personalizado: a cada 1 real usado são 172,1 pontos
export const CUSTOM_POINTS_PER_REAL = 172.1
export const CUSTOM_MIN_REAIS = 25
export const CUSTOM_MAX_REAIS = 350
