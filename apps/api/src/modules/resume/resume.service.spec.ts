import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { emptyResumeContent, type ResumeContent } from '@repo/contracts';
import { PrismaService } from '../../common/database/prisma.service.js';
import { ValidationException } from '../../common/filters/validation.exception.js';
import { Prisma } from '../../generated/prisma/client.js';

import { ResumeMapper } from './resume.mapper.js';
import { ResumeService } from './resume.service.js';

const mockPrismaService = {
  $transaction: vi.fn((run: (transaction: unknown) => unknown) => run(mockPrismaService)),
  resume: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
  },
};

const mockResumeMapper = {
  toResumeDto: vi.fn(),
  toResumeDtoList: vi.fn(),
  toResumeDetailDto: vi.fn(),
  toPublicResumeDto: vi.fn(),
};

const text = { fr: 'Texte', en: 'Text' };
const completeContent: ResumeContent = {
  ...emptyResumeContent(),
  identity: {
    name: 'Ada',
    jobTitle: text,
    location: text,
    bio: text,
    email: '',
    phone: '',
    links: [],
  },
  experiences: [
    {
      role: text,
      company: 'Engines',
      location: '',
      start: '2020',
      end: '',
      current: false,
      summary: { fr: '', en: '' },
      tasks: [],
      stack: [],
    },
  ],
};

