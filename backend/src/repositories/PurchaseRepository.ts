import { BaseRepository } from "./BaseRepository";
import { Purchase, PurchaseDocument } from "../models/Purchase";

export class PurchaseRepository extends BaseRepository<PurchaseDocument> {
  constructor() {
    super(Purchase);
  }
}
