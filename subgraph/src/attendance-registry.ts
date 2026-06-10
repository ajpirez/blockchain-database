import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import { EmployeeRegistered, EmployeeDeactivated, CheckIn, CheckOut } from "../generated/AttendanceRegistry/AttendanceRegistry"
import { Employee, AttendanceRecord } from "../generated/schema"

export function handleEmployeeRegistered(event: EmployeeRegistered): void {
  let id = event.params.idHash.toHexString()
  let employee = Employee.load(id)
  if (employee == null) {
    employee = new Employee(id)
  }
  employee.active = true
  employee.registeredAt = event.params.timestamp
  employee.save()
}

export function handleEmployeeDeactivated(event: EmployeeDeactivated): void {
  let id = event.params.idHash.toHexString()
  let employee = Employee.load(id)
  if (employee == null) {
    return
  }
  employee.active = false
  employee.save()
}

function createRecord(
  idHash: string,
  type: string,
  timestamp: BigInt,
  registrar: Bytes,
  txHash: Bytes,
  logIndex: BigInt,
): void {
  let employee = Employee.load(idHash)
  if (employee == null) {
    employee = new Employee(idHash)
    employee.active = true
    employee.registeredAt = timestamp
    employee.save()
  }

  let id = txHash.toHexString() + "-" + logIndex.toString()
  let record = new AttendanceRecord(id)
  record.employee = idHash
  record.type = type
  record.timestamp = timestamp
  record.registrar = registrar
  record.txHash = txHash
  record.save()
}

export function handleCheckIn(event: CheckIn): void {
  createRecord(
    event.params.idHash.toHexString(),
    "CHECK_IN",
    event.params.timestamp,
    event.params.registrar,
    event.transaction.hash,
    event.logIndex,
  )
}

export function handleCheckOut(event: CheckOut): void {
  createRecord(
    event.params.idHash.toHexString(),
    "CHECK_OUT",
    event.params.timestamp,
    event.params.registrar,
    event.transaction.hash,
    event.logIndex,
  )
}
