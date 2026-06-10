import { Body, Controller, Post } from '@nestjs/common';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { AuthService } from './auth.service';

class EmployeeLoginDto {
  @IsString()
  @IsNotEmpty()
  rut!: string;

  @IsString()
  @MinLength(4)
  pin!: string;
}

class AdminLoginDto {
  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('employee')
  employeeLogin(@Body() body: EmployeeLoginDto) {
    return this.auth.verifyEmployee(body.rut, body.pin).then((accessToken) => ({ accessToken }));
  }

  @Post('admin')
  adminLogin(@Body() body: AdminLoginDto) {
    const accessToken = this.auth.verifyAdmin(body.username, body.password);
    return { accessToken };
  }
}
