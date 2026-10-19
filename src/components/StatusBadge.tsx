const tones: Record<string, 'ok' | 'warn' | 'bad' | 'info' | 'muted'> = {
  // concluído / ativo
  PAID: 'ok', active: 'ok', ACTIVE: 'ok', ISSUED: 'ok', CONFIRMED: 'ok', MATCHED: 'ok', IMPORTED: 'ok',
  CONVERTED: 'ok', APPROVED: 'info', READY: 'info', READY_TO_IMPORT: 'info', XML_AVAILABLE: 'info', true: 'ok',
  // em andamento
  PENDING: 'warn', PARTIALLY_PAID: 'warn', DUE_TODAY: 'warn', QUEUED: 'warn', UNMATCHED: 'warn', prospect: 'info',
  PAUSED: 'warn', WAITING_XML: 'warn', DETECTED: 'info', VALIDATING: 'warn', IMPORTING: 'warn',
  PENDING_MAPPING: 'warn', SUPPLIER_PENDING: 'warn', ITEM_MAPPING_PENDING: 'warn', REVIEW_REQUIRED: 'warn',
  // problema / encerrado
  OVERDUE: 'bad', ERROR: 'bad', REVERSED: 'bad', CANCELLED: 'muted', inactive: 'muted', false: 'muted',
  IGNORED: 'muted', SKIPPED: 'muted', DRAFT: 'muted',
}

export function StatusBadge({ value, label }: { value: string | boolean | null | undefined; label?: string }) {
  const key = String(value)
  const text = label ?? (value === true ? 'Ativo' : value === false ? 'Inativo' : key)
  return <span className={`status status--${tones[key] ?? 'muted'}`}>{text}</span>
}
