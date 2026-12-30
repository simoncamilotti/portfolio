import { render, screen } from '@testing-library/react';

import { Navbar } from './navbar.js';

vi.mock('react-oidc-context', () => ({
  useAuth: () => ({ signoutRedirect: vi.fn() }),
}));

describe('Navbar', () => {
  const renderNavbar = () => render(<Navbar />);

  it('should render a link to dashboard', () => {
    renderNavbar();

    expect(screen.getByRole('link', { name: 'Accueil' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Portfolio' }).getAttribute('href')).toBe('/');
  });

  it('should render the logout button', () => {
    renderNavbar();

    expect(screen.getByRole('button', { name: 'Déconnexion' })).toBeDefined();
  });

  it('should not render navigation anchors', () => {
    renderNavbar();

    expect(screen.queryByText('CV')).toBeNull();
  });
});
