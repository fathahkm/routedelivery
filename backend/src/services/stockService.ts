import { ClientSession, Types } from "mongoose";
import { StockMovementTypeValue } from "../constants/stock";
import { ProductRepository } from "../repositories/ProductRepository";
import { StockMovementRepository } from "../repositories/StockMovementRepository";
import { ApiError } from "../utils/ApiError";

export class StockService {
  private products = new ProductRepository();
  private movements = new StockMovementRepository();

  async adjustStock(input: {
    productId: string;
    quantity: number;
    movementType: StockMovementTypeValue;
    referenceType: string;
    referenceId: string;
    notes?: string;
    createdBy?: string;
    session?: ClientSession;
  }) {
    const product = await this.products.findById(input.productId, input.session);
    if (!product) {
      throw new ApiError(404, "Product not found");
    }

    const previousStock = product.currentStock;
    const newStock = previousStock + input.quantity;
    if (newStock < 0) {
      throw new ApiError(400, "Insufficient stock");
    }

    product.currentStock = newStock;
    await product.save({ session: input.session });

    await this.movements.create(
      {
        product: product.id,
        movementType: input.movementType,
        quantity: Math.abs(input.quantity),
        previousStock,
        newStock,
        referenceType: input.referenceType,
        referenceId: new Types.ObjectId(input.referenceId),
        notes: input.notes,
        createdBy: input.createdBy ? new Types.ObjectId(input.createdBy) : undefined,
      },
      input.session
    );
  }
}
