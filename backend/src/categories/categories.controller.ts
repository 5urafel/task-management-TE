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
import { CategoriesService } from './categories.service.js';
import { categorySchema } from './dto/category.schemas.js';
import type { CategoryDto } from './dto/category.schemas.js';

@Controller('categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.categories.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(categorySchema)) body: CategoryDto,
  ) {
    return this.categories.create(user.id, body.name);
  }

  @Patch(':id')
  rename(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(categorySchema)) body: CategoryDto,
  ) {
    return this.categories.rename(user.id, id, body.name);
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
  ) {
    return this.categories.remove(user.id, id);
  }
}
