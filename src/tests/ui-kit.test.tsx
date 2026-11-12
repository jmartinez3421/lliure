import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import i18n from '@/app/i18n'
import { ListRow } from '@/components/ui/ListRow'
import { SearchField } from '@/components/ui/SearchField'
import { ScreenHeader } from '@/components/ui/ScreenHeader'
import { Tag } from '@/components/ui/Tag'

beforeEach(async () => {
  await i18n.changeLanguage('es')
})

describe('ScreenHeader', () => {
  it('renders the title as the page heading', () => {
    render(
      <MemoryRouter>
        <ScreenHeader title="Ejercicios" description="118 ejercicios" />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'Ejercicios' }),
    ).toBeInTheDocument()
    expect(screen.getByText('118 ejercicios')).toBeInTheDocument()
  })

  it('renders the action next to the title', () => {
    render(
      <MemoryRouter>
        <ScreenHeader title="Rutinas" action={<a href="/x">Nueva</a>} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Nueva' })).toBeInTheDocument()
  })
})

describe('SearchField', () => {
  it('reports what the user types', async () => {
    const onChange = vi.fn()
    render(
      <SearchField
        value=""
        onChange={onChange}
        placeholder="Buscar"
        label="Buscar ejercicio"
      />,
    )
    await userEvent.type(screen.getByRole('searchbox'), 'cadera')
    expect(onChange).toHaveBeenCalled()
  })

  it('clears the query with its button', async () => {
    const onChange = vi.fn()
    render(
      <SearchField
        value="cadera"
        onChange={onChange}
        placeholder="Buscar"
        label="Buscar ejercicio"
      />,
    )
    await userEvent.click(
      screen.getByRole('button', { name: /borrar búsqueda/i }),
    )
    expect(onChange).toHaveBeenCalledWith('')
  })
})

describe('ListRow', () => {
  it('renders a link with title and meta', () => {
    render(
      <MemoryRouter>
        <ListRow to="/exercises/x" title="Sentadilla" meta="6 min" />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: /Sentadilla/ })
    expect(link).toHaveAttribute('href', '/exercises/x')
    expect(screen.getByText('6 min')).toBeInTheDocument()
  })

  it('keeps the trailing action outside the link', () => {
    render(
      <MemoryRouter>
        <ListRow
          to="/exercises/x"
          title="Sentadilla"
          trailing={
            <button type="button" aria-label="Favorito">
              ★
            </button>
          }
        />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link')
    expect(within(link).queryByRole('button')).toBeNull()
    expect(screen.getByRole('button', { name: 'Favorito' })).toBeInTheDocument()
  })

  it('renders a button row when given onPress', async () => {
    const onPress = vi.fn()
    render(<ListRow onPress={onPress} title="Respirar" meta="3 min" />)
    await userEvent.click(screen.getByRole('button', { name: /Respirar/ }))
    expect(onPress).toHaveBeenCalledTimes(1)
  })
})

describe('Tag', () => {
  it('renders its label', () => {
    render(<Tag tone="accent">Cadera</Tag>)
    expect(screen.getByText('Cadera')).toBeInTheDocument()
  })
})
