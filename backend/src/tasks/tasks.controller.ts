import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import { objectIdSchema } from '../common/schemas/object-id.schema.js';
import type { AuthUser } from '../common/types/auth-user.js';
import {
  createSubtaskSchema,
  createTaskSchema,
  updateSubtaskSchema,
  updateTaskSchema,
} from './dto/task.schemas.js';
import type {
  CreateSubtaskDto,
  CreateTaskDto,
  UpdateSubtaskDto,
  UpdateTaskDto,
} from './dto/task.schemas.js';
import { TasksService } from './tasks.service.js';

const idPipe = new ZodValidationPipe(objectIdSchema);

@Controller('tasks')
@UseGuards(JwtAuthGuard) // every route below requires a valid session
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.tasks.list(user.id);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', idPipe) id: string) {
    return this.tasks.findOne(user.id, id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createTaskSchema)) body: CreateTaskDto,
  ) {
    return this.tasks.create(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', idPipe) id: string,
    @Body(new ZodValidationPipe(updateTaskSchema)) body: UpdateTaskDto,
  ) {
    return this.tasks.update(user.id, id, body);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id', idPipe) id: string) {
    return this.tasks.remove(user.id, id);
  }

  // ----- Subtasks -----

  @Post(':id/subtasks')
  addSubtask(
    @CurrentUser() user: AuthUser,
    @Param('id', idPipe) id: string,
    @Body(new ZodValidationPipe(createSubtaskSchema)) body: CreateSubtaskDto,
  ) {
    return this.tasks.addSubtask(user.id, id, body);
  }

  @Patch(':id/subtasks/:subId')
  updateSubtask(
    @CurrentUser() user: AuthUser,
    @Param('id', idPipe) id: string,
    @Param('subId', idPipe) subId: string,
    @Body(new ZodValidationPipe(updateSubtaskSchema)) body: UpdateSubtaskDto,
  ) {
    return this.tasks.updateSubtask(user.id, id, subId, body);
  }

  @Delete(':id/subtasks/:subId')
  removeSubtask(
    @CurrentUser() user: AuthUser,
    @Param('id', idPipe) id: string,
    @Param('subId', idPipe) subId: string,
  ) {
    return this.tasks.removeSubtask(user.id, id, subId);
  }
}
