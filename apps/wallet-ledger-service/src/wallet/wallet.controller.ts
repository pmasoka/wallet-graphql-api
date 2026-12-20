import { BadRequestException, Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { QueryBus } from '@nestjs/cqrs';
import {
  WALLET_PATTERNS,
  type GetUserRequest,
  type GetUserResponse,
} from '../../../../libs/wallet-contracts/src/index.js';
import { GetUserQuery } from './queries/get-user/get-user.query.js';

@Controller()
export class WalletController {
  constructor(private readonly queryBus: QueryBus) {}

  @MessagePattern(WALLET_PATTERNS.userGet)
  async getUser(@Payload() request: GetUserRequest): Promise<GetUserResponse> {
    if (typeof request?.name !== 'string' || request.name.trim().length === 0) {
      throw new BadRequestException('A valid user name is required.');
    }

    return this.queryBus.execute<GetUserQuery, GetUserResponse>(
      new GetUserQuery(request.name),
    );
  }
}
