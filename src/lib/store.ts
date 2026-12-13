// 응답 저장소.
// 기본 구현은 JSON 파일 하나에 저장한다 (로컬 개발·검수용).
// Vercel 같은 서버리스 환경은 파일이 유지되지 않으므로, 배포 전에 SurveyStore를
// DB(Vercel Postgres, Supabase, Upstash 등)로 구현해 getStore()에서 바꿔 끼운다.

import { promises as fs } from "node:fs";
import path from "node:path";
import type { SurveyData } from "./types";

export interface SurveyStore {
  /** 데이터를 읽고, 바꾼 결과를 한 번에 저장한다 (동시 요청은 순서대로 처리). */
  update<T>(fn: (data: SurveyData) => T): Promise<T>;
  read(): Promise<SurveyData>;
}

const empty = (): SurveyData => ({ responses: [], anonStats: [], questions: [] });

export class FileStore implements SurveyStore {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private readonly file: string) {}

  async read(): Promise<SurveyData> {
    try {
      const raw = await fs.readFile(this.file, "utf8");
      return { ...empty(), ...(JSON.parse(raw) as Partial<SurveyData>) };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return empty();
      throw e;
    }
  }

  update<T>(fn: (data: SurveyData) => T): Promise<T> {
    const run = async () => {
      const data = await this.read();
      const result = fn(data);
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
      await fs.rename(tmp, this.file);
      return result;
    };
    const next = this.queue.then(run, run);
    this.queue = next.catch(() => undefined);
    return next;
  }
}

export class MemoryStore implements SurveyStore {
  data: SurveyData = empty();
  async read() {
    return structuredClone(this.data);
  }
  async update<T>(fn: (data: SurveyData) => T) {
    return fn(this.data);
  }
}

const g = globalThis as unknown as { __surveyStore?: SurveyStore };

export function getStore(): SurveyStore {
  g.__surveyStore ??= new FileStore(path.join(process.env.DATA_DIR ?? ".data", "survey.json"));
  return g.__surveyStore;
}
