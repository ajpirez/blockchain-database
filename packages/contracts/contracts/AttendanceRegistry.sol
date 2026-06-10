// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

contract AttendanceRegistry is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant REGISTRAR_ROLE = keccak256("REGISTRAR_ROLE");

    mapping(bytes32 => bool) public activeEmployees;
    mapping(bytes32 => bool) public isInside;
    mapping(bytes32 => uint256) public registeredAt;

    event EmployeeRegistered(bytes32 indexed idHash, uint256 timestamp);
    event EmployeeDeactivated(bytes32 indexed idHash, uint256 timestamp);
    event CheckIn(bytes32 indexed idHash, uint256 timestamp, address registrar);
    event CheckOut(bytes32 indexed idHash, uint256 timestamp, address registrar);

    error EmployeeAlreadyRegistered(bytes32 idHash);
    error EmployeeNotRegistered(bytes32 idHash);
    error EmployeeNotActive(bytes32 idHash);
    error EmployeeAlreadyInside(bytes32 idHash);
    error EmployeeNotInside(bytes32 idHash);

    constructor(address admin, address registrar) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);
        _grantRole(REGISTRAR_ROLE, registrar);
    }

    function registerEmployee(bytes32 idHash) external onlyRole(ADMIN_ROLE) {
        if (activeEmployees[idHash]) {
            revert EmployeeAlreadyRegistered(idHash);
        }
        activeEmployees[idHash] = true;
        registeredAt[idHash] = block.timestamp;
        emit EmployeeRegistered(idHash, block.timestamp);
    }

    function deactivateEmployee(bytes32 idHash) external onlyRole(ADMIN_ROLE) {
        if (!activeEmployees[idHash]) {
            revert EmployeeNotRegistered(idHash);
        }
        activeEmployees[idHash] = false;
        isInside[idHash] = false;
        emit EmployeeDeactivated(idHash, block.timestamp);
    }

    function checkIn(bytes32 idHash) external onlyRole(REGISTRAR_ROLE) {
        if (!activeEmployees[idHash]) {
            revert EmployeeNotActive(idHash);
        }
        if (isInside[idHash]) {
            revert EmployeeAlreadyInside(idHash);
        }
        isInside[idHash] = true;
        emit CheckIn(idHash, block.timestamp, msg.sender);
    }

    function checkOut(bytes32 idHash) external onlyRole(REGISTRAR_ROLE) {
        if (!activeEmployees[idHash]) {
            revert EmployeeNotActive(idHash);
        }
        if (!isInside[idHash]) {
            revert EmployeeNotInside(idHash);
        }
        isInside[idHash] = false;
        emit CheckOut(idHash, block.timestamp, msg.sender);
    }
}
