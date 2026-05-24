import { ClientSession, FilterQuery, Model, UpdateQuery } from "mongoose";

export class BaseRepository<T> {
  constructor(private model: Model<T>) {}

  create(data: Partial<T>, session?: ClientSession) {
    return this.model.create([data], { session }).then((docs) => docs[0]);
  }

  findById(id: string, session?: ClientSession) {
    return this.model.findById(id).session(session ?? null);
  }

  findOne(filter: FilterQuery<T>, session?: ClientSession) {
    return this.model.findOne(filter).session(session ?? null);
  }

  find(filter: FilterQuery<T>) {
    return this.model.find(filter);
  }

  updateById(id: string, update: UpdateQuery<T>, session?: ClientSession) {
    return this.model.findByIdAndUpdate(id, update, { new: true, session });
  }
}
