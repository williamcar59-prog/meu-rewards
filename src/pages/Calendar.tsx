// Página: Calendário — check-in diário + relatório mensal (fecha no dia 1, ciclo do Game Pass)

import { useState } from 'react'
import { useStore } from '../store'
import { CheckInModal } from '../components/CheckInModal'
import { MiniTrophy, PuzzleTrophy } from '../components/PuzzleTrophy'
import { IconCheck, IconChevron } from '../components/Icons'
import { fmtPoints, StatCard } from '../components/ui'
import {
  checkedInOn,
  currentBalance,
  dailyGain,
  monthLabelPt,
  monthlyReport,
  monthBounds,
  nextMonth,
  openDays,
  prevMonth,
  redemptionsBetween,
  redemptionsOn,
  streakOf,
  trophyDays,
  weekReport,
} from '../utils/calc'
import { addDays, fmtDateShort, isoToDate, todayISO, weekStart } from '../utils/dates'
import { PLAN_LABELS } from '../data/rewardsTable'

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const pad = (n: number) => String(n).padStart(2, '0')

function buildGrid(year: number, month: number): (string | null)[] {
  const days = new Date(year, month, 0).getDate()
  const firstDow = new Date(year, month - 1, 1).getDay() // 0 = domingo
  const offset = (firstDow + 6) % 7 // segunda = 0
  const cells: (string | null)[] = []
  for (let i = 0; i < offset; i++) cells.push(null)
  for (let d = 1; d <= days; d++) cells.push(`${year}-${pad(month)}-${pad(d)}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function CalendarPage() {
  const { data } = useStore()
  const now = new Date()
  const [accountId, setAccountId] = useState(data.accounts[0]?.id ?? '')
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [checkDate, setCheckDate] = useState<string | null>(null)

  if (data.accounts.length === 0) {
    return (
      <div>
        <h1 className="page-title">Calendário</h1>
        <div className="card">
          <p className="muted">Crie uma conta em Configurações para começar a fazer check-in.</p>
        </div>
      </div>
    )
  }

  const account = data.accounts.find((a) => a.id === accountId) ?? data.accounts[0]
  const accId = account.id
  const today = todayISO()
  const { first: monthFirst, last: monthLast } = monthBounds(year, month)
  const report = monthlyReport(data, accId, year, month)
  const monthRedemptions = redemptionsBetween(data, accId, monthFirst, monthLast)
  const streak = streakOf(data, accId)
  const cells = buildGrid(year, month)
  const trophyDates = trophyDays(data, accId)
  const openMap = openDays(data, accId) // dias em aberto → saldo estimado
  const monthTrophies = [...trophyDates].filter((d) => d >= monthFirst && d <= monthLast).length

  // semana atual (segunda a domingo) e comparação com a anterior
  const weekFirst = weekStart(today)
  const wk = weekReport(data, accId, weekFirst)
  const wkPrev = weekReport(data, accId, addDays(weekFirst, -7))
  const wkDiff = wk.net - wkPrev.net
  const wkPct = wkPrev.net !== 0 ? Math.round((wkDiff / Math.abs(wkPrev.net)) * 100) : null

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1
  const canGoNext = !isCurrentMonth

  const goPrev = () => {
    const p = prevMonth(year, month)
    setYear(p.year)
    setMonth(p.month)
  }
  const goNext = () => {
    if (!canGoNext) return
    const n = nextMonth(year, month)
    setYear(n.year)
    setMonth(n.month)
  }

  return (
    <div>
      <div className="flex-between">
        <div>
          <h1 className="page-title">Calendário</h1>
          <p className="page-sub">
            Check-in diário e relatório do mês — o ciclo fecha no dia 1, quando o Game Pass renova.
          </p>
        </div>
        <button className="btn primary" onClick={() => setCheckDate(today)}>
          <IconCheck size={16} /> Check-in de hoje
        </button>
      </div>

      {data.accounts.length > 1 && (
        <div className="tabs" style={{ marginTop: 8 }}>
          {data.accounts.map((a) => (
            <button
              key={a.id}
              className={`tab${a.id === accId ? ' active' : ''}`}
              onClick={() => setAccountId(a.id)}
            >
              {a.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-2 section-gap" style={{ alignItems: 'start' }}>
        {/* ---------------- Calendário ---------------- */}
        <div>
        <div className="card">
          <div className="flex-between">
            <h3 className="mt-0 mb-0" style={{ textTransform: 'capitalize' }}>
              {monthLabelPt(year, month)}
            </h3>
            <div className="row" style={{ flex: 'none', gap: 6 }}>
              <button className="btn small" onClick={goPrev} aria-label="Mês anterior">
                <IconChevron size={14} dir="left" />
              </button>
              <button className="btn small" onClick={goNext} disabled={!canGoNext} aria-label="Próximo mês">
                <IconChevron size={14} dir="right" />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 12 }}>
            {WEEKDAYS.map((w) => (
              <div key={w} className="muted" style={{ textAlign: 'center', fontSize: 11, fontWeight: 600 }}>
                {w}
              </div>
            ))}
            {cells.map((iso, i) => {
              if (!iso) return <div key={`e${i}`} />
              const done = checkedInOn(data, accId, iso)
              const future = iso > today
              const isToday = iso === today
              const check = data.checkIns.find((c) => c.accountId === accId && c.date === iso)
              const redeemed = redemptionsOn(data, accId, iso)
              const gain = dailyGain(data, accId, iso)
              const trophy = trophyDates.has(iso)
              const openEst = !done && !future ? openMap.get(iso) : undefined
              const tips: string[] = []
              if (done)
                tips.push(
                  `Ganho do dia: ${gain !== null && gain >= 0 ? '+' : ''}${fmtPoints(gain ?? 0)} pts`,
                )
              if (openEst !== undefined)
                tips.push(
                  `Dia em aberto · saldo estimado: ${fmtPoints(openEst)} pts — toque para preencher`,
                )
              if (redeemed > 0) tips.push(`Resgate de ${fmtPoints(redeemed)} pontos`)
              if (trophy) tips.push('Troféu fechado! +1.000 pts')
              return (
                <button
                  key={iso}
                  disabled={future}
                  onClick={() => setCheckDate(iso)}
                  title={tips.length > 0 ? tips.join(' · ') : undefined}
                  style={{
                    border:
                      openEst !== undefined && redeemed === 0
                        ? '1px dashed var(--warning)'
                        : `1px solid ${
                            redeemed > 0
                              ? 'var(--danger)'
                              : isToday
                                ? 'var(--accent)'
                                : 'var(--border)'
                          }`,
                    background: done
                      ? 'color-mix(in srgb, var(--success) 14%, transparent)'
                      : redeemed > 0
                        ? 'color-mix(in srgb, var(--danger) 10%, transparent)'
                        : openEst !== undefined
                          ? 'color-mix(in srgb, var(--warning) 12%, transparent)'
                          : 'var(--bg-card)',
                    borderRadius: 8,
                    padding: '6px 2px',
                    cursor: future ? 'default' : 'pointer',
                    opacity: future ? 0.4 : 1,
                    font: 'inherit',
                    color: 'inherit',
                    minHeight: 54,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: isToday ? 700 : 500 }}>
                    {Number(iso.slice(8))}
                  </span>
                  {done && (
                    <span
                      style={{
                        fontSize: 10,
                        lineHeight: 1,
                        fontWeight: 700,
                        color:
                          (gain ?? 0) > 0
                            ? 'var(--success)'
                            : (gain ?? 0) < 0
                              ? 'var(--danger)'
                              : 'var(--text-secondary)',
                      }}
                    >
                      {(gain ?? 0) > 0 ? '+' : ''}
                      {fmtPoints(gain ?? 0)}
                    </span>
                  )}
                  {!done && openEst !== undefined && (
                    <span
                      style={{
                        fontSize: 9,
                        lineHeight: 1,
                        fontWeight: 700,
                        letterSpacing: 0.2,
                        color: 'var(--warning)',
                      }}
                    >
                      aberto
                    </span>
                  )}
                  {(check?.pieces ?? 0) > 0 && (
                    <span style={{ fontSize: 10, lineHeight: 1 }}>🧩 {check!.pieces}</span>
                  )}
                  {trophy && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 2,
                        fontSize: 10,
                        lineHeight: 1,
                        fontWeight: 700,
                      }}
                      title="Troféu fechado! +1.000 pts"
                    >
                      <MiniTrophy size={13} /> +1.000
                    </span>
                  )}
                  {redeemed > 0 && (
                    <span
                      style={{
                        fontSize: 10,
                        lineHeight: 1,
                        fontWeight: 700,
                        color: 'var(--danger)',
                      }}
                    >
                      🎁 −{fmtPoints(redeemed)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div
            className="muted"
            style={{ marginTop: 10, marginBottom: 0, display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 12 }}
          >
            <span>Verde = check-in feito</span>
            <span style={{ color: 'var(--warning)' }}>tracejado = dia em aberto</span>
            <span style={{ color: 'var(--success)' }}>±n = ganho do dia</span>
            <span>🧩 = peças do dia</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MiniTrophy size={13} /> = troféu fechado (+1.000)
            </span>
            <span style={{ color: 'var(--danger)' }}>🎁 = resgate</span>
          </div>
          <p className="muted" style={{ marginTop: 6, marginBottom: 0 }}>
            Toque em um dia para registrar ou editar o check-in — dias em aberto já abrem com saldo
            estimado.
          </p>
        </div>

        <YearHeatmap accountId={accId} onPick={(iso) => setCheckDate(iso)} />
        </div>

        {/* ---------------- Relatório mensal ---------------- */}
        <div>
          <div className="card">
            <div className="flex-between">
              <h3 className="mt-0 mb-0">Esta semana</h3>
              <span className="muted" style={{ fontSize: 12, flex: 'none' }}>
                {fmtDateShort(weekFirst)} – {fmtDateShort(addDays(weekFirst, 6))}
              </span>
            </div>
            <div style={{ textAlign: 'center', margin: '14px 0 4px' }}>
              <div
                className="stat-value"
                style={{
                  fontSize: 38,
                  color: wk.net >= 0 ? 'var(--success)' : 'var(--danger)',
                }}
              >
                {wk.net >= 0 ? '+' : ''}
                {fmtPoints(wk.net)}
              </div>
              <div className="muted" style={{ fontSize: 13 }}>
                pontos na semana · {wk.daysChecked}/7 dias com check-in
              </div>
            </div>
            <p className="muted" style={{ marginBottom: 0, textAlign: 'center' }}>
              vs semana anterior:{' '}
              {wkPrev.net === 0
                ? `${wkDiff >= 0 ? '+' : ''}${fmtPoints(wkDiff)} pts`
                : `${(wkPct ?? 0) >= 0 ? '+' : ''}${wkPct}%`}
            </p>
          </div>

          <div className="card section-gap">
            <div className="flex-between">
              <h3 className="mt-0 mb-0">Relatório do mês</h3>
              <span className="pill">{PLAN_LABELS[account.plan]}</span>
            </div>

            <div style={{ textAlign: 'center', margin: '16px 0 6px' }}>
              <div className="muted" style={{ fontSize: 13 }}>
                Ganho líquido do mês
              </div>
              <div
                className="stat-value"
                style={{ fontSize: 42, color: report.netEarned >= 0 ? 'var(--success)' : 'var(--danger)' }}
              >
                {report.netEarned >= 0 ? '+' : ''}
                {fmtPoints(report.netEarned)}
              </div>
              <div className="muted" style={{ fontSize: 13 }}>
                pontos obtidos mesmo resgatando
              </div>
            </div>

            <div className="grid grid-3">
              <div style={{ textAlign: 'center' }}>
                <div className="stat-label">Saldo inicial</div>
                <strong>{fmtPoints(report.startBalance)}</strong>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div className="stat-label">Saldo final</div>
                <strong>{fmtPoints(report.endBalance)}</strong>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div className="stat-label">Resgatado</div>
                <strong>{fmtPoints(report.redeemed)}</strong>
              </div>
            </div>

            <p className="muted" style={{ marginBottom: 0, marginTop: 12 }}>
              {report.daysChecked} dia(s) com check-in · 🧩 {report.pieces} peça(s) no mês
              {monthTrophies > 0 && (
                <>
                  {' · '}
                  <MiniTrophy size={13} /> {monthTrophies} troféu(s) fechado(s)
                </>
              )}
            </p>

            {monthRedemptions.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div className="stat-label" style={{ marginBottom: 4 }}>
                  Resgates do mês
                </div>
                {monthRedemptions.map((r) => (
                  <div key={r.id} className="entry" style={{ padding: '6px 0' }}>
                    <span className="entry-points neg">−{fmtPoints(r.points)}</span>
                    <span className="entry-label">
                      <strong>{r.usedFor}</strong>
                    </span>
                    <span className="entry-date">
                      {r.date.split('-').reverse().join('/')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="section-gap">
            <PuzzleTrophy accountId={accId} />
          </div>

          <div className="grid grid-2 section-gap">
            <StatCard label="Saldo atual" value={fmtPoints(currentBalance(data, accId))} sub="pontos" />
            <StatCard
              label="Sequência"
              value={`${streak.current}`}
              sub={`dias ${streak.todayDone ? '🔥' : '(falta hoje!)'} · recorde ${streak.best} 🏆`}
            />
          </div>

          <div className="card section-gap">
            <h3>Check-ins recentes</h3>
            <RecentCheckIns accountId={accId} />
          </div>
        </div>
      </div>

      {checkDate && (
        <CheckInModal
          accountId={accId}
          date={checkDate}
          estimated={openMap.get(checkDate)}
          onClose={() => setCheckDate(null)}
        />
      )}
    </div>
  )
}

function RecentCheckIns({ accountId }: { accountId: string }) {
  const { data, deleteCheckIn } = useStore()
  const trophies = trophyDays(data, accountId)
  const list = data.checkIns
    .filter((c) => c.accountId === accountId)
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 14)

  if (list.length === 0) {
    return <p className="muted">Nenhum check-in ainda. Registre o saldo do dia!</p>
  }

  return (
    <div>
      {list.map((c) => {
        const gain = dailyGain(data, accountId, c.date) ?? 0
        return (
          <div key={c.id} className="entry" title={`Saldo no dia: ${fmtPoints(c.balance)} pts`}>
            <span className={`entry-points ${gain >= 0 ? 'pos' : 'neg'}`}>
              {gain > 0 ? '+' : ''}
              {fmtPoints(gain)}
            </span>
            <span className="entry-label">
              {c.date.split('-').reverse().join('/')}
              {(c.pieces ?? 0) > 0 && <span className="muted"> · 🧩 {c.pieces}</span>}
              {trophies.has(c.date) && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    marginLeft: 6,
                    fontWeight: 700,
                  }}
                  title="Troféu fechado! +1.000 pts"
                >
                  <MiniTrophy size={13} /> +1.000
                </span>
              )}
            </span>
            <button
              className="btn icon-only small"
              title="Excluir"
              onClick={() => deleteCheckIn(c.id)}
              style={{ color: 'var(--danger)' }}
            >
              🗑
            </button>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------- Heatmap do ano

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const DIAS_LABEL = ['Seg', 'Qua', 'Sex'] // rótulos exibidos na lateral

/** Visão anual estilo GitHub: cor por ganho do dia, troféu com anel azul. */
function YearHeatmap({
  accountId,
  onPick,
}: {
  accountId: string
  onPick: (iso: string) => void
}) {
  const { data } = useStore()
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const today = todayISO()
  const trophies = trophyDays(data, accountId)

  // alinha 1º de janeiro à coluna da segunda-feira
  const jan1 = `${year}-01-01`
  const dec31 = `${year}-12-31`
  const pad = (new Date(year, 0, 1).getDay() + 6) % 7
  const cells: (string | null)[] = Array(pad).fill(null)
  let cursor = jan1
  while (cursor <= dec31) {
    cells.push(cursor)
    cursor = addDays(cursor, 1)
  }
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (string | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))

  // rótulos de mês: coluna da semana em que cai o dia 1
  const monthCols: { m: number; col: number }[] = []
  weeks.forEach((week, w) => {
    const first = week.find((iso) => iso !== null && iso.slice(8) === '01')
    if (first) monthCols.push({ m: Number(first.slice(5, 7)) - 1, col: w + 1 })
  })

  const levelOf = (iso: string): number => {
    if (!checkedInOn(data, accountId, iso)) return -1
    const g = dailyGain(data, accountId, iso) ?? 0
    if (g <= 0) return 0
    if (g < 75) return 1
    if (g < 150) return 2
    return 3
  }

  const titleOf = (iso: string) => {
    const parts = [iso.split('-').reverse().join('/')]
    if (!checkedInOn(data, accountId, iso)) {
      parts.push('sem check-in')
    } else {
      const g = dailyGain(data, accountId, iso) ?? 0
      parts.push(`ganho ${g > 0 ? '+' : ''}${fmtPoints(g)} pts`)
      const c = data.checkIns.find((x) => x.accountId === accountId && x.date === iso)
      if (c && (c.pieces ?? 0) > 0) parts.push(`🧩 ${c.pieces}`)
    }
    const redeemed = redemptionsOn(data, accountId, iso)
    if (redeemed > 0) parts.push(`🎁 resgate ${fmtPoints(redeemed)}`)
    if (trophies.has(iso)) parts.push('🏆 troféu fechado! +1.000')
    return parts.join(' · ')
  }

  return (
    <div className="card section-gap">
      <div className="flex-between">
        <h3 className="mt-0 mb-0">Ano {year}</h3>
        <div className="row" style={{ flex: 'none', gap: 6 }}>
          <button className="btn small" onClick={() => setYear((y) => y - 1)} aria-label="Ano anterior">
            <IconChevron size={14} dir="left" />
          </button>
          <button
            className="btn small"
            onClick={() => setYear((y) => y + 1)}
            disabled={year >= currentYear}
            aria-label="Próximo ano"
          >
            <IconChevron size={14} dir="right" />
          </button>
        </div>
      </div>

      <div className="heat-scroll">
        <div className="heat-grid" style={{ gridTemplateColumns: `28px repeat(${weeks.length}, 11px)` }}>
          {monthCols.map(({ m, col }) => (
            <div key={m} className="heat-month" style={{ gridColumn: col + 1, gridRow: 1 }}>
              {MESES[m]}
            </div>
          ))}
          {DIAS_LABEL.map((lbl, i) => (
            <div key={lbl} className="heat-daylabel" style={{ gridColumn: 1, gridRow: 2 + i * 2 }}>
              {lbl}
            </div>
          ))}
          {cells.map((iso, i) => {
            if (!iso) return null
            const lv = levelOf(iso)
            const future = iso > today
            const trof = trophies.has(iso)
            const weekday = (isoToDate(iso).getDay() + 6) % 7
            return (
              <div
                key={iso}
                className={[
                  'heat-cell',
                  lv >= 0 ? `g${lv}` : '',
                  trof ? 'trophy' : '',
                  !future ? 'pick' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  gridRow: 2 + weekday,
                  gridColumn: 2 + Math.floor(i / 7),
                  opacity: future ? 0.35 : 1,
                }}
                title={titleOf(iso)}
                onClick={future ? undefined : () => onPick(iso)}
              />
            )
          })}
        </div>
      </div>

      <div className="heat-legend muted">
        <span className="heat-key">
          <i className="heat-cell" /> sem check-in
        </span>
        <span className="heat-key">
          <i className="heat-cell g0" /> sem ganho
        </span>
        <span className="heat-key">
          <i className="heat-cell g1" /> pouco
        </span>
        <span className="heat-key">
          <i className="heat-cell g2" /> médio
        </span>
        <span className="heat-key">
          <i className="heat-cell g3" /> muito
        </span>
        <span className="heat-key">
          <i className="heat-cell g3 trophy" /> 🏆 troféu
        </span>
      </div>
      <p className="muted" style={{ marginTop: 8, marginBottom: 0 }}>
        Toque em um dia para abrir o check-in dele.
      </p>
    </div>
  )
}
