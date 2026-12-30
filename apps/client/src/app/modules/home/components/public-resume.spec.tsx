import { render, screen } from '@testing-library/react';

import { PublicResume } from './public-resume.js';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, initial, whileInView, viewport, transition, ...props }: any) => (
      <div {...props}>{children}</div>
    ),
  },
}));

describe('PublicResume', () => {
  it('should render the CV heading', () => {
    render(<PublicResume />);

    expect(screen.getByText('Curriculum Vitae')).toBeDefined();
  });

  it('should set the correct section id', () => {
    const { container } = render(<PublicResume />);

    expect(container.querySelector('#resume')).not.toBeNull();
  });

  it('should render the CV content', () => {
    render(<PublicResume />);

    expect(screen.getByText('Simon Camilotti')).toBeDefined();
    expect(screen.getByText('Développeur Full Stack Senior')).toBeDefined();
    expect(screen.getByText('Expériences')).toBeDefined();
    expect(screen.getByText('Formation')).toBeDefined();
  });
});
