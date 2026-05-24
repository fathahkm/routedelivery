import { BaseRepository } from "./BaseRepository";
import { StockMovement, StockMovementDocument } from "../models/StockMovement";

export class StockMovementRepository extends BaseRepository<StockMovementDocument> {
  constructor() {
    super(StockMovement);
  }
}
