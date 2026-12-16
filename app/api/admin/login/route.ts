import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Admin from '@/models/Admin';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { ADMIN_COOKIE, SESSION_SECONDS } from '@/lib/adminAuth';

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
        if (!admin) {
            return NextResponse.json(
                { success: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' },
                { status: 401 }
            );
        }

        const isMatch = await bcrypt.compare(password, admin.passwordHash);

        if (isMatch) {
            const token = randomBytes(32).toString('hex');
            await Admin.updateOne(
                { _id: admin._id },
                { $push: { sessionTokens: { $each: [{ token, expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000) }], $slice: -5 } } }
            );

            const response = NextResponse.json({ success: true });

            // 쿠키 값은 DB에 있는 토큰과 맞춰 본다 (있기만 하면 통과하던 'true'는 누구나 흉내 낼 수 있었다)
            response.cookies.set(ADMIN_COOKIE, token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/',
                maxAge: SESSION_SECONDS
            });

            return response;
        }

        return NextResponse.json(
            { success: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' },
            { status: 401 }
        );
    } catch {
        return NextResponse.json(
            { success: false, message: '서버 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
