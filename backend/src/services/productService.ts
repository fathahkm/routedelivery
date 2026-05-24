import { StockMovementType } from "../constants/stock";
import { withTransaction } from "../database/transaction";
import { Bill } from "../models/Bill";
import { Product } from "../models/Product";
import { StockMovement } from "../models/StockMovement";
import { ProductRepository } from "../repositories/ProductRepository";
import { ApiError } from "../utils/ApiError";
import { PurchaseService } from "./purchaseService";
import { StockService } from "./stockService";

export class ProductService {
  private products = new ProductRepository();
  private stock = new StockService();
  private purchases = new PurchaseService();

  async create(payload: {
    name: string;
    sku: string;
    category?: string;
    unit?: string;
    purchasePrice: number;
    sellingPrice: number;
    currentStock: number;
    lowStockThreshold: number;
    isActive?: boolean;
  }) {
    return withTransaction(async (session) => {
      // Check if SKU is unique
      const existingProduct = await this.products.findOne({ sku: payload.sku.toUpperCase() }, session);
      if (existingProduct) {
        throw new ApiError(400, `Product with SKU "${payload.sku}" already exists`);
      }

      const openingStock = payload.currentStock ?? 0;

      // 1. Create product with 0 stock first so we can track the opening stock via StockMovement
      const product = await this.products.create(
        {
          ...payload,
          sku: payload.sku.toUpperCase(),
          currentStock: 0,
        },
        session
      );

      // 2. Adjust stock to represent opening stock
      if (openingStock > 0) {
        await this.stock.adjustStock({
          productId: product.id,
          quantity: openingStock,
          movementType: StockMovementType.ADJUSTMENT,
          referenceType: "ADJUSTMENT",
          referenceId: product.id,
          notes: "Opening Stock",
          session,
        });
      }

      // Fetch the updated product
      const updatedProduct = await this.products.findById(product.id, session);
      return updatedProduct;
    });
  }

  async list(filters: { search?: string; category?: string; activeOnly?: boolean } = {}) {
    const query: Record<string, any> = {};

    if (filters.activeOnly !== false) {
      query.isActive = true;
    }

    if (filters.category) {
      query.category = filters.category;
    }

    if (filters.search) {
      const searchRegex = new RegExp(filters.search, "i");
      query.$or = [
        { name: searchRegex },
        { sku: new RegExp(`^${filters.search}`, "i") }, // prefix match for SKU
      ];
    }

    // Return sorted by name for clean mobile experience
    return Product.find(query).sort({ name: 1 });
  }

  async getDetails(id: string) {
    const product = await this.products.findById(id);
    if (!product) {
      throw new ApiError(404, "Product not found");
    }

    // 1. Fetch recent stock movements
    const recentMovements = await StockMovement.find({ product: id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("createdBy", "name");

    // 2. Fetch recent product-specific purchase rows
    const recentPurchases = await this.purchases.getPurchasesForProduct(id, 5);

    // 3. Fetch recent sales (bills)
    const recentSales = await Bill.find({ "items.product": id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("customer", "name");

    return {
      product,
      recentMovements,
      recentPurchases,
      recentSales,
    };
  }

  async update(
    id: string,
    payload: {
      name?: string;
      sku?: string;
      category?: string;
      unit?: string;
      purchasePrice?: number;
      sellingPrice?: number;
      lowStockThreshold?: number;
      isActive?: boolean;
    }
  ) {
    if (payload.sku) {
      payload.sku = payload.sku.toUpperCase();
      const existingProduct = await this.products.findOne({ sku: payload.sku, _id: { $ne: id } });
      if (existingProduct) {
        throw new ApiError(400, `Product with SKU "${payload.sku}" already exists`);
      }
    }

    // Note: Stock updates MUST go through adjustStock, so we filter it out here
    const updated = await this.products.updateById(id, payload);
    if (!updated) {
      throw new ApiError(404, "Product not found");
    }
    return updated;
  }

  async deactivate(id: string) {
    const updated = await this.products.updateById(id, { isActive: false });
    if (!updated) {
      throw new ApiError(404, "Product not found");
    }
    return updated;
  }

  async manualAdjustment(
    id: string,
    input: {
      quantity: number;
      movementType: "ADJUSTMENT" | "DAMAGE";
      notes?: string;
      createdBy?: string;
    }
  ) {
    return withTransaction(async (session) => {
      // Perform adjustment
      await this.stock.adjustStock({
        productId: id,
        quantity: input.quantity,
        movementType: input.movementType,
        referenceType: "ADJUSTMENT",
        referenceId: id, // self-reference for manual adjustment
        notes: input.notes,
        createdBy: input.createdBy,
        session,
      });

      // Fetch the updated product
      const product = await this.products.findById(id, session);
      return product;
    });
  }

  async listGlobalMovements(limit = 50) {
    return StockMovement.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("product", "name sku unit")
      .populate("createdBy", "name");
  }
}
