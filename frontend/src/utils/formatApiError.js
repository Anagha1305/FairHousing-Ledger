export function formatApiError(detail, fallback) {
  if (typeof detail === 'string' && detail.trim()) return detail

  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) => {
      if (typeof item === 'string') return [item]
      if (!item || typeof item.msg !== 'string') return []
      const field = Array.isArray(item.loc)
        ? item.loc.filter(part => typeof part === 'string' && part !== 'body').join(' · ').replaceAll('_', ' ')
        : ''
      return [field ? `${field}: ${item.msg}` : item.msg]
    })
    if (messages.length) return messages.join(' ')
  }

  if (detail && typeof detail.msg === 'string') return detail.msg
  return fallback
}
