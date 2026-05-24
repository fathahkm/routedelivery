import mongoose from "mongoose";

const isTransactionNotSupported = (error: unknown) => {
  if (!error || typeof error !== "object") {
    return false;
  }

  const err = error as {
    code?: number;
    codeName?: string;
    message?: string;
    errmsg?: string;
    errorResponse?: { errmsg?: string };
  };

  if (err.code === 20 || err.codeName === "IllegalOperation") {
    return true;
  }

  const message = err.message ?? err.errmsg ?? err.errorResponse?.errmsg ?? "";
  return /Transaction numbers are only allowed on a replica set member or mongos/i.test(
    message
  );
};

export const withTransaction = async <T>(
  fn: (session?: mongoose.ClientSession) => Promise<T>
) => {
  const session = await mongoose.startSession();
  try {
    let result: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result!;
  } catch (error) {
    if (isTransactionNotSupported(error)) {
      return fn(undefined);
    }
    throw error;
  } finally {
    session.endSession();
  }
};
