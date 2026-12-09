import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  createExpenseSchema,
  expenseIdSchema,
  listExpensesSchema,
  updateExpenseSchema,
  type CreateExpenseBody,
  type ListExpensesQuery,
  type UpdateExpenseBody,
} from './expenses.schemas.js';
import { ExpensesService } from './expenses.service.js';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body({ schema: createExpenseSchema }) body: CreateExpenseBody) {
    return this.expenses.create(userId, body);
  }

  @Get()
  list(@CurrentUser('id') userId: string, @Query({ schema: listExpensesSchema }) query: ListExpensesQuery) {
    return this.expenses.list(userId, query);
  }

  @Patch(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id', { schema: expenseIdSchema }) id: string,
    @Body({ schema: updateExpenseSchema }) body: UpdateExpenseBody,
  ) {
    return this.expenses.update(userId, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser('id') userId: string, @Param('id', { schema: expenseIdSchema }) id: string) {
    return this.expenses.remove(userId, id);
  }
}
