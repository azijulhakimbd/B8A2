import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import type { JwtUserPayload } from "../../types/express";
import { AppError } from "../../utils/app-error";
import * as authRepository from "./auth.repository";
import type { LoginInput, SignupInput } from "./auth.validation";

const SALT_ROUNDS = 10;

export const signup = async (input: SignupInput) => {
  const existingUser = await authRepository.findUserByEmail(input.email);
  if (existingUser) {
    throw new AppError("Email already registered", 409);
  }

  const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);

  return authRepository.createUser({
    name: input.name,
    email: input.email,
    password: hashedPassword,
    role: input.role,
  });
};

export const login = async (input: LoginInput) => {
  const user = await authRepository.findUserByEmail(input.email);
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const payload: JwtUserPayload = {
    id: user.id,
    role: user.role,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};
