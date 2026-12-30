import { cloneElement } from 'react';
import { render, screen } from '@testing-library/react';

import { ResumeList } from './resume-list.js';

vi.mock('motion/react', () => ({
  motion: {
    div: ({ children, initial, animate, transition, ...props }: any) => (
      <div {...props}>{children}</div>
    ),
  },
}));

vi.mock('../hooks/use-delete-resume-by-id-mutation.hook.js', () => ({
  useDeleteResumeById: () => ({
    deleteResumeByIdMutation: { mutateAsync: vi.fn() },
  }),
}));

vi.mock('../hooks/use-set-resume-is-public.hook.js', () => ({
  useSetResumeIsPublic: () => ({
    setResumeIsPublic: { mutateAsync: vi.fn() },
  }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn() },
}));

vi.mock('@repo/ui/components/dropdown-menu', () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => <button>{children}</button>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  // Base UI renders the item as its `render` element when one is given (a router link).
  DropdownMenuItem: ({ children, onClick, render }: any) =>
    render ? (
      cloneElement(render, { role: 'menuitem', onClick }, children)
    ) : (
      <div role="menuitem" onClick={onClick}>
        {children}
      </div>
    ),
  DropdownMenuSeparator: () => <hr />,
}));

const mockResumes = [
  {
    id: 'mon-super-id',
    title: 'CV number 1',
    isPublic: true,
    shareEnabled: true,
    hasUnpublishedChanges: false,
    views: 12,
    downloads: 6,
    updatedAt: '2026-01-01',
  },
];

describe('ResumeList', () => {
  const renderList = (resumes = mockResumes) => render(<ResumeList resumes={resumes} />);

  it('should render the resume title', () => {
    renderList();

    expect(screen.getByText('CV number 1')).toBeDefined();
  });

  it('should render the public badge when resume is public', () => {
    renderList();

    expect(screen.getByText('Public')).toBeDefined();
  });

  it('should render the shared badge when share is enabled', () => {
    renderList();

    expect(screen.getByText('Partagé')).toBeDefined();
  });

  it('should render the views count', () => {
    renderList();

    expect(screen.getByText('12')).toBeDefined();
  });

  it('should render the downloads count', () => {
    renderList();

    expect(screen.getByText('6')).toBeDefined();
  });

  it('should render a link to the CV detail page', () => {
    renderList();

    const links = screen.getAllByRole('link');
    const cvLink = links.find((l) => l.getAttribute('href') === '/resumes/mon-super-id');
    expect(cvLink).toBeDefined();
  });
});
