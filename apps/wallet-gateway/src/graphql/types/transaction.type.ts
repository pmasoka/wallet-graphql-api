import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Transaction')
export class TransactionType {
  @Field(() => Int)
  id!: number;

  @Field(() => Int, { nullable: true })
  accountFromId!: number | null;

  @Field(() => Int, { nullable: true })
  accountToId!: number | null;

  @Field(() => Float)
  amount!: number;

  @Field(() => String)
  status!: string;

  @Field(() => Int, { nullable: true })
  parentId!: number | null;

  @Field(() => String)
  createdAt!: string;
}
