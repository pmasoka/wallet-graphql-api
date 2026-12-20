import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('MonthlyStat')
export class MonthlyStatType {
  @Field(() => String)
  month!: string;

  @Field(() => String)
  currency!: string;

  @Field(() => Float)
  income!: number;

  @Field(() => Float)
  expense!: number;

  @Field(() => Int)
  count!: number;
}
