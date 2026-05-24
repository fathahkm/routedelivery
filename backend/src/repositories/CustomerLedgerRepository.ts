import { BaseRepository } from "./BaseRepository";
import { CustomerLedger, CustomerLedgerDocument } from "../models/CustomerLedger";

export class CustomerLedgerRepository extends BaseRepository<CustomerLedgerDocument> {
  constructor() {
    super(CustomerLedger);
  }
}
