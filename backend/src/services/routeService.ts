import { RouteRepository } from "../repositories/RouteRepository";
import { CustomerRepository } from "../repositories/CustomerRepository";
import { ApiError } from "../utils/ApiError";

export class RouteService {
  private routes = new RouteRepository();
  private customers = new CustomerRepository();

  async create(payload: { name: string; description?: string; isActive?: boolean }) {
    return this.routes.create({
      name: payload.name,
      description: payload.description,
      isActive: payload.isActive !== false,
    });
  }

  async update(id: string, payload: { name?: string; description?: string; isActive?: boolean }) {
    const route = await this.routes.findById(id);
    if (!route) {
      throw new ApiError(404, "Route not found");
    }

    if (payload.name !== undefined) route.name = payload.name;
    if (payload.description !== undefined) route.description = payload.description;
    if (payload.isActive !== undefined) route.isActive = payload.isActive;

    await route.save();
    return route;
  }

  async list() {
    return this.routes.find({});
  }

  async listWithMetrics() {
    const routes = await this.routes.find({});
    const customers = await this.customers.find({});

    return routes.map((route) => {
      const routeCustomers = customers.filter(
        (c) => c.route && c.route.toString() === route.id.toString()
      );
      const customerCount = routeCustomers.length;
      const totalPendingDues = routeCustomers.reduce((sum, c) => sum + (c.currentDue || 0), 0);

      return {
        id: route.id,
        name: route.name,
        description: route.description,
        isActive: route.isActive,
        customerCount,
        totalPendingDues,
      };
    });
  }

  async getRouteDetails(routeId: string) {
    const route = await this.routes.findById(routeId);
    if (!route) {
      throw new ApiError(404, "Route not found");
    }

    const customers = await this.customers.find({ route: routeId });
    const totalPendingDues = customers.reduce((sum, c) => sum + (c.currentDue || 0), 0);

    return {
      route,
      customers,
      totalPendingDues,
    };
  }
}
