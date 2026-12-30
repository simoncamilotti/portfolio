import { ApiError } from '@repo/api-client';
import type { ResumeDto } from '@repo/contracts';
import { toast } from 'sonner';
import { ExternalLink, Globe, Link as LinkIcon, MoreHorizontal, Trash2 } from 'lucide-react';
import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@repo/ui/components/dropdown-menu';
import { RoutePaths } from '../../../routes/paths.const.js';
import { useDeleteResumeById } from '../hooks/use-delete-resume-by-id-mutation.hook.js';
import { useSetResumeIsPublic } from '../hooks/use-set-resume-is-public.hook.js';

type ResumeItemMenuProps = {
  resume: ResumeDto;
};

export const ResumeItemMenu: FunctionComponent<ResumeItemMenuProps> = ({ resume }) => {
  const { t } = useTranslation('studio');
  const { deleteResumeByIdMutation } = useDeleteResumeById(resume.id);
  const { setResumeIsPublic } = useSetResumeIsPublic(resume.id);

  const handleSetPublic = async () => {
    try {
      await setResumeIsPublic.mutateAsync();
      toast.success(t('resume.toast.setPublic'));
    } catch (error) {
      const incomplete = error instanceof ApiError && error.status === 400;
      toast.error(t(incomplete ? 'resume.toast.incomplete' : 'resume.toast.error'));
    }
  };

  const handleDelete = async () => {
    await deleteResumeByIdMutation.mutateAsync();
    toast.success(t('resume.toast.deleted'));
  };

  const handleToggleShare = async (id: string) => {
    /*
    const result = await api.toggleShare(id);
    if (result.shareEnabled && result.shareToken) {
      const url = `${window.location.origin}/cv/${result.shareToken}`;
      await navigator.clipboard.writeText(url);
      toast.success(t('resume.toast.linkCopied'));
    } else {
      toast.success(t('resume.toast.linkRevoked'));
    }
    */

    toast.success(t('resume.toast.linkRevoked'));
    // await loadCVs();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('resume.menu.label', { title: resume.title })}
        className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 hover:bg-accent transition-all"
      >
        <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          render={<Link to={RoutePaths.RESUME} params={{ resumeId: resume.id }} />}
          className="flex items-center gap-2"
        >
          <ExternalLink className="w-3.5 h-3.5" /> {t('resume.menu.open')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSetPublic()} className="flex items-center gap-2">
          <Globe className="w-3.5 h-3.5" /> {t('resume.menu.setPublic')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleToggleShare(resume.id)}
          className="flex items-center gap-2"
        >
          <LinkIcon className="w-3.5 h-3.5" />
          {resume.shareEnabled ? t('resume.menu.revokeLink') : t('resume.menu.generateLink')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => handleDelete()}
          className="flex items-center gap-2"
        >
          <Trash2 className="w-3.5 h-3.5" /> {t('resume.menu.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
