export const dietName: Record<string, string> = { any: 'Any diet', vegan: 'Vegan', veg: 'Vegetarian', non_veg: 'Non-veg', mixed: 'Mixed' }
export const storageName: Record<string, string> = { hot: 'Kept hot', room: 'Room temperature', chilled: 'Chilled', frozen: 'Frozen' }
export const roleName: Record<string, string> = { donor: 'Kitchen', receiver: 'Organisation', customer: 'Customer', courier: 'Courier', admin: 'Admin' }

export const rupees = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100)

export const when = (ms: number) => {
  const d = new Date(ms)
  const clock = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  return d.toDateString() === new Date().toDateString() ? clock : `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${clock}`
}

export const lasts = (minutes: number) => {
  if (minutes <= 0) return 'Time is up'
  if (minutes < 60) return `${minutes} min left`
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min ` : ''}left`
  return `${Math.floor(minutes / 1440)} days left`
}

export const plural = (n: number, one: string) => `${n.toLocaleString('en-IN')} ${one}${n === 1 ? '' : 's'}`

/** Value for a datetime-local input, in the viewer's own time zone. */
export const toInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
export const fromInput = (v: string) => new Date(v).getTime()
