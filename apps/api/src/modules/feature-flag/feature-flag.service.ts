import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import type {
  CreateFeatureFlagRequestDto,
  FeatureFlagDto,
  UpdateFeatureFlagRequestDto,
} from '@repo/contracts';

import { FeatureFlagMapper } from './feature-flag.mapper.js';

@Injectable()
export class FeatureFlagService {
  constructor(
    private readonly _prismaService: PrismaService,
    private readonly _featureFlagMapper: FeatureFlagMapper,
  ) {}

  async findAll(): Promise<FeatureFlagDto[]> {
    const flags = await this._prismaService.featureFlag.findMany({ orderBy: { key: 'asc' } });
    return this._featureFlagMapper.toFeatureFlagDtoList(flags);
  }

  async create(dto: CreateFeatureFlagRequestDto): Promise<FeatureFlagDto> {
    const featureFlag = await this._prismaService.featureFlag.create({
      data: dto,
    });

    return this._featureFlagMapper.toFeatureFlagDto(featureFlag);
  }

  async update(key: string, dto: UpdateFeatureFlagRequestDto): Promise<FeatureFlagDto> {
    const existing = await this._prismaService.featureFlag.findUnique({ where: { key } });

    if (!existing) {
      throw new NotFoundException(`Feature flag '${key}' not found`);
    }

    const flag = await this._prismaService.featureFlag.update({
      where: { key },
      data: { enabled: dto.enabled },
    });

    return this._featureFlagMapper.toFeatureFlagDto(flag);
  }
}
