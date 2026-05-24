import { BaseRepository } from "./BaseRepository";
import { CustomerPayment, CustomerPaymentDocument } from "../models/CustomerPayment";

export class CustomerPaymentRepository extends BaseRepository<CustomerPaymentDocument> {
  constructor() {
    super(CustomerPayment);
  }
}
