import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard';
import { EmployeesService } from './employees.service';

class RegisterEmployeeDto {
  @IsString()
  @IsNotEmpty()
  rut!: string;

  @IsString()
  @MinLength(4)
  pin!: string;
}

class RutDto {
  @IsString()
  @IsNotEmpty()
  rut!: string;
}

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @Get()
  @UseGuards(AdminGuard)
  list() {
    return this.employees.list();
  }

  @Post()
  @UseGuards(AdminGuard)
  register(@Body() body: RegisterEmployeeDto) {
    return this.employees.register(body.rut, body.pin);
  }

  @Post('deactivate')
  @UseGuards(AdminGuard)
  deactivate(@Body() body: RutDto) {
    return this.employees.deactivate(body.rut);
  }
}
