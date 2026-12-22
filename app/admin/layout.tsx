import { ReactNode, Suspense } from 'react';
import AdminSidebar from './components/AdminSidebar';

// 관리자 화면 틀: 왼쪽 메뉴와 오른쪽 내용. 인쇄할 때는 메뉴를 숨긴다
export default function AdminLayout({ children }: { children: ReactNode }) {
    return (
        // 관리자 화면은 sonia-ui 테마를 따르지 않는다. 멤버 화면에서 어두운 테마를 골라도 늘 밝게
        <div data-theme="hamonseong" data-scheme="light" className="min-h-screen bg-gray-50 text-gray-900 [color-scheme:light] print:bg-white">
            <div className="print:hidden">
                <Suspense fallback={<div className="w-64 bg-white border-r border-gray-200 hidden md:block" />}>
                    <AdminSidebar />
                </Suspense>
            </div>

            {/* 내용. 넓은 화면에서는 메뉴 폭(64)만큼 비켜 둔다 */}
            <main className="md:pl-64 transition-all duration-300 print:pl-0">
                <div className="p-4 md:p-8 print:p-0">
                    {children}
                </div>
            </main>
        </div>
    );
}
