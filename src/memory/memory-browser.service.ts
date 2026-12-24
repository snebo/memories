import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { findMatchingLines } from './safe-regex';
import { StorageEntry, StorageService } from './storage.service';

/** Time allowed for matching one grep request. */
const GREP_TIMEOUT_MS = 250;

export interface ListMemoriesResponse {
  readonly path: string;
  readonly entries: StorageEntry[];
}

export interface CatMemoryResponse {
  readonly path: string;
  readonly content: string;
}

export interface GrepMatch {
  readonly file: string;
  readonly excerpts: string[];
}

export interface GrepResponse {
  readonly pattern: string;
  readonly path: string;
  readonly matches: GrepMatch[];
}

@Injectable()
export class MemoryBrowserService {
  constructor(private readonly storage: StorageService) {}

  async list(path?: string): Promise<ListMemoriesResponse> {
    const entries = await this.storage.listFiles(path);
    return { path: path ?? '', entries };
  }

  async cat(path: string): Promise<CatMemoryResponse> {
    const content = await this.storage.readFile(path);
    if (content === null) {
      throw new NotFoundException(`File not found: ${path}`);
    }
    return { path, content };
  }

  async grep(pattern: string, path?: string): Promise<GrepResponse> {
    try {
      new RegExp(pattern);
    } catch {
      throw new BadRequestException(`Invalid regex pattern: ${pattern}`);
    }

    const keys = await this.storage.listAllFiles(path);
    const files = await Promise.all(
      keys.map(async (key) => ({
        key,
        lines: (await this.storage.readFile(key))?.split('\n') ?? [],
      })),
    );

    let hits: number[][];
    try {
      hits = findMatchingLines(
        pattern,
        files.map((f) => f.lines),
        GREP_TIMEOUT_MS,
      );
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        throw err;
      }
      throw new BadRequestException(
        'Pattern takes too long to evaluate. Try a simpler one.',
      );
    }

    const matches = files.flatMap(({ key, lines }, i) => {
      // Each excerpt is the matching line with one line either side.
      const excerpts = hits[i].map((n) =>
        lines.slice(Math.max(0, n - 1), n + 2).join('\n'),
      );
      return excerpts.length > 0 ? [{ file: key, excerpts }] : [];
    });

    return { pattern, path: path ?? '', matches };
  }
}