const mockResume = {
  id: 'uuid-1',
  title: 'Mon CV',
  description: 'Description',
  content: completeContent,
  isPublic: false,
  shareEnabled: false,
  views: 0,
  downloads: 0,
  revision: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockResumeDetailDto = {
  id: 'uuid-1',
  title: 'Mon CV',
  description: 'Description',
  content: completeContent,
  isPublic: false,
  shareEnabled: false,
  updatedAt: '2026-01-01T00:00:00.000Z',
  views: 0,
  downloads: 0,
  hasUnpublishedChanges: false,
  revision: 1,
};

describe('ResumeService', () => {
  let service: ResumeService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResumeService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ResumeMapper, useValue: mockResumeMapper },
      ],
    }).compile();

    service = module.get<ResumeService>(ResumeService);
  });

  describe('findAll', () => {
    it('should return an array of resumes', async () => {
      const mappedResult = [
        {
          id: 'uuid-1',
          title: 'Mon CV',
          description: 'Description',
          isPublic: false,
          shareEnabled: false,
          updatedAt: '2026-01-01',
        },
      ];
      mockPrismaService.resume.findMany.mockResolvedValue([mockResume]);
      mockResumeMapper.toResumeDtoList.mockReturnValue(mappedResult);

      const result = await service.findAll();

      expect(result).toEqual(mappedResult);
      expect(mockPrismaService.resume.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
      expect(mockResumeMapper.toResumeDtoList).toHaveBeenCalledWith([mockResume]);
    });

    it('should return an empty array', async () => {
      mockPrismaService.resume.findMany.mockResolvedValue([]);
      mockResumeMapper.toResumeDtoList.mockReturnValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
      expect(mockResumeMapper.toResumeDtoList).toHaveBeenCalledWith([]);
    });
  });

  describe('findPublic', () => {
    it('gives the online version of the public resume', async () => {
      const publicDto = { publishedAt: '2026-01-01T00:00:00.000Z', content: completeContent };
      mockPrismaService.resume.findFirst.mockResolvedValue(mockResume);
      mockResumeMapper.toPublicResumeDto.mockReturnValue(publicDto);

      expect(await service.findPublic()).toBe(publicDto);
      expect(mockPrismaService.resume.findFirst).toHaveBeenCalledWith({
        where: { isPublic: true, publishedContent: { not: Prisma.AnyNull } },
      });
      expect(mockResumeMapper.toPublicResumeDto).toHaveBeenCalledWith(mockResume);
    });

    it('should throw NotFoundException if no public resume exists', async () => {
      mockPrismaService.resume.findFirst.mockResolvedValue(null);

      await expect(service.findPublic()).rejects.toThrow(NotFoundException);
    });
  });

  describe('findOne', () => {
    it('should return a resume detail DTO by id', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue(mockResume);
      mockResumeMapper.toResumeDetailDto.mockReturnValue(mockResumeDetailDto);

      const result = await service.findOne('uuid-1');

      expect(result).toEqual(mockResumeDetailDto);
      expect(mockPrismaService.resume.findUnique).toHaveBeenCalledWith({
        where: { id: 'uuid-1' },
      });
      expect(mockResumeMapper.toResumeDetailDto).toHaveBeenCalledWith(mockResume);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue(null);

      await expect(service.findOne('uuid-999')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create and return a resume detail DTO', async () => {
      const dto = { title: 'Mon CV', content: completeContent };
      mockPrismaService.resume.create.mockResolvedValue(mockResume);
      mockResumeMapper.toResumeDetailDto.mockReturnValue(mockResumeDetailDto);

      const result = await service.create(dto);

      expect(result).toEqual(mockResumeDetailDto);
      expect(mockPrismaService.resume.create).toHaveBeenCalledWith({ data: dto });
    });
  });

  describe('update', () => {
    beforeEach(() => {
      mockPrismaService.resume.findUnique.mockResolvedValue(mockResume);
      mockPrismaService.resume.updateMany.mockResolvedValue({ count: 1 });
      mockResumeMapper.toResumeDetailDto.mockReturnValue(mockResumeDetailDto);
    });

    it('updates the draft only, and raises the revision', async () => {
      const dto = { title: 'CV mis à jour', content: emptyResumeContent() };

      expect(await service.update('uuid-1', { ...dto, revision: 1 })).toEqual(mockResumeDetailDto);
      expect(mockPrismaService.resume.updateMany).toHaveBeenCalledWith({
        where: { id: 'uuid-1', revision: 1 },
        data: { ...dto, revision: { increment: 1 } },
      });
    });

    it('refuses to overwrite a change made elsewhere', async () => {
      mockPrismaService.resume.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.update('uuid-1', { title: 'Test', revision: 0 })).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw NotFoundException if resume not found', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue(null);

      await expect(service.update('uuid-999', { title: 'Test' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('setPublic', () => {
    beforeEach(() => {
      mockPrismaService.resume.findUnique.mockResolvedValue(mockResume);
      mockPrismaService.resume.update.mockResolvedValue(mockResume);
      mockResumeMapper.toResumeDetailDto.mockReturnValue(mockResumeDetailDto);
    });

    it('puts the draft online and unpublishes the others first, in one transaction', async () => {
      await service.setPublic('uuid-1', { isPublic: true });

      const { updateMany, update } = mockPrismaService.resume;
      expect(mockPrismaService.$transaction).toHaveBeenCalledTimes(1);
      expect(updateMany).toHaveBeenCalledWith({
        where: { isPublic: true, id: { not: 'uuid-1' } },
        data: { isPublic: false },
      });
      expect(update).toHaveBeenCalledWith({
        where: { id: 'uuid-1' },
        data: { isPublic: true, publishedContent: completeContent, publishedAt: expect.any(Date) },
      });
      expect(updateMany.mock.invocationCallOrder[0]).toBeLessThan(
        update.mock.invocationCallOrder[0] ?? 0,
      );
    });

    it('refuses an incomplete resume, naming the fields', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue({
        ...mockResume,
        content: { ...completeContent, experiences: [] },
      });

      const error = await service.setPublic('uuid-1', { isPublic: true }).catch((e) => e);

      expect(error).toBeInstanceOf(ValidationException);
      expect(error.errors).toEqual([{ path: 'content.experiences', message: 'required' }]);
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    it('unpublishes even an incomplete resume, and leaves the others alone', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue({ ...mockResume, content: {} });

      await service.setPublic('uuid-1', { isPublic: false });

      expect(mockPrismaService.resume.updateMany).not.toHaveBeenCalled();
      expect(mockPrismaService.resume.update).toHaveBeenCalledWith({
        where: { id: 'uuid-1' },
        data: { isPublic: false },
      });
    });

    it('should throw NotFoundException if resume not found', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue(null);

      await expect(service.setPublic('uuid-999', { isPublic: true })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete the resume', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue(mockResume);
      mockPrismaService.resume.delete.mockResolvedValue(mockResume);
      mockResumeMapper.toResumeDetailDto.mockReturnValue(mockResumeDetailDto);

      await service.remove('uuid-1');

      expect(mockPrismaService.resume.delete).toHaveBeenCalledWith({ where: { id: 'uuid-1' } });
    });

    it('should throw NotFoundException if resume not found', async () => {
      mockPrismaService.resume.findUnique.mockResolvedValue(null);

      await expect(service.remove('uuid-999')).rejects.toThrow(NotFoundException);
    });
  });
});
