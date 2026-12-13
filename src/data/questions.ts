// 설문 문항과 선택지. 문구를 바꿀 때는 이 파일만 고치면 된다.

export const EXP_TAGS = [
  "모델 활동", "방송·유튜브 출연", "이색 아르바이트", "풀코스 마라톤 완주", "배우 활동",
  "3개 국어 이상", "노래대회 입상", "특허 보유", "'나는솔로' 면접",
];

export const TRAIT_TAGS = ["멘사·IQ 150 이상", "가족 중 연예인", "쌍둥이"];

export const GIVE_TAGS = [
  "와인", "양주·위스키", "전통주", "핸드크림·바디용품", "향수", "디퓨저·캔들",
  "기프티콘·모바일상품권", "커피·차", "간식·디저트", "주방·생활용품", "전자소품", "기타",
];

export const GIVE_HOW = ["파티 당일 직접 가져오기", "미리 담당자에게 전달", "기프티콘을 담당자에게 전송"];

export const SEAT_OPTIONS = ["1", "2", "3", "4", "5", "6"];

export interface StatQuestion {
  key: "order" | "blood" | "married" | "kids";
  title: string;
  options: string[];
}

export const STAT_QUESTIONS: StatQuestion[] = [
  { key: "order", title: "형제자매 중 몇째인가요?", options: ["외동", "첫째", "둘째", "셋째", "넷째 이상"] },
  { key: "blood", title: "혈액형은?", options: ["A형", "B형", "O형", "AB형", "잘 몰라요"] },
  { key: "married", title: "결혼하셨나요?", options: ["미혼", "기혼"] },
  { key: "kids", title: "자녀가 있나요?", options: ["없음", "있음"] },
];

export const LIMITS = {
  text: 300,
  giveText: 200,
  question: 80,
  questionsPerUser: 5,
} as const;
