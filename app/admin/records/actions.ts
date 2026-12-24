"use server";

import { isValidObjectId } from "mongoose";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/server/adminAuth";
import ReadingRecord from "@/models/ReadingRecord";

// 관리자만 기록 한 줄을 지운다. 지운 기록은 되살릴 수 없다.
export async function deleteRecord(id: string): Promise<{ ok: boolean; message?: string }> {
  if (!(await isAdmin((await cookies()).get(ADMIN_COOKIE)?.value))) {
    return { ok: false, message: "다시 로그인해 주세요." };
  }
  if (!isValidObjectId(id)) return { ok: false, message: "잘못된 기록입니다." }; // MongoDB id 모양이 아니면 거절
  await ReadingRecord.deleteOne({ _id: id });
  return { ok: true };
}
