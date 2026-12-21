jest.mock('@nestjs/common', () => {
  class BadRequestException extends Error {}
  class NotFoundException extends Error {}
  class InternalServerErrorException extends Error {}

  return {
    BadRequestException,
    NotFoundException,
    InternalServerErrorException,
  };
});

import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { throwLedgerError } from '../../../apps/wallet-gateway/src/clients/ledger-error.js';

describe('throwLedgerError', () => {
  it('converts insufficient balance into a BadRequestException', () => {
    expect(() =>
      throwLedgerError({
        statusCode: 400,
        message: 'Insufficient available balance.',
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      throwLedgerError({
        statusCode: 400,
        message: 'Insufficient available balance.',
      }),
    ).toThrow('Insufficient available balance.');
  });

  it('converts missing accounts into a NotFoundException', () => {
    expect(() =>
      throwLedgerError({
        statusCode: 404,
        message: 'The requested account does not exist.',
      }),
    ).toThrow(NotFoundException);
  });

  it('converts unexpected errors into an InternalServerErrorException', () => {
    expect(() =>
      throwLedgerError({
        statusCode: 500,
        message: 'Database connection details',
      }),
    ).toThrow(InternalServerErrorException);
  });

  it('handles an error without a structured payload', () => {
    expect(() => throwLedgerError(new Error('Connection failed'))).toThrow(
      InternalServerErrorException,
    );
  });

  it('joins validation messages into a readable message', () => {
    expect(() =>
      throwLedgerError({
        statusCode: 400,
        message: ['Account ID is invalid.', 'Amount is invalid.'],
      }),
    ).toThrow('Account ID is invalid.; Amount is invalid.');
  });
});
