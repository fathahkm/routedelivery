import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env";
import { connectDatabase } from "../database/connection";
import { User } from "../models/User";

const seedUser = async () => {
  const email = "admin@company.com";
  const phone = "7306164334";
  const name = "fathah";
  const role = "admin";
  const password = "123456";

  await connectDatabase();

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const existing = await User.findOne({
    $or: [{ email }, { phone }],
  });

  if (existing) {
    existing.name = name;
    existing.email = email;
    existing.phone = phone;
    existing.password = passwordHash;
    existing.role = role;
    existing.isActive = true;
    await existing.save();
    console.log("User updated:");
  } else {
    await User.create({
      name,
      email,
      phone,
      password: passwordHash,
      role,
      isActive: true,
    });
    console.log("User created:");
  }

  console.log(`- email: ${email}`);
  console.log(`- phone: ${phone}`);
  console.log(`- role: ${role}`);
};

seedUser()
  .catch((error) => {
    console.error("Failed to seed user", error);
    process.exitCode = 1;
  })
  .finally(() => {
    void mongoose.connection.close();
  });
