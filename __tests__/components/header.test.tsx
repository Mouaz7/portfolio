import { act, fireEvent, render, screen } from '@/tests/test-utils'
import Header from '@/components/navigation/Header'

describe('Header Component', () => {
  it('renders navigation links', () => {
    render(<Header />)

    // Check if navigation links are present (using getAllByText for multiple matches)
    expect(screen.getAllByText(/home/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/projects/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/skills/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/journey/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/contact/i).length).toBeGreaterThan(0)
  })

  it('renders the Mouaz logo', () => {
    render(<Header />)
    const logos = screen.getAllByRole('img', { name: 'Mouaz' })
    expect(logos.length).toBeGreaterThan(0)
  })

  it('marks Home as the current page without a decorative marker', () => {
    render(<Header />)

    for (const homeButton of screen.getAllByRole('link', { name: 'Home' })) {
      expect(homeButton).toHaveAttribute('aria-current', 'page')
      expect(homeButton.querySelector('.site-header-active-line')).not.toBeInTheDocument()
    }
  })
})

describe('Mobile menu', () => {
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })

  it('makes the page behind it inert while it is open', () => {
    const { container } = render(
      <div>
        <Header />
        <main data-testid="page">content</main>
      </div>,
    )
    const page = screen.getByTestId('page')
    const opener = screen.getByRole('button', { name: 'Open menu' })

    fireEvent.click(opener)
    expect(page).toHaveAttribute('inert')
    expect(opener.closest('[inert]')).not.toBeNull()
    expect(container.querySelector('#mobile-menu')).not.toHaveAttribute('inert')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(page).not.toHaveAttribute('inert')
    expect(opener.closest('[inert]')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('moves focus to the current page link when the window grows past the breakpoint', () => {
    let notify: ((event: { matches: boolean }) => void) | undefined
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => {
        if (query === '(min-width: 900px)') notify = listener
      },
      removeEventListener: jest.fn(),
    })) as unknown as typeof window.matchMedia
    const { container } = render(<Header />)

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    act(() => notify?.({ matches: true }))

    expect(container.querySelector('.site-header-nav [aria-current="page"]')).toHaveFocus()
  })
})
