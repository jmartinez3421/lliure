import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { NumberInput } from '@/components/ui/NumberInput'

function Harness() {
  const [value, setValue] = useState(2)
  return (
    <div>
      <label htmlFor="n">Valor</label>
      <NumberInput id="n" value={value} onChange={setValue} min={0} max={10} />
      <output data-testid="value">{value}</output>
    </div>
  )
}

describe('NumberInput', () => {
  it('permite vaciar el campo y escribir un valor nuevo', async () => {
    render(<Harness />)
    const input = screen.getByLabelText('Valor') as HTMLInputElement
    expect(input.value).toBe('2')

    await userEvent.clear(input)
    // El campo queda vacío y no se compromete un 0.
    expect(input.value).toBe('')
    expect(screen.getByTestId('value')).toHaveTextContent('2')

    await userEvent.type(input, '5')
    expect(input.value).toBe('5')
    expect(screen.getByTestId('value')).toHaveTextContent('5')
  })

  it('restaura el último valor válido al salir con el campo vacío', async () => {
    render(<Harness />)
    const input = screen.getByLabelText('Valor') as HTMLInputElement

    await userEvent.clear(input)
    await userEvent.tab()

    expect(input.value).toBe('2')
    expect(screen.getByTestId('value')).toHaveTextContent('2')
  })
})
