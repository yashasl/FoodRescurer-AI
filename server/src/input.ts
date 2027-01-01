import { z } from 'zod'

export const text = (max: number) => z.string().trim().max(max)
export const place = {
  address: text(200).min(3, 'Enter an address.'),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
}
export const servings = z.number().int().min(1).max(5000)
export const idParam = z.object({ id: z.coerce.number().int().positive() })
export const time = z.number().int().positive()
