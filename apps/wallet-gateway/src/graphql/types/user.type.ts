import { Field, Int, ObjectType } from '@nestjs/graphql';
import { AccountType } from './account.type.js';
import { MonthlyStatType } from './monthly-stat.type.js';

@ObjectType('User')
export class UserType {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  name!: string;

  @Field(() => [AccountType])
  accounts!: AccountType[];

  @Field(() => [MonthlyStatType])
  monthlyStats!: MonthlyStatType[];
}
