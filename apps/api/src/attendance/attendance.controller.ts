import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { AdminGuard } from '../auth/admin.guard';
import { AttendanceService } from './attendance.service';

class AttendanceDto {
  @IsString()
  @IsNotEmpty()
  rut!: string;

  @IsString()
  @MinLength(4)
  pin!: string;
}

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Post('check-in')
  checkIn(@Body() body: AttendanceDto) {
    return this.attendance.checkIn(body.rut, body.pin);
  }

  @Post('check-out')
  checkOut(@Body() body: AttendanceDto) {
    return this.attendance.checkOut(body.rut, body.pin);
  }

  @Get('today')
  @UseGuards(AdminGuard)
  today() {
    return this.attendance.getTodayRecords();
  }

  @Get('inside')
  @UseGuards(AdminGuard)
  inside() {
    return this.attendance.getInside();
  }

  @Get('dashboard')
  @UseGuards(AdminGuard)
  dashboard() {
    return this.attendance.getDashboard();
  }
}
