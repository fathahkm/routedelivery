import { BaseRepository } from "./BaseRepository";
import { Expense, ExpenseDocument } from "../models/Expense";

export class ExpenseRepository extends BaseRepository<ExpenseDocument> {
  constructor() {
    super(Expense);
  }
}
