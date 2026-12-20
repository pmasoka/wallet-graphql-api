import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { TransactionType } from './transaction.type.js';

@ObjectType('Account')
export class AccountType {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  currency!: string;

  @Field(() => Float)
  balance!: number;

  @Field(() => Float)
  available!: number;

  @Field(() => [TransactionType])
  transactions!: TransactionType[];
}
