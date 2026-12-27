import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { TRANSCRIPT_QUEUE } from '../transcripts/queues/transcript.queue';
import { LlmService } from './llm.service';
import { MemoryWriterService } from './memory-writer.service';

@Processor(TRANSCRIPT_QUEUE)
export class MemoryProcessorService extends WorkerHost {
  private readonly logger = new Logger(MemoryProcessorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: LlmService,
    private readonly writer: MemoryWriterService,
  ) {
    super();
  }

  async process(job: Job<{ transcriptId: string }>): Promise<void> {
    const { transcriptId } = job.data;

    // Started more than once means an earlier worker may have died holding it.
    const redelivered = job.attemptsStarted > 1;
    const claimed = await this.claimTranscript(transcriptId, redelivered);
    if (!claimed) {
      this.logger.warn(`Transcript ${transcriptId} already claimed — skipping`);
      return;
    }

    try {
      await this.processTranscript(transcriptId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Transcript ${transcriptId} failed — ${message}`,
        err instanceof Error ? err.stack : undefined,
      );
      await this.markFailed(transcriptId);
      throw err;
    }
  }

  /** BullMQ can give up on a job without calling process(), for example after repeated stalls. */
  @OnWorkerEvent('failed')
  async onFailed(job?: Job<{ transcriptId: string }>): Promise<void> {
    if (!job?.finishedOn) return; // it will be retried
    await this.prisma.transcript.updateMany({
      where: { id: job.data.transcriptId, status: 'processing' },
      data: { status: 'failed' },
    });
  }

  // The job id is the transcript id, so there is only ever one job for a row.
  // A redelivery can therefore take over a row left in 'processing'.
  private async claimTranscript(
    transcriptId: string,
    redelivered: boolean,
  ): Promise<boolean> {
    const result = await this.prisma.transcript.updateMany({
      where: {
        id: transcriptId,
        status: {
          in: redelivered
            ? ['pending', 'failed', 'processing']
            : ['pending', 'failed'],
        },
      },
      data: { status: 'processing' },
    });
    return result.count > 0;
  }

  private async processTranscript(transcriptId: string): Promise<void> {
    const transcript = await this.prisma.transcript.findUnique({
      where: { id: transcriptId },
    });

    if (!transcript) {
      throw new Error(`Transcript ${transcriptId} not found after claiming`);
    }

    const date = transcript.createdAt.toISOString().slice(0, 10);
    const memories = await this.llm.extractMemories(transcript.content);
    await this.writer.writeMemories(memories, date, transcriptId);

    await this.prisma.transcript.update({
      where: { id: transcriptId },
      data: { status: 'completed' },
    });

    this.logger.log(`Transcript ${transcriptId} processed successfully`);
  }

  private async markFailed(transcriptId: string): Promise<void> {
    await this.prisma.transcript.update({
      where: { id: transcriptId },
      data: { status: 'failed' },
    });
  }
}
