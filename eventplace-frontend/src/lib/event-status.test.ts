import { describe, expect, it } from 'vitest'
import { publicStatus } from './event-status'

const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString()

describe('publicStatus', () => {
  it('evento com término no passado aparece encerrado, mesmo sem ser finalizado', () => {
    expect(publicStatus('WILL_HAPPEN', hoursFromNow(-1))).toBe('FINISHED')
    expect(publicStatus('ONGOING', hoursFromNow(-1))).toBe('FINISHED')
  })

  it('evento que ainda não terminou mantém o status salvo', () => {
    expect(publicStatus('WILL_HAPPEN', hoursFromNow(5))).toBe('WILL_HAPPEN')
    expect(publicStatus('ONGOING', hoursFromNow(5))).toBe('ONGOING')
  })
})
