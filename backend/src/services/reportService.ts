import { Bill } from "../models/Bill";
import { CustomerPayment } from "../models/CustomerPayment";
import { Customer } from "../models/Customer";
import { Supplier } from "../models/Supplier";
import { Product } from "../models/Product";
import { Purchase } from "../models/Purchase";
import { Expense } from "../models/Expense";

export class ReportService {
  private parseDateFilter(filter?: string, startDateStr?: string, endDateStr?: string) {
    const now = new Date();
    
    let start = new Date();
    start.setHours(0, 0, 0, 0);
    
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    if (filter === "today") {
      // already set to start and end of today
    } else if (filter === "weekly") {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      start.setHours(0, 0, 0, 0);
    } else if (filter === "monthly") {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      start.setHours(0, 0, 0, 0);
    } else if (filter === "custom" && startDateStr && endDateStr) {
      start = new Date(startDateStr);
      start.setHours(0, 0, 0, 0);
      
      end = new Date(endDateStr);
      end.setHours(23, 59, 59, 999);
    } else {
      // Default to last 30 days
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      start.setHours(0, 0, 0, 0);
    }

    return { start, end };
  }

  async getDashboardSummary() {
    const { start: todayStart, end: todayEnd } = this.parseDateFilter("today");
    const { start: weekStart } = this.parseDateFilter("weekly");
    const { start: monthStart } = this.parseDateFilter("monthly");

    // 1. Today's Sales
    const todaySalesRes = await Bill.aggregate([
      { $match: { createdAt: { $gte: todayStart, $lte: todayEnd } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);
    const todaySales = todaySalesRes[0]?.total || 0;

    // 2. Today's Collections
    const todayCollectionsRes = await CustomerPayment.aggregate([
      { $match: { paymentDate: { $gte: todayStart, $lte: todayEnd } } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    const todayCollections = todayCollectionsRes[0]?.total || 0;

    // 3. Pending Customer Dues
    const pendingCollectionsRes = await Customer.aggregate([
      { $group: { _id: null, total: { $sum: "$currentDue" } } }
    ]);
    const pendingCollections = pendingCollectionsRes[0]?.total || 0;

    // 4. Supplier Pending Balance
    const supplierPendingRes = await Supplier.aggregate([
      { $group: { _id: null, total: { $sum: "$totalPending" } } }
    ]);
    const supplierPending = supplierPendingRes[0]?.total || 0;

    // 5. Low Stock Count
    const lowStockCount = await Product.countDocuments({
      isActive: true,
      $expr: { $lte: ["$currentStock", "$lowStockThreshold"] }
    });

    // 6. Expense Summary
    const expenseStats = await Expense.aggregate([
      { $match: { date: { $gte: monthStart } } },
      {
        $group: {
          _id: null,
          today: {
            $sum: {
              $cond: [{ $gte: ["$date", todayStart] }, "$amount", 0]
            }
          },
          weekly: {
            $sum: {
              $cond: [{ $gte: ["$date", weekStart] }, "$amount", 0]
            }
          },
          monthly: { $sum: "$amount" }
        }
      }
    ]);
    const todayExpenses = expenseStats[0]?.today || 0;
    const weeklyExpenses = expenseStats[0]?.weekly || 0;
    const monthlyExpenses = expenseStats[0]?.monthly || 0;

    // 7. Weekly Sales Trend (last 7 days)
    const salesTrend = await Bill.aggregate([
      { $match: { createdAt: { $gte: weekStart } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          amount: { $sum: "$totalAmount" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 8. Weekly Collections Trend (last 7 days)
    const collectionsTrend = await CustomerPayment.aggregate([
      { $match: { paymentDate: { $gte: weekStart } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$paymentDate" } },
          amount: { $sum: "$amount" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Format trends to include all last 7 days even if 0
    const weeklySales = [];
    const weeklyCollections = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];

      const saleMatch = salesTrend.find((t) => t._id === dateStr);
      weeklySales.push({
        date: dateStr,
        day: d.toLocaleDateString("en-US", { weekday: "short" }),
        amount: saleMatch ? saleMatch.amount : 0,
      });

      const collMatch = collectionsTrend.find((t) => t._id === dateStr);
      weeklyCollections.push({
        date: dateStr,
        day: d.toLocaleDateString("en-US", { weekday: "short" }),
        amount: collMatch ? collMatch.amount : 0,
      });
    }

    // 9. Recent Transactions (Latest 5 bills + Latest 5 payments)
    const recentBills = await Bill.find({})
      .populate("customer", "name")
      .sort({ createdAt: -1 })
      .limit(5);

    const recentPayments = await CustomerPayment.find({})
      .populate("customer", "name")
      .sort({ paymentDate: -1 })
      .limit(5);

    const recentTransactions = [
      ...recentBills.map((b) => ({
        id: b._id,
        type: "sale",
        title: `Bill #${b.billNumber}`,
        customerName: (b.customer as any)?.name || "Walk-in Customer",
        amount: b.totalAmount,
        date: (b as any).createdAt,
      })),
      ...recentPayments.map((p) => ({
        id: p._id,
        type: "collection",
        title: `Payment - ${p.paymentMethod}`,
        customerName: (p.customer as any)?.name || "Unknown Customer",
        amount: p.amount,
        date: p.paymentDate,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 7);

    return {
      todaySales,
      todayCollections,
      pendingCollections,
      supplierPending,
      lowStockCount,
      expenses: {
        today: todayExpenses,
        weekly: weeklyExpenses,
        monthly: monthlyExpenses,
      },
      weeklySales,
      weeklyCollections,
      recentTransactions,
    };
  }

  async getSalesReport(filter?: string, startDateStr?: string, endDateStr?: string) {
    const { start, end } = this.parseDateFilter(filter, startDateStr, endDateStr);

    const totals = await Bill.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: null,
          totalBilled: { $sum: "$totalAmount" },
          totalCollected: { $sum: "$paidAmount" },
          totalDue: { $sum: "$dueAmount" }
        }
      }
    ]);

    const salesList = await Bill.find({ createdAt: { $gte: start, $lte: end } })
      .populate("customer", "name phone")
      .sort({ createdAt: -1 });

    return {
      totalBilled: totals[0]?.totalBilled || 0,
      totalCollected: totals[0]?.totalCollected || 0,
      totalDue: totals[0]?.totalDue || 0,
      salesList
    };
  }

  async getCollectionReport(filter?: string, startDateStr?: string, endDateStr?: string) {
    const { start, end } = this.parseDateFilter(filter, startDateStr, endDateStr);

    const collectedRes = await CustomerPayment.aggregate([
      { $match: { paymentDate: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);

    const pendingRes = await Customer.aggregate([
      { $group: { _id: null, total: { $sum: "$currentDue" } } }
    ]);

    const recentCollections = await CustomerPayment.find({ paymentDate: { $gte: start, $lte: end } })
      .populate("customer", "name phone")
      .sort({ paymentDate: -1 });

    return {
      collectedAmount: collectedRes[0]?.total || 0,
      pendingCollections: pendingRes[0]?.total || 0,
      recentCollections
    };
  }

  async getDueReport() {
    const customers = await Customer.find({ currentDue: { $gt: 0 } })
      .populate("route", "name")
      .sort({ currentDue: -1 });
    const totalCustomerDue = customers.reduce((acc, c) => acc + c.currentDue, 0);

    const suppliers = await Supplier.find({ totalPending: { $gt: 0 } }).sort({ totalPending: -1 });
    const totalSupplierDue = suppliers.reduce((acc, s) => acc + s.totalPending, 0);

    return {
      customers,
      totalCustomerDue,
      suppliers,
      totalSupplierDue
    };
  }

  async getStockReport() {
    const allProducts = await Product.find({ isActive: true }).sort({ currentStock: 1 });
    const lowStockItems = allProducts.filter((p) => p.currentStock <= p.lowStockThreshold);

    const totalStockQuantity = allProducts.reduce((acc, p) => acc + p.currentStock, 0);

    return {
      currentStockList: allProducts,
      lowStockItems,
      lowStockCount: lowStockItems.length,
      totalProducts: allProducts.length,
      totalStockQuantity
    };
  }

  async getExpenseReport(filter?: string, startDateStr?: string, endDateStr?: string) {
    const { start, end } = this.parseDateFilter(filter, startDateStr, endDateStr);

    const totals = await Expense.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" }
        }
      }
    ]);

    const categoryTotals = await Expense.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: "$category",
          amount: { $sum: "$amount" }
        }
      },
      { $sort: { amount: -1 } }
    ]);

    const recentExpenses = await Expense.find({ date: { $gte: start, $lte: end } }).sort({ date: -1 });

    return {
      totalExpenses: totals[0]?.total || 0,
      categoryTotals: categoryTotals.map((c) => ({
        category: c._id || "miscellaneous",
        amount: c.amount
      })),
      recentExpenses
    };
  }

  async getProfitEstimate(filter?: string, startDateStr?: string, endDateStr?: string) {
    const { start, end } = this.parseDateFilter(filter, startDateStr, endDateStr);

    const salesRes = await Bill.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);

    const purchasesRes = await Purchase.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);

    const expensesRes = await Expense.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);

    const sales = salesRes[0]?.total || 0;
    const purchases = purchasesRes[0]?.total || 0;
    const expenses = expensesRes[0]?.total || 0;

    return {
      sales,
      purchases,
      expenses,
      estimatedProfit: sales - purchases - expenses
    };
  }
}
