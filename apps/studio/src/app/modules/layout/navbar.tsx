import { Braces } from '@repo/ui/components/braces';
import { LanguageSwitcher } from '@repo/ui/components/language-switcher';
import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import { Link } from '@tanstack/react-router';

import { RouteNames, RoutePaths } from '../../routes/paths.const.js';

export const Navbar: FunctionComponent = () => {
  const { t } = useTranslation(['studio', 'common']);
  const auth = useAuth();

  return (
    <nav className="fixed top-0 w-full z-50 border-b border-border/50 glass-nav no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <Link to={RoutePaths.HOME} aria-label={t('common:nav.logo')}>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            <Braces />
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <Link
            to={RoutePaths.HOME}
            className="text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {t(RouteNames.HOME)}
          </Link>

          <Link
            to={RoutePaths.RESUMES}
            className="text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {t(RouteNames.RESUMES)}
          </Link>

          <Link
            to={RoutePaths.PROJECTS}
            className="text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {t(RouteNames.PROJECTS)}
          </Link>

          <Link
            to={RoutePaths.SETTINGS}
            className="text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {t(RouteNames.SETTINGS)}
          </Link>

          <LanguageSwitcher />

          <button
            onClick={() => void auth.signoutRedirect()}
            className="text-[13px] px-3 py-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium"
          >
            {t('nav.logout')}
          </button>
        </div>
      </div>
    </nav>
  );
};
