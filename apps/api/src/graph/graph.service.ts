import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { gql, GraphQLClient } from 'graphql-request';

export interface GraphAttendanceRecord {
  id: string;
  type: string;
  timestamp: string;
  txHash: string;
  employee: { id: string; active: boolean };
}

@Injectable()
export class GraphService {
  private client: GraphQLClient;

  constructor(config: ConfigService) {
    const url = config.get<string>('GRAPH_URL', 'http://127.0.0.1:8000/subgraphs/name/attendance');
    this.client = new GraphQLClient(url);
  }

  async getRecentRecords(first = 100): Promise<GraphAttendanceRecord[]> {
    const query = gql`
      query RecentRecords($first: Int!) {
        attendanceRecords(first: $first, orderBy: timestamp, orderDirection: desc) {
          id
          type
          timestamp
          txHash
          employee {
            id
            active
          }
        }
      }
    `;
    const data = await this.client.request<{ attendanceRecords: GraphAttendanceRecord[] }>(query, { first });
    return data.attendanceRecords;
  }

  async getRecordsSince(timestamp: number): Promise<GraphAttendanceRecord[]> {
    const query = gql`
      query RecordsSince($timestamp: BigInt!) {
        attendanceRecords(
          where: { timestamp_gte: $timestamp }
          orderBy: timestamp
          orderDirection: desc
        ) {
          id
          type
          timestamp
          txHash
          employee {
            id
            active
          }
        }
      }
    `;
    const data = await this.client.request<{ attendanceRecords: GraphAttendanceRecord[] }>(query, {
      timestamp: timestamp.toString(),
    });
    return data.attendanceRecords;
  }

  async getEmployeeHistory(idHash: string): Promise<GraphAttendanceRecord[]> {
    const query = gql`
      query EmployeeHistory($id: ID!) {
        employee(id: $id) {
          records(orderBy: timestamp, orderDirection: desc) {
            id
            type
            timestamp
            txHash
            employee {
              id
              active
            }
          }
        }
      }
    `;
    const data = await this.client.request<{ employee: { records: GraphAttendanceRecord[] } | null }>(query, {
      id: idHash.toLowerCase(),
    });
    return data.employee?.records ?? [];
  }

  computeInside(records: GraphAttendanceRecord[]): Set<string> {
    const latest = new Map<string, string>();
    for (const record of records) {
      const employeeId = record.employee.id;
      if (!latest.has(employeeId)) {
        latest.set(employeeId, record.type);
      }
    }
    const inside = new Set<string>();
    for (const [employeeId, type] of latest.entries()) {
      if (type === 'CHECK_IN') inside.add(employeeId);
    }
    return inside;
  }

  async getEmployeesInside(): Promise<string[]> {
    const records = await this.getRecentRecords(500);
    return [...this.computeInside(records)];
  }
}
