import { BaseRepository } from "./BaseRepository";
import { SupplierLedger, SupplierLedgerDocument } from "../models/SupplierLedger";

export class SupplierLedgerRepository extends BaseRepository<SupplierLedgerDocument> {
  constructor() {
    super(SupplierLedger);
  }
}
