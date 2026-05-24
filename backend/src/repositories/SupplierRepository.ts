import { BaseRepository } from "./BaseRepository";
import { Supplier, SupplierDocument } from "../models/Supplier";

export class SupplierRepository extends BaseRepository<SupplierDocument> {
  constructor() {
    super(Supplier);
  }
}
