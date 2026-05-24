import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { UserRepository } from "../repositories/UserRepository";
import { ApiError } from "../utils/ApiError";

export class AuthService {
  private users = new UserRepository();

  async login(identifier: string, password: string) {
    const user = await this.users.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
    });
    if (!user || !user.isActive) {
      throw new ApiError(401, "Invalid credentials");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new ApiError(401, "Invalid credentials");
    }

    const accessToken = jwt.sign({ role: user.role }, env.jwtSecret, {
      subject: user.id,
      expiresIn: env.jwtExpiresIn,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    };
  }
}
