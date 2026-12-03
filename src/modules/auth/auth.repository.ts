import { query } from "../../config/db";
import type { UserRole } from "../../types/express";

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export type SafeUserRow = Omit<UserRow, "password">;

export const findUserByEmail = async (
  email: string,
): Promise<UserRow | null> => {
  const result = await query<UserRow>(
    `SELECT id, name, email, password, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email],
  );

  return result.rows[0] ?? null;
};

export const createUser = async (data: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<SafeUserRow> => {
  const result = await query<SafeUserRow>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [data.name, data.email, data.password, data.role],
  );

  return result.rows[0];
};
