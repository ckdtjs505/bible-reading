import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import dbConnect from '@/lib/server/db';
import Admin from '@/models/Admin';

// 관리자 로그인 토큰을 담는 쿠키 이름
export const ADMIN_COOKIE = 'admin_session';
// 로그인은 하루 동안 유지된다
export const SESSION_SECONDS = 60 * 60 * 24;

// 쿠키의 토큰이 로그인 때 DB에 남긴 것이고 아직 만료되지 않았을 때만 관리자다
export async function isAdmin(token: string | undefined): Promise<boolean> {
    if (!token) return false;
    await dbConnect();
    return Boolean(
        await Admin.exists({ sessionTokens: { $elemMatch: { token, expiresAt: { $gt: new Date() } } } })
    );
}

// 관리자 화면마다 데이터를 읽기 전에 부른다. layout은 화면을 옮겨 다닐 때 다시 실행되지 않아 거기서만 막으면 샌다
export async function requireAdmin(): Promise<void> {
    if (!(await isAdmin((await cookies()).get(ADMIN_COOKIE)?.value))) redirect('/admin/login');
}
