import type { StatQuestion } from "@/data/questions";

export type StatKey = StatQuestion["key"];
export type Stats = Partial<Record<StatKey, string>>;

export interface TaggedAnswer {
  tags: string[];
  text: string;
}

export interface Give {
  status: "yes" | "no";
  tags: string[];
  text: string;
  how: string;
}

export interface Car {
  status: "drive" | "none";
  seats: string;
}

/** 기명 응답: 응답자 ID와 함께 저장되고 다시 제출하면 덮어쓴다. */
export interface NamedResponse {
  userId: string;
  exp: TaggedAnswer;
  trait: TaggedAnswer;
  tmi: string;
  give: Give | null;
  car: Car | null;
  /** 종강 전에 더 이야기 나눠 보거나 친해지고 싶은 참석자 ID (여러 명 가능) */
  meet: string[];
  /** 통계를 기명으로 낸 경우에만 값이 있다 */
  stats: Stats | null;
  /** 통계를 익명으로 냈는지 (익명 통계는 다시 낼 수 없다) */
  statsAnonSubmitted: boolean;
  /** 지금까지 보낸 무기명 질문 수 (질문 내용은 여기에 저장하지 않는다) */
  questionsSent: number;
  updatedAt: string;
}

/** 익명 통계: 응답자와 연결되는 정보가 전혀 없다. */
export interface AnonStats {
  id: string;
  stats: Stats;
  createdAt: string;
}

/** 무기명 질문: 질문한 사람 정보가 전혀 없다. */
export interface AnonQuestion {
  id: string;
  to: string;
  q: string;
  createdAt: string;
}

export interface SurveyData {
  responses: NamedResponse[];
  anonStats: AnonStats[];
  questions: AnonQuestion[];
}

/** 폼이 서버로 보내는 값 */
export interface SubmitInput {
  exp: TaggedAnswer;
  trait: TaggedAnswer;
  tmi: string;
  give: Give | null;
  car: Car | null;
  meet: string[];
  stats: Stats;
  statsAnon: boolean;
  questions: { to: string; q: string }[];
}

/** 로그인한 사용자가 자기 응답을 불러올 때 받는 값 (익명 데이터는 포함하지 않는다) */
export interface MySurvey {
  response: NamedResponse | null;
  questionsLeft: number;
}
