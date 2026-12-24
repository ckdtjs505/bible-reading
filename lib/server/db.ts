import mongoose from 'mongoose';

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections growing exponentially
 * during API Route usage.
 */

// conn: 연결이 끝난 것, promise: 연결하는 중인 것. 동시에 들어온 요청이 연결을 또 만들지 않게 promise를 함께 둔다
interface MongooseCache {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
}

declare global {
    // Vercel(pnpm)의 eslint에서는 이 주석이 없으면 빌드가 실패한다. 로컬(npm)에서는 필요 없다고 나온다
    // eslint-disable-next-line no-var
    var mongoose: MongooseCache;
}

let cached = global.mongoose;

// 처음 불릴 때만 빈 캐시를 만든다
if (!cached) {
    cached = global.mongoose = { conn: null, promise: null };
}

async function dbConnect() {
    const MONGODB_URI = process.env.MONGODB_URI;

    if (!MONGODB_URI) {
        throw new Error(
            'Please define the MONGODB_URI environment variable inside .env.local'
        );
    }

    // 이미 연결돼 있으면 그대로 쓴다
    if (cached.conn) {
        return cached.conn;
    }

    // 연결하는 중이 아닐 때만 새로 연결을 시작한다
    if (!cached.promise) {
        const opts = {
            // 연결 전에 보낸 요청을 쌓아 두지 않고 바로 실패시킨다
            bufferCommands: false,
            // Vercel 서버가 여러 개 떠도 Atlas 연결 한도를 넘지 않게 한다
            maxPoolSize: 5,
        };

        cached.promise = mongoose.connect(MONGODB_URI, opts);
    }

    try {
        cached.conn = await cached.promise;
    } catch (e) {
        // 실패한 연결을 붙잡고 있으면 다음 요청도 계속 실패하므로 비운다
        cached.promise = null;
        throw e;
    }

    return cached.conn;
}

export default dbConnect;
