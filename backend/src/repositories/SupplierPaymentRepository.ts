import { SupplierPayment, SupplierPaymentDocument } from "../models/SupplierPayment";
import { BaseRepository } from "./BaseRepository";

export class SupplierPaymentRepository extends BaseRepository<SupplierPaymentDocument> {
  constructor() {
    super(SupplierPayment);
  }
}
