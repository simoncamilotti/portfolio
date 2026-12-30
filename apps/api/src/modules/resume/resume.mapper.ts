import { Injectable } from '@nestjs/common';
import {
  parseResumeContent,
  type PublicResumeDto,
  publicResumeContentSchema,
  type ResumeDetailDto,
  type ResumeDto,
} from '@repo/contracts';
import { Resume } from '../../generated/prisma/client.js';

@Injectable()
export class ResumeMapper {
  toResumeDto(resume: Resume): ResumeDto {
    return {
      id: resume.id,
      title: resume.title,
      description: resume.description ?? undefined,
      isPublic: resume.isPublic,
      shareEnabled: resume.shareEnabled,
      updatedAt: resume.updatedAt.toISOString(),
      publishedAt: resume.publishedAt?.toISOString(),
      hasUnpublishedChanges: this._hasUnpublishedChanges(resume),
      views: resume.views,
      downloads: resume.downloads,
    };
  }

  toResumeDtoList(resumes: Resume[]): ResumeDto[] {
    return resumes.map((resume) => this.toResumeDto(resume));
  }

  toResumeDetailDto(resume: Resume): ResumeDetailDto {
    return {
      ...this.toResumeDto(resume),
      content: parseResumeContent(resume.content),
      revision: resume.revision,
    };
  }

  /** Only what visitors may read: the schema leaves the e-mail address and the phone out. */
  toPublicResumeDto(resume: Resume): PublicResumeDto {
    return {
      publishedAt: (resume.publishedAt ?? resume.updatedAt).toISOString(),
      content: publicResumeContentSchema.parse(parseResumeContent(resume.publishedContent)),
    };
  }

  private _hasUnpublishedChanges(resume: Resume): boolean {
    if (!resume.isPublic && !resume.shareEnabled) {
      return false;
    }
    // Parsed first: both sides then have the same fields in the same order.
    return (
      resume.publishedContent === null ||
      JSON.stringify(parseResumeContent(resume.content)) !==
        JSON.stringify(parseResumeContent(resume.publishedContent))
    );
  }
}
