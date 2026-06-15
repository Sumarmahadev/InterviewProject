import { useQuery } from '@tanstack/react-query'
import { bookingsApi } from '../api/bookings'

const WINDOW_MS = 2 * 60 * 60 * 1000 // 2 hour window

export function useActiveCall() {
  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings-active'],
    queryFn:  () => bookingsApi.list({}).then(r => r.data),
    refetchInterval: 10000, // poll every 10 seconds
  })

  const now = Date.now()

  const active = bookings.find(b => {
    const t    = new Date(b.scheduled_at).getTime()
    const diff = t - now
    return (
      diff <= 15 * 60 * 1000 &&   // starts within 15 min OR already started
      diff >= -WINDOW_MS &&        // not more than 2 hours ago
      ['pending', 'confirmed'].includes(b.status)
    )
  })

  return active || null
}
