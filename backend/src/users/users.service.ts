import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema.js';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly model: Model<User>) {}

  findByEmail(email: string): Promise<UserDocument | null> {
    return this.model.findOne({ email }).exec();
  }

  findById(id: string): Promise<UserDocument | null> {
    return this.model.findById(id).exec();
  }

  create(data: { name: string; email: string; passwordHash: string }) {
    return this.model.create(data);
  }

  updatePassword(id: Types.ObjectId, passwordHash: string) {
    return this.model.updateOne({ _id: id }, { passwordHash }).exec();
  }
}
