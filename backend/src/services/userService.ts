import bcrypt from "bcryptjs";
import { env } from "../config/env";
import { UserRepository } from "../repositories/UserRepository";

export class UserService {
  private users = new UserRepository();

  async createUser(payload: {
    name: string;
    phone: string;
    email: string;
    password: string;
    role: string;
  }) {
    const passwordHash = await bcrypt.hash(
      payload.password,
      env.bcryptSaltRounds
    );
    return this.users.create({
      ...payload,
      password: passwordHash,
    });
  }
}
