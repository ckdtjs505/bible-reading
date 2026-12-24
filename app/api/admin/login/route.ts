import { NextResponse } from 'next/server';
import dbConnect from '@/lib/server/db';
import Admin from '@/models/Admin';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { ADMIN_COOKIE, SESSION_SECONDS } from '@/lib/server/adminAuth';

// 관리자 로그인: 아이디·비밀번호가 맞으면 무작위 토큰을 쿠키에 심고 DB에도 남긴다
export async function POST(request: Request) {
    try {
        await dbConnect();

        const body = await request.json();
        const { username, password } = body;

        if (!username || !password) {
            return NextResponse.json(
                { success: false, message: '아이디와 비밀번호를 입력해주세요.' },
                { status: 400 }
            );
        }

        const admin = await Admin.findOne({ username });
        // 아이디가 없을 때와 비밀번호가 틀릴 때 같은 말을 해, 어느 아이디가 있는지 알 수 없게 한다
        if (!admin) {
            return NextResponse.json(
                { success: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' },
                { status: 401 }
            );
        }

        const isMatch = await bcrypt.compare(password, admin.passwordHash); // 저장된 해시와 비교

        if (isMatch) {
            const token = randomBytes(32).toString('hex'); // 짐작할 수 없는 64자 토큰
            // 토큰을 목록 끝에 넣고 최근 5개만 남긴다($slice: -5)
            await Admin.updateOne(
                { _id: admin._id },
                { $push: { sessionTokens: { $each: [{ token, expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000) }], $slice: -5 } } }
            );

            const response = NextResponse.json({ success: true });

            // 쿠키 값은 DB에 있는 토큰과 맞춰 본다 (있기만 하면 통과하던 'true'는 누구나 흉내 낼 수 있었다)
            response.cookies.set(ADMIN_COOKIE, token, {
                httpOnly: true, // 페이지 스크립트가 읽지 못하게
                secure: process.env.NODE_ENV === 'production', // 배포에서는 https로만 보낸다
                sameSite: 'strict', // 다른 사이트에서 온 요청에는 붙이지 않는다
                path: '/',
                maxAge: SESSION_SECONDS // 하루 뒤 브라우저가 지운다
            });

            return response;
        }

        return NextResponse.json(
            { success: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' },
            { status: 401 }
        );
    } catch (error) {
        console.error('Failed to log in admin:', error);
        return NextResponse.json(
            { success: false, message: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
