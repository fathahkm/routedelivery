import { BaseRepository } from "./BaseRepository";
import { Customer, CustomerDocument } from "../models/Customer";

export class CustomerRepository extends BaseRepository<CustomerDocument> {
  constructor() {
    super(Customer);
  }
}
