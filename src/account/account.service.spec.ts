import { ForbiddenException } from '@nestjs/common';
import type { PasswordHasher } from '@nestjs/authentication';
import type { UsersRepository } from '../users/users.repository.js';
import { AccountService } from './account.service.js';

function setup(passwordOk: boolean) {
  const users = {
    passwordHashOf: vi.fn().mockResolvedValue('hash'),
    updatePasswordHash: vi.fn(),
    delete: vi.fn(),
  };
  const hasher = { verify: vi.fn().mockResolvedValue(passwordOk), hash: vi.fn().mockResolvedValue('new-hash') };
  const service = new AccountService(users as unknown as UsersRepository, hasher as unknown as PasswordHasher);
  return { service, users };
}

describe('AccountService', () => {
  it('does not delete the account with a wrong password', async () => {
    const { service, users } = setup(false);
    await expect(service.remove('u1', { password: 'x' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(users.delete).not.toHaveBeenCalled();
  });

  it('deletes the account with the right password', async () => {
    const { service, users } = setup(true);
    await service.remove('u1', { password: 'ok' });
    expect(users.delete).toHaveBeenCalledWith('u1');
  });

  it('stores the hash of the new password', async () => {
    const { service, users } = setup(true);
    await service.changePassword('u1', { currentPassword: 'old', newPassword: 'newpassword1' });
    expect(users.updatePasswordHash).toHaveBeenCalledWith('u1', 'new-hash');
  });
});
