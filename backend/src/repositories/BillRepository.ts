import { BaseRepository } from "./BaseRepository";
import { Bill, BillDocument } from "../models/Bill";

export class BillRepository extends BaseRepository<BillDocument> {
  constructor() {
    super(Bill);
  }
}
