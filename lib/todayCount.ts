type Situation = {
  // 오늘 기록한 사람 수
  count: number;
  // 오늘 읽을 본문이 있는지
  hasPlan: boolean;
  // 내가 오늘 본문을 읽었는지
  isRead: boolean;
  // 한국 시간으로 지금 몇 시인지
  hour: number;
};

// 어르신이 많이 쓰시므로 높임말로, 재촉하지 않고 쉬운 말로 쓴다
const getComment = ({ count, isRead, hour }: Situation) => {
  if (isRead) return "오늘도 함께해 주셔서 고맙습니다";
  if (count === 0) return "오늘의 첫 말씀을 열어 주세요";
  if (hour >= 21) return "늦지 않았어요. 편히 읽고 주무세요";
  return `천천히 읽고 ${count + 1}번째로 함께해 주세요`;
};

// 열면 잠깐 뜨는 오늘 인원과 나에게 하는 한마디. 본문 없는 날에도 밀린 말씀이나 다음 말씀을 읽고 기록할 수 있어,
// 그런 날에는 오늘 분량을 읽은 것처럼 들리지 않게 따로 말한다
export const getTodayMessage = (situation: Situation) => {
  const { count, hasPlan } = situation;
  if (!hasPlan) {
    return {
      title: count === 0 ? "오늘은 정해진 본문이 없는 날이에요" : `본문 없는 날에도 ${count}명이 말씀을 읽었어요`,
      comment: "밀린 말씀이 있으면 천천히 읽어 보세요",
    };
  }
  return {
    title: count === 0 ? "아직 아무도 시작하지 않았어요" : `오늘 ${count}명이 함온성을 진행했어요`,
    comment: getComment(situation),
  };
};
