import { zodResolver } from '@hookform/resolvers/zod';
import type { ProjectDto } from '@repo/contracts';
import { toast } from 'sonner';
import type { BaseSyntheticEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { ProjectForm } from '../project.type.js';
import { projectFormSchema } from '../project.type.js';
import { useCreateProjectMutation } from './use-create-project-mutation.hook.js';
import { useUpdateProjectMutation } from './use-update-project-mutation.hook.js';

export type UseProjectFormProps = {
  project?: ProjectDto;
  onSuccess: () => void;
};

const defaultValues: ProjectForm = {
  title: '',
  description: '',
  tags: '',
  url: '',
  repoUrl: '',
};

const projectToFormValues = (project: ProjectDto): ProjectForm => ({
  title: project.title,
  description: project.description ?? '',
  tags: project.tags.join(', '),
  url: project.url ?? '',
  repoUrl: project.repoUrl ?? '',
});

export const useProjectForm = ({ project, onSuccess }: UseProjectFormProps) => {
  const { t } = useTranslation('studio');

  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid },
  } = useForm<ProjectForm>({
    defaultValues: project ? projectToFormValues(project) : { ...defaultValues },
    resolver: zodResolver(projectFormSchema),
    mode: 'onChange',
  });

  const { createProjectMutation } = useCreateProjectMutation();
  const { updateProjectMutation } = useUpdateProjectMutation();

  const onSubmit = async (data: ProjectForm) => {
    const tags = (data.tags ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    try {
      if (project) {
        await updateProjectMutation.mutateAsync({
          projectId: project.id,
          // `null` clears the field: a missing one would be left unchanged.
          data: {
            title: data.title,
            description: data.description || null,
            tags,
            url: data.url || null,
            repoUrl: data.repoUrl || null,
          },
        });
        toast.success(t('projects.toast.updated'));
      } else {
        await createProjectMutation.mutateAsync({
          title: data.title,
          description: data.description || undefined,
          tags,
          url: data.url || undefined,
          repoUrl: data.repoUrl || undefined,
        });
        toast.success(t('projects.toast.created'));
      }
      reset({ ...defaultValues });
      onSuccess();
    } catch {
      toast.error(t('projects.toast.error'));
    }
  };

  return {
    control,
    isValid,
    isEditing: !!project,
    onSubmit: (form: BaseSyntheticEvent) => handleSubmit(onSubmit)(form),
    reset: (nextProject?: ProjectDto) =>
      reset(nextProject ? projectToFormValues(nextProject) : { ...defaultValues }),
  };
};
