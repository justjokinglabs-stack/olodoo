import { describe, expect, it } from 'vitest'
import { joinUrl, roomCodeFromPath } from './routes'

describe('room routes (P2.17)', () => {
  it('reads the code from the address, keeping letters and digits only', () => {
    expect(roomCodeFromPath('/join/abcd')).toBe('ABCD')
    expect(roomCodeFromPath('/room/HS%3CBA')).toBe('HS3CBA')
    expect(roomCodeFromPath('/tv/ABCD/')).toBe('ABCD')
    expect(roomCodeFromPath('/join')).toBe('')
    expect(roomCodeFromPath('/join/ABCDEFGHIJ')).toBe('ABCDEFGH')
  })

  it('invites point at /join/<code>', () => {
    expect(joinUrl('https://olodo.example', 'ABCD')).toBe('https://olodo.example/join/ABCD')
  })
})
