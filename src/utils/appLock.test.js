import { describe, expect, it } from 'vitest'
import { createAppPinRecord, verifyAppPin } from './appLock.js'

describe('app PIN lock', () => {
  it('verifies the correct PIN and rejects a different PIN', async () => {
    const record = await createAppPinRecord('4826')

    await expect(verifyAppPin('4826', record)).resolves.toBe(true)
    await expect(verifyAppPin('1234', record)).resolves.toBe(false)
  })

  it('requires a 4 to 6 digit PIN', async () => {
    await expect(createAppPinRecord('123')).rejects.toThrow('Choose a PIN with 4 to 6 digits.')
    await expect(createAppPinRecord('12a4')).rejects.toThrow('Choose a PIN with 4 to 6 digits.')
  })
})
