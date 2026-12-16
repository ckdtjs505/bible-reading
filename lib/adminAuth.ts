import dbConnect from '@/lib/db';
import Admin from '@/models/Admin';

export const ADMIN_COOKIE = 'admin_session';
export const SESSION_SECONDS = 60 * 60 * 24;

// 쿠키의 토큰이 로그인 때 DB에 남긴 것이고 아직 만료되지 않았을 때만 관리자다
export async function isAdmin(token: string | undefined): Promise<boolean> {
    if (!token) return false;
    await dbConnect();
    return Boolean(
        await Admin.exists({ sessionTokens: { $elemMatch: { token, expiresAt: { $gt: new Date() } } } })
    );
}
