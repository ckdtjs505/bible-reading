import { ScheduleItem } from "@/type/biblePlan";
import { useQuery } from "@tanstack/react-query";

// 그해 읽기 일정 전체를 서버에서 받는다
const fetchSchedules = async (year: string): Promise<ScheduleItem[]> => {
    const res = await fetch(`/api/schedule?year=${year}`);
    if (!res.ok) {
        throw new Error("Failed to fetch schedule");
    }
    return res.json();
};

// 그해 일정. 같은 해를 여러 곳에서 불러도 한 번만 받고 함께 쓴다
export const useSchedules = (year: string) => {
    return useQuery({
        queryKey: ["schedules", year],
        queryFn: () => fetchSchedules(year),
        enabled: !!year,
        staleTime: 5 * 60 * 1000, // 5분 동안은 받은 값을 그대로 쓴다(관리자가 고친 일정은 그 뒤에 반영)
        gcTime: 10 * 60 * 1000, // 아무도 안 쓰면 10분 뒤 버린다
    });
};
