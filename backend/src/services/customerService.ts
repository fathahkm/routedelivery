import { Types } from "mongoose";
import { BillRepository } from "../repositories/BillRepository";
import { CustomerLedgerRepository } from "../repositories/CustomerLedgerRepository";
import { CustomerPaymentRepository } from "../repositories/CustomerPaymentRepository";
import { CustomerRepository } from "../repositories/CustomerRepository";
import { ApiError } from "../utils/ApiError";

export class CustomerService {
  private customers = new CustomerRepository();
  private ledger = new CustomerLedgerRepository();
  private payments = new CustomerPaymentRepository();
  private bills = new BillRepository();

  async create(payload: {
    name: string;
    phone: string;
    address?: string;
    route?: string;
    openingBalance?: number;
    creditLimit: number;
    notes?: string;
  }) {
    const openingBalance = payload.openingBalance ?? 0;
    return this.customers.create({
      name: payload.name,
      phone: payload.phone,
      address: payload.address,
      route: payload.route ? new Types.ObjectId(payload.route) : undefined,
      openingBalance,
      creditLimit: payload.creditLimit,
      notes: payload.notes,
      currentDue: openingBalance,
      isActive: true,
    });
  }

  async update(
    id: string,
    payload: {
      name?: string;
      phone?: string;
      address?: string;
      route?: string;
      openingBalance?: number;
      creditLimit?: number;
      notes?: string;
      isActive?: boolean;
    }
  ) {
    const customer = await this.customers.findById(id);
    if (!customer) {
      throw new ApiError(404, "Customer not found");
    }

    if (payload.name !== undefined) customer.name = payload.name;
    if (payload.phone !== undefined) customer.phone = payload.phone;
    if (payload.address !== undefined) customer.address = payload.address;
    if (payload.route !== undefined) {
      customer.route = payload.route ? new Types.ObjectId(payload.route) : undefined;
    }
    if (payload.openingBalance !== undefined) {
      customer.openingBalance = payload.openingBalance;
      customer.currentDue = payload.openingBalance;
    }
    if (payload.creditLimit !== undefined) customer.creditLimit = payload.creditLimit;
    if (payload.notes !== undefined) customer.notes = payload.notes;
    if (payload.isActive !== undefined) customer.isActive = payload.isActive;

    await customer.save();
    return customer;
  }

  async list(filters?: { search?: string; route?: string; pendingOnly?: boolean }) {
    const query: any = {};

    if (filters?.search) {
      const searchRegex = new RegExp(filters.search, "i");
      query.$or = [{ name: searchRegex }, { phone: searchRegex }];
    }

    if (filters?.route) {
      query.route = new Types.ObjectId(filters.route);
    }

    if (filters?.pendingOnly) {
      query.currentDue = { $gt: 0 };
    }

    // Populate route reference to show route name in listings
    return this.customers.find(query).populate("route") as any;
  }

  async getCustomerDetails(id: string) {
    // 1. Get customer
    const customer = await this.customers.findById(id).populate("route") as any;
    if (!customer) {
      throw new ApiError(404, "Customer not found");
    }

    // 2. Get recent bills
    const recentBills = await this.bills
      .find({ customer: id })
      .sort({ bill_date: -1 })
      .limit(10) as any;

    // 3. Get recent payments
    const recentPayments = await this.payments
      .find({ customer: id })
      .sort({ paymentDate: -1 })
      .limit(10) as any;

    // 4. Get ledger entries
    const ledgerEntries = await this.ledger
      .find({ customer: id })
      .sort({ createdAt: -1 })
      .limit(20) as any;

    // 5. Total metrics
    // Calculate total purchases (debit ledger transactions of type BILL)
    const allLedger = await this.ledger.find({ customer: id });
    const totalPurchases = allLedger
      .filter((e) => e.transactionType === "BILL")
      .reduce((sum, e) => sum + (e.debit || 0), 0);

    const totalPayments = allLedger
      .filter((e) => e.transactionType === "PAYMENT")
      .reduce((sum, e) => sum + (e.credit || 0), 0);

    return {
      customer,
      recentBills,
      recentPayments,
      ledgerEntries,
      metrics: {
        totalPurchases,
        totalPayments,
        outstandingBalance: customer.currentDue,
        creditLimit: customer.creditLimit,
        availableCredit: Math.max(0, customer.creditLimit - customer.currentDue),
      },
    };
  }

  async getCustomerLedger(id: string, limit: number = 50) {
    const customer = await this.customers.findById(id);
    if (!customer) {
      throw new ApiError(404, "Customer not found");
    }

    return this.ledger
      .find({ customer: id })
      .sort({ createdAt: -1 })
      .limit(limit) as any;
  }
}
