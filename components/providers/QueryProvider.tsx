"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";

// 서버 데이터를 받아 두고 함께 쓰는 TanStack Query를 앱 전체에 깐다
export default function QueryProvider({ children }: { children: ReactNode }) {
    // useState로 만들어야 다시 그려도 캐시가 새로 생기지 않는다
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        // 받은 값을 5분 동안은 새것으로 보고 다시 받지 않는다
                        staleTime: 60 * 1000 * 5,
                    },
                },
            })
    );

    return (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
}
