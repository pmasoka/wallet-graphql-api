import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

export function throwLedgerError(error: unknown): never {
  if (typeof error !== 'object' || error === null) {
    throw new InternalServerErrorException(
      'The wallet service encountered an unexpected error.',
    );
  }

  const payload = error as {
    statusCode?: number;
    message?: string | string[];
  };

  const statusCode = payload.statusCode;
  const message = Array.isArray(payload.message)
    ? payload.message.join('; ')
    : typeof payload.message === 'string'
      ? payload.message
      : 'The wallet service request failed.';

  if (statusCode === 400) {
    throw new BadRequestException(message);
  }

  if (statusCode === 404) {
    throw new NotFoundException(message);
  }

  throw new InternalServerErrorException(
    'The wallet service encountered an unexpected error.',
  );
}
