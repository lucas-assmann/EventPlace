import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { UpdatePasswordDto } from 'src/user/dto/update-user.dto';

function errorsFor(password: string) {
  const dto = plainToInstance(UpdatePasswordDto, {
    password,
    oldPassword: 'antiga123',
  });
  return validateSync(dto).filter((error) => error.property === 'password');
}

describe('NoEdgeSpaces (senha)', () => {
  it.each([' senha123', 'senha123 ', ' senha123 ', 'senha123\t'])(
    'recusa "%s"',
    (password) => {
      expect(errorsFor(password)).toHaveLength(1);
    },
  );

  it.each(['senha123', 'minha senha'])('aceita "%s"', (password) => {
    expect(errorsFor(password)).toHaveLength(0);
  });
});
