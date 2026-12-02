import bcrypt from "bcryptjs";

const BIAYA_HASH = 10;

export const hashPassword = (password: string) => bcrypt.hash(password, BIAYA_HASH);
export const cocokPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
