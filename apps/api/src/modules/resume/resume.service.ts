import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type CreateResumeRequestDto,
  parseResumeContent,
  type PublicResumeDto,
  publishableResumeContentSchema,
  type ResumeDetailDto,
  type ResumeDto,
  type SetPublicResumeRequestDto,
  type UpdateResumeRequestDto,
} from '@repo/contracts';

import { PrismaService } from '../../common/database/prisma.service.js';
import { ValidationException } from '../../common/filters/validation.exception.js';
import { Prisma, type Resume } from '../../generated/prisma/client.js';
import { ResumeMapper } from './resume.mapper.js';

@Injectable()
export class ResumeService {
  constructor(
    private readonly _prismaService: PrismaService,
    private readonly _resumeMapper: ResumeMapper,
  ) {}

  async findAll(): Promise<ResumeDto[]> {
    const resumes = await this._prismaService.resume.findMany({ orderBy: { createdAt: 'desc' } });

    return this._resumeMapper.toResumeDtoList(resumes);
  }

  /** The online version of the public resume, never its draft. */
  async findPublic(): Promise<PublicResumeDto> {
    const resume = await this._prismaService.resume.findFirst({
      where: { isPublic: true, publishedContent: { not: Prisma.AnyNull } },
    });

    if (!resume) {
      throw new NotFoundException(`Public resume not found`);
    }

    return this._resumeMapper.toPublicResumeDto(resume);
  }

  async findOne(id: string): Promise<ResumeDetailDto> {
    return this._resumeMapper.toResumeDetailDto(await this._getResume(id));
  }

  async create(dto: CreateResumeRequestDto): Promise<ResumeDetailDto> {
    const resume = await this._prismaService.resume.create({
      data: { title: dto.title, description: dto.description, content: dto.content },
    });

    return this._resumeMapper.toResumeDetailDto(resume);
  }

  async update(id: string, dto: UpdateResumeRequestDto): Promise<ResumeDetailDto> {
    await this._getResume(id);

    const { count } = await this._prismaService.resume.updateMany({
      where: { id, revision: dto.revision },
      data: {
        title: dto.title,
        description: dto.description,
        content: dto.content,
        revision: { increment: 1 },
      },
    });
    if (count === 0) {
      throw new ConflictException('The resume was changed elsewhere since it was loaded.');
    }

    return this.findOne(id);
  }

  /** Publishing puts the current draft online, for the first time or again. */
  async setPublic(id: string, { isPublic }: SetPublicResumeRequestDto): Promise<ResumeDetailDto> {
    const current = await this._getResume(id);
    const data = isPublic ? { isPublic, ...this._goOnline(current) } : { isPublic };

    const resume = await this._prismaService.$transaction(async (transaction) => {
      if (isPublic) {
        // At most one resume is public.
        await transaction.resume.updateMany({
          where: { isPublic: true, id: { not: id } },
          data: { isPublic: false },
        });
      }
      return transaction.resume.update({ where: { id }, data });
    });

    return this._resumeMapper.toResumeDetailDto(resume);
  }

  async remove(id: string): Promise<void> {
    await this._getResume(id);
    await this._prismaService.resume.delete({ where: { id } });
  }

  private async _getResume(id: string): Promise<Resume> {
    const resume = await this._prismaService.resume.findUnique({ where: { id } });

    if (!resume) {
      throw new NotFoundException(`Resume #${id} not found`);
    }
    return resume;
  }

  /** The draft as the new online version. Refused while something is missing in it. */
  private _goOnline(
    resume: Resume,
  ): Pick<Prisma.ResumeUpdateInput, 'publishedContent' | 'publishedAt'> {
    const content = parseResumeContent(resume.content);
    const result = publishableResumeContentSchema.safeParse(content);
    if (!result.success) {
      throw new ValidationException(
        result.error.issues.map(({ path, message }) => ({ path: ['content', ...path], message })),
        'The resume is not complete.',
      );
    }
    return { publishedContent: content, publishedAt: new Date() };
  }
}
