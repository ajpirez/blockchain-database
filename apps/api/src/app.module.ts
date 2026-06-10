import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { EmployeesModule } from './employees/employees.module';
import { AttendanceModule } from './attendance/attendance.module';
import { BlockchainModule } from './blockchain/blockchain.module';
import { GraphModule } from './graph/graph.module';
import { StoreModule } from './store/store.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    StoreModule,
    BlockchainModule,
    GraphModule,
    AuthModule,
    EmployeesModule,
    AttendanceModule,
  ],
})
export class AppModule {}
