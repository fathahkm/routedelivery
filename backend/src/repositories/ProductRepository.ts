import { BaseRepository } from "./BaseRepository";
import { Product, ProductDocument } from "../models/Product";

export class ProductRepository extends BaseRepository<ProductDocument> {
  constructor() {
    super(Product);
  }
}
