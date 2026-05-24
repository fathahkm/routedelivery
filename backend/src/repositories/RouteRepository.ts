import { BaseRepository } from "./BaseRepository";
import { Route, RouteDocument } from "../models/Route";

export class RouteRepository extends BaseRepository<RouteDocument> {
  constructor() {
    super(Route);
  }
}
