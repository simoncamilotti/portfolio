import { render, screen } from '@testing-library/react';

import { HeroSection } from './hero-section.js';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, initial, animate, transition, ...props }: any) => (
      <div {...props}>{children}</div>
    ),
  },
}));

describe('HeroSection', () => {
  it('should render the main heading', () => {
    render(<HeroSection />);

    expect(screen.getByRole('heading', { level: 1 })).toBeDefined();
    expect(screen.getByText('Software Engineer')).toBeDefined();
  });

  it('should render the availability badge', () => {
    render(<HeroSection />);

    expect(screen.getByText('Disponible')).toBeDefined();
  });

  it('should render the CV link', () => {
    render(<HeroSection />);

    expect(screen.getByText('Voir mon CV').getAttribute('href')).toBe('#resume');
  });

  it('should render social links', () => {
    render(<HeroSection />);

    const links = screen.getAllByRole('link');
    const githubLink = links.find((l) => l.getAttribute('href')?.includes('github.com'));
    const linkedinLink = links.find((l) => l.getAttribute('href')?.includes('linkedin.com'));

    expect(githubLink).toBeDefined();
    expect(linkedinLink).toBeDefined();
  });
});
