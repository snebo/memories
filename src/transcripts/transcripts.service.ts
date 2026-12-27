import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { createHash } from 'crypto';
import { Transcript } from '@prisma/generated';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTranscriptDto } from './dto/create-transcript.dto';
import {
  TRANSCRIPT_QUEUE,
  TranscriptJobPayload,
} from './queues/transcript.queue';

@Injectable()
export class TranscriptsService {
  private readonly logger = new Logger(TranscriptsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(TRANSCRIPT_QUEUE)
    private readonly queue: Queue<TranscriptJobPayload>,
  ) {}

  computeContentHash(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }

  async findByContentHash(contentHash: string): Promise<Transcript | null> {
    return this.prisma.transcript.findUnique({ where: { contentHash } });
  }

  async persistTranscript(
    dto: CreateTranscriptDto,
    contentHash: string,
  ): Promise<Transcript> {
    return this.prisma.transcript.create({
      data: { content: dto.content, contentHash },
    });
  }

  async enqueueTranscriptJob(transcriptId: string): Promise<void> {
    await this.queue.add(
      'process',
      { transcriptId },
      {
        jobId: transcriptId,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );
  }

  async create(dto: CreateTranscriptDto): Promise<Transcript> {
    const contentHash = this.computeContentHash(dto.content);

    const existing = await this.findByContentHash(contentHash);
    if (existing) {
      // Still pending may mean the first enqueue failed. Adding it again is
      // harmless otherwise, because the job id is the transcript id.
      if (existing.status === 'pending') this.enqueueInBackground(existing.id);
      return existing;
    }

    let transcript: Transcript;
    try {
      transcript = await this.persistTranscript(dto, contentHash);
    } catch (err: unknown) {
      // The same text arrived twice at once and the other request saved it first.
      if ((err as { code?: string }).code !== 'P2002') throw err;
      const winner = await this.findByContentHash(contentHash);
      if (!winner) throw err;
      return winner;
    }
    this.enqueueInBackground(transcript.id);
    return transcript;
  }

  private enqueueInBackground(transcriptId: string): void {
    this.enqueueTranscriptJob(transcriptId).catch((err: unknown) =>
      this.logger.error('Failed to enqueue transcript job', err),
    );
  }

  async findOne(id: string): Promise<Transcript> {
    const transcript = await this.prisma.transcript.findUnique({
      where: { id },
    });
    if (!transcript) {
      throw new NotFoundException(`Transcript ${id} not found`);
    }
    return transcript;
  }
}
