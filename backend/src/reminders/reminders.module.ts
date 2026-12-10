import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MailModule } from '../mail/mail.module.js';
import { Task, TaskSchema } from '../tasks/schemas/task.schema.js';
import { UsersModule } from '../users/users.module.js';
import { RemindersService } from './reminders.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Task.name, schema: TaskSchema }]),
    UsersModule,
    MailModule,
  ],
  providers: [RemindersService],
})
export class RemindersModule {}
